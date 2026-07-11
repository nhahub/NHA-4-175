from pydantic import BaseModel


class UploadResponse(BaseModel):
    session_id: int
    doc_type: str
    extracted_info: dict
    file_name: str
