"""Document text extraction for PDF (PyPDF) and TXT (multi-encoding)."""

from __future__ import annotations

import io
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

from pypdf import PdfReader


class DocumentExtractionError(ValueError):
    """Raised when a document cannot be read or contains no extractable text."""


@dataclass
class ExtractedPage:
    page_number: Optional[int]
    text: str


@dataclass
class ExtractedDocument:
    file_name: str
    file_type: str
    page_count: Optional[int]
    encoding: Optional[str]
    pages: List[ExtractedPage]

    @property
    def total_chars(self) -> int:
        return sum(len(p.text) for p in self.pages)


def decode_text_bytes(raw: bytes) -> tuple[str, str]:
    """Decode plain-text bytes safely across UTF-8, UTF-16, and Latin-1."""
    if raw.startswith(b"\xef\xbb\xbf"):
        return raw[3:].decode("utf-8", errors="replace"), "utf-8-bom"
    if raw.startswith(b"\xff\xfe"):
        return raw[2:].decode("utf-16-le", errors="replace"), "utf-16-le"
    if raw.startswith(b"\xfe\xff"):
        return raw[2:].decode("utf-16-be", errors="replace"), "utf-16-be"

    for enc in ("utf-8", "cp1252", "latin-1"):
        try:
            return raw.decode(enc), enc
        except UnicodeDecodeError:
            continue
    raise DocumentExtractionError("Unable to decode text file encoding.")


def extract_pdf(raw: bytes, file_name: str) -> ExtractedDocument:
    """Extract readable text page by page using PyPDF; report scanned PDFs honestly."""
    try:
        reader = PdfReader(io.BytesIO(raw))
    except Exception as exc:
        raise DocumentExtractionError(
            f"Unable to parse PDF '{file_name}'. The file may be corrupted or invalid."
        ) from exc

    if reader.is_encrypted:
        raise DocumentExtractionError(
            f"PDF '{file_name}' is password-protected. Please unlock it before uploading."
        )

    page_count = len(reader.pages)
    if page_count == 0:
        raise DocumentExtractionError(f"PDF '{file_name}' contains no pages.")

    pages: List[ExtractedPage] = []
    for idx, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        # Normalize excessive whitespace while preserving paragraph breaks
        cleaned = "\n".join(line.strip() for line in text.splitlines()).strip()
        if cleaned:
            pages.append(ExtractedPage(page_number=idx, text=cleaned))

    if not pages:
        raise DocumentExtractionError(
            f"No readable text was found in '{file_name}'. "
            "It appears to be a scanned or image-only PDF — OCR is required before indexing."
        )

    return ExtractedDocument(
        file_name=file_name,
        file_type="pdf",
        page_count=page_count,
        encoding=None,
        pages=pages,
    )


def extract_document(raw: bytes, file_name: str, max_bytes: int = 15 * 1024 * 1024) -> ExtractedDocument:
    """Validate and extract readable content from PDF or TXT bytes."""
    safe_name = Path(file_name).name.strip()
    if not safe_name:
        raise DocumentExtractionError("Invalid file name.")

    if not raw or len(raw) == 0:
        raise DocumentExtractionError(f"File '{safe_name}' is empty (0 bytes).")

    if len(raw) > max_bytes:
        raise DocumentExtractionError(f"File '{safe_name}' exceeds the 15 MB size limit.")

    ext = Path(safe_name).suffix.lower()
    if ext == ".pdf":
        return extract_pdf(raw, safe_name)

    if ext == ".txt":
        decoded, encoding = decode_text_bytes(raw)
        cleaned = decoded.replace("\x00", "").strip()
        if not cleaned:
            raise DocumentExtractionError(f"Text file '{safe_name}' contains no readable text.")
        return ExtractedDocument(
            file_name=safe_name,
            file_type="txt",
            page_count=None,
            encoding=encoding,
            pages=[ExtractedPage(page_number=None, text=cleaned)],
        )

    raise DocumentExtractionError(
        f"Unsupported file format '{ext or 'unknown'}'. Only PDF (.pdf) and TXT (.txt) are supported."
    )
