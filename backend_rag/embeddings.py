"""Gemini embedding generation with batching, L2 normalization, and retry logic."""

from __future__ import annotations

import os
import time
from typing import List

import numpy as np
from google import genai


class EmbeddingError(RuntimeError):
    """Raised when Gemini embedding generation fails."""


DEFAULT_EMBEDDING_MODEL = os.getenv("RAG_EMBEDDING_MODEL", "gemini-embedding-2")


def l2_normalize(vectors: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    norms = np.where(norms == 0, 1.0, norms)
    return (vectors / norms).astype("float32")


def generate_embeddings(
    client: genai.Client,
    texts: List[str],
    model: str = DEFAULT_EMBEDDING_MODEL,
    batch_size: int = 16,
    retries: int = 2,
) -> np.ndarray:
    """Generate real L2-normalized float32 embeddings using the Gemini embedding API."""
    if not texts:
        return np.empty((0, 0), dtype="float32")

    all_vectors: List[List[float]] = []

    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        attempt = 0
        while True:
            try:
                response = client.models.embed_content(
                    model=model,
                    contents=batch,
                )
                embeddings = getattr(response, "embeddings", None) or []
                if len(embeddings) != len(batch):
                    raise EmbeddingError(
                        f"Expected {len(batch)} embeddings, received {len(embeddings)}."
                    )
                for emb in embeddings:
                    vals = getattr(emb, "values", None)
                    if not vals:
                        raise EmbeddingError("Gemini embedding API returned an empty vector.")
                    all_vectors.append(list(vals))
                break
            except Exception as exc:
                msg = str(exc)
                transient = any(tok in msg for tok in ("429", "RESOURCE_EXHAUSTED", "503", "timeout"))
                if transient and attempt < retries:
                    attempt += 1
                    time.sleep(1.0 * attempt)
                    continue
                raise EmbeddingError(f"Embedding API error: {msg}") from exc

    matrix = np.asarray(all_vectors, dtype="float32")
    return l2_normalize(matrix)
