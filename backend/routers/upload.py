import logging
import os
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.config import settings
from core.security import get_current_user_id
from models.session import Session
from schemas.upload import UploadResponse
from services.parser.file_service import extract_text, save_upload
from services.parser.service import parse_cv, parse_jd

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/upload", tags=["upload"])

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}
MAX_BYTES = settings.MAX_FILE_SIZE_MB * 1024 * 1024


@router.post("", response_model=UploadResponse, status_code=201)
async def upload_document(
    doc_type: str = Form(..., description="cv or jd"),
    file: UploadFile = File(...),
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    if doc_type not in ("cv", "jd"):
        raise HTTPException(status_code=400, detail="doc_type must be 'cv' or 'jd'")

    suffix = Path(file.filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {suffix}")

    content = await file.read()
    if len(content) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="File too large")

    # Save file
    file_path = save_upload(content, file.filename, user_id)

    # Extract raw text
    try:
        raw_text = extract_text(file_path)
    except Exception as e:
        logger.exception("Text extraction failed for %s", file.filename)
        raise HTTPException(status_code=422, detail=f"Could not extract text: {str(e)}")

    if not raw_text.strip():
        raise HTTPException(status_code=422, detail="Document appears to be empty or unreadable")

    # Parse with LLM
    try:
        if doc_type == "cv":
            extracted = await parse_cv(raw_text)
        else:
            extracted = await parse_jd(raw_text)
    except Exception as e:
        logger.exception("LLM parsing failed for session doc_type=%s", doc_type)
        raise HTTPException(status_code=502, detail=f"LLM parsing failed: {str(e)}")

    # Create session
    session = Session(
        user_id=user_id,
        doc_type=doc_type,
        file_name=file.filename,
        file_path=file_path,
        extracted_info=extracted,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)

    return UploadResponse(
        session_id=session.id,
        doc_type=doc_type,
        extracted_info=extracted,
        file_name=file.filename,
    )