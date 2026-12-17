from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request

from jobapp.api.schemas import ResumeOut
from jobapp.auth import require_owner

MAX_RESUME_BYTES = 10 * 1024 * 1024

router = APIRouter(prefix="/api", tags=["resume"], dependencies=[Depends(require_owner)])


@router.get("/resume", response_model=ResumeOut)
def resume_info(request: Request):
    path = request.app.state.settings.resume_path
    if path is None or not path.is_file():
        raise HTTPException(status_code=404, detail="Resume not found")
    st = path.stat()
    return {"name": path.name, "size_bytes": st.st_size,
            "modified_at": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc)}


@router.put("/resume", response_model=ResumeOut)
async def upload_resume(request: Request):
    """Replace the resume with the PDF sent as the raw request body (no multipart needed)."""
    declared = request.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > MAX_RESUME_BYTES:
        raise HTTPException(status_code=413, detail="The resume must be under 10 MB")
    data = await request.body()
    if len(data) > MAX_RESUME_BYTES:
        raise HTTPException(status_code=413, detail="The resume must be under 10 MB")
    if not data.lstrip().startswith(b"%PDF-"):
        raise HTTPException(status_code=415, detail="The resume must be a PDF file")
    settings = request.app.state.settings
    path = settings.resume_path
    if path is None:
        path = settings.data_dir / "resume" / "resume.pdf"
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)  # never leave a half-written resume behind
    settings.resume_path = path
    return resume_info(request)
