"""Configurable sentence-aware sliding-window text chunking with metadata."""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional

from extractor import ExtractedDocument


@dataclass
class TextChunk:
    chunk_id: str
    document_id: str
    document_name: str
    file_type: str
    page_number: Optional[int]
    chunk_index: int
    total_chunks_in_doc: int
    token_estimate: int
    char_start: int
    char_end: int
    text: str


def estimate_tokens(text: str) -> int:
    """Approximate token count (~4 characters per token or word count, whichever is higher)."""
    words = len(text.split())
    chars = (len(text) + 3) // 4
    return max(words, chars)


def _split_single_page(
    text: str,
    chunk_size_tokens: int,
    chunk_overlap_tokens: int,
) -> List[tuple[int, int, str]]:
    chunk_chars = max(400, chunk_size_tokens * 4)
    overlap_chars = min(chunk_chars // 2, max(0, chunk_overlap_tokens * 4))

    cleaned = text.replace("\r\n", "\n").strip()
    if not cleaned:
        return []
    if len(cleaned) <= chunk_chars:
        return [(0, len(cleaned), cleaned)]

    results: List[tuple[int, int, str]] = []
    start = 0

    while start < len(cleaned):
        end = min(start + chunk_chars, len(cleaned))
        if end < len(cleaned):
            search_start = min(end, start + int(chunk_chars * 0.65))
            window = cleaned[search_start:end]
            para_idx = window.rfind("\n\n")
            sent_idx = max(
                window.rfind(". "),
                window.rfind("? "),
                window.rfind("! "),
                window.rfind(".\n"),
            )
            if para_idx != -1:
                end = search_start + para_idx + 2
            elif sent_idx != -1:
                end = search_start + sent_idx + 1
            else:
                space_idx = window.rfind(" ")
                if space_idx != -1:
                    end = search_start + space_idx

        segment = cleaned[start:end].strip()
        if segment:
            results.append((start, end, segment))

        if end >= len(cleaned):
            break

        next_start = max(start + 1, end - overlap_chars)
        if next_start > 0 and cleaned[next_start - 1] not in (" ", "\n"):
            next_space = cleaned.find(" ", next_start)
            start = next_space + 1 if next_space != -1 and next_space < end else next_start
        else:
            start = next_start

    return results


def chunk_document(
    document: ExtractedDocument,
    document_id: str,
    chunk_size_tokens: int = 800,
    chunk_overlap_tokens: int = 150,
) -> List[TextChunk]:
    """Split an ExtractedDocument into overlapping chunks preserving source metadata."""
    raw_items: List[tuple[Optional[int], int, int, str]] = []
    for page in document.pages:
        for start, end, seg in _split_single_page(page.text, chunk_size_tokens, chunk_overlap_tokens):
            raw_items.append((page.page_number, start, end, seg))

    total = len(raw_items)
    chunks: List[TextChunk] = []
    for idx, (page_num, start, end, seg) in enumerate(raw_items):
        chunks.append(
            TextChunk(
                chunk_id=f"{document_id}-chunk-{idx}",
                document_id=document_id,
                document_name=document.file_name,
                file_type=document.file_type,
                page_number=page_num,
                chunk_index=idx,
                total_chunks_in_doc=total,
                token_estimate=estimate_tokens(seg),
                char_start=start,
                char_end=end,
                text=seg,
            )
        )
    return chunks
