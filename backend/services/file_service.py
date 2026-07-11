import os
from pathlib import Path

import fitz                  # PyMuPDF
import docx as python_docx   # python-docx

from core.config import settings


def extract_text(file_path: str) -> str:
    """Extract plain text from a PDF or DOCX file."""
    path = Path(file_path)
    suffix = path.suffix.lower()

    if suffix == ".pdf":
        return _extract_pdf(file_path)
    elif suffix in (".docx", ".doc"):
        return _extract_docx(file_path)
    else:
        raise ValueError(f"Unsupported file type: {suffix}")


def _extract_pdf(file_path: str) -> str:
    doc = fitz.open(file_path)
    pages = [page.get_text() for page in doc]
    doc.close()
    return "\n".join(pages).strip()


def _extract_docx(file_path: str) -> str:
    document = python_docx.Document(file_path)
    paragraphs = [p.text for p in document.paragraphs if p.text.strip()]
    return "\n".join(paragraphs).strip()


def save_upload(file_bytes: bytes, filename: str, user_id: int) -> str:
    """Persist an uploaded file and return its path."""
    user_dir = Path(settings.UPLOAD_DIR) / str(user_id)
    user_dir.mkdir(parents=True, exist_ok=True)
    dest = user_dir / filename
    dest.write_bytes(file_bytes)
    return str(dest)