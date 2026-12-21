"""Persistent FAISS IndexFlatIP vector store with multi-document filtering and rebuild."""

from __future__ import annotations

import json
from dataclasses import asdict
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

import faiss
import numpy as np

from chunker import TextChunk


class VectorStoreError(RuntimeError):
    """Raised when vector indexing or search fails."""


class FaissVectorStore:
    """Stores L2-normalized float32 vectors in FAISS IndexFlatIP (cosine similarity)."""

    def __init__(self, store_dir: str = ".rag_store") -> None:
        self.store_dir = Path(store_dir)
        self.store_dir.mkdir(parents=True, exist_ok=True)
        self.index_path = self.store_dir / "faiss.index"
        self.meta_path = self.store_dir / "metadata.json"

        self.index: Optional[faiss.IndexFlatIP] = None
        self.documents: List[Dict] = []
        self.chunks: List[Dict] = []
        self._load()

    def _load(self) -> None:
        if self.meta_path.exists():
            data = json.loads(self.meta_path.read_text(encoding="utf-8"))
            self.documents = data.get("documents", [])
            self.chunks = data.get("chunks", [])
        if self.index_path.exists() and len(self.chunks) > 0:
            self.index = faiss.read_index(str(self.index_path))

    def _save(self) -> None:
        payload = {"documents": self.documents, "chunks": self.chunks}
        self.meta_path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        if self.index is not None and self.index.ntotal > 0:
            faiss.write_index(self.index, str(self.index_path))
        elif self.index_path.exists():
            self.index_path.unlink()

    def find_document_by_hash(
        self,
        content_hash: str,
        chunk_size_tokens: int,
        chunk_overlap_tokens: int,
        embedding_model: str,
    ) -> Optional[Dict]:
        for doc in self.documents:
            if (
                doc.get("contentHash") == content_hash
                and doc.get("chunkSizeTokens") == chunk_size_tokens
                and doc.get("chunkOverlapTokens") == chunk_overlap_tokens
                and doc.get("embeddingModel") == embedding_model
            ):
                return doc
        return None

    def add_document(self, doc_record: Dict, chunks: List[TextChunk], vectors: np.ndarray) -> None:
        if vectors.ndim != 2 or vectors.shape[0] != len(chunks):
            raise VectorStoreError("Embedding matrix shape does not match chunk count.")

        dim = int(vectors.shape[1])
        if self.index is None:
            self.index = faiss.IndexFlatIP(dim)
        elif self.index.d != dim:
            raise VectorStoreError(
                f"Embedding dimension mismatch: index has {self.index.d}, received {dim}."
            )

        self.index.add(vectors.astype("float32"))
        self.documents.insert(0, doc_record)
        for chunk, vec in zip(chunks, vectors):
            entry = asdict(chunk)
            entry["embedding"] = vec.tolist()
            self.chunks.append(entry)
        self._save()

    def remove_document(self, document_id: str) -> bool:
        exists = any(d["id"] == document_id for d in self.documents)
        if not exists:
            return False
        self.documents = [d for d in self.documents if d["id"] != document_id]
        self.chunks = [c for c in self.chunks if c["document_id"] != document_id]
        self.rebuild_index()
        return True

    def rebuild_index(self) -> Dict:
        valid_ids: Set[str] = {d["id"] for d in self.documents}
        self.chunks = [c for c in self.chunks if c["document_id"] in valid_ids and c.get("embedding")]

        if not self.chunks:
            self.index = None
            self._save()
            return {"totalDocuments": len(self.documents), "totalChunks": 0}

        matrix = np.asarray([c["embedding"] for c in self.chunks], dtype="float32")
        norms = np.linalg.norm(matrix, axis=1, keepdims=True)
        norms = np.where(norms == 0, 1.0, norms)
        matrix = (matrix / norms).astype("float32")

        dim = int(matrix.shape[1])
        self.index = faiss.IndexFlatIP(dim)
        self.index.add(matrix)
        self._save()
        return {"totalDocuments": len(self.documents), "totalChunks": len(self.chunks)}

    def search(
        self,
        query_vector: np.ndarray,
        top_k: int = 5,
        allowed_doc_ids: Optional[Set[str]] = None,
    ) -> List[Tuple[float, Dict]]:
        if self.index is None or self.index.ntotal == 0 or not self.chunks:
            return []

        q = query_vector.astype("float32").reshape(1, -1)
        if q.shape[1] != self.index.d:
            raise VectorStoreError(
                f"Query embedding dimension {q.shape[1]} does not match index dimension {self.index.d}."
            )

        # When filtering to a subset of documents, scan all indexed chunks via FAISS then filter.
        search_k = self.index.ntotal if allowed_doc_ids else min(top_k, self.index.ntotal)
        scores, indices = self.index.search(q, search_k)

        results: List[Tuple[float, Dict]] = []
        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(self.chunks):
                continue
            chunk = self.chunks[idx]
            if allowed_doc_ids and chunk["document_id"] not in allowed_doc_ids:
                continue
            results.append((float(score), chunk))
            if len(results) >= top_k:
                break
        return results
