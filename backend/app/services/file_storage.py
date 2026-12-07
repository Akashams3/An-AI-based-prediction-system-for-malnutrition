from pathlib import Path
from uuid import uuid4
from fastapi import HTTPException, UploadFile, status
from app.config import settings

ALLOWED_PHOTO_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
MAX_PHOTO_BYTES = 5 * 1024 * 1024  # 5 MB


async def save_child_photo(photo: UploadFile | None) -> str | None:
    if not photo or not photo.filename:
        return None

    content_type = (photo.content_type or "").lower()
    ext = ALLOWED_PHOTO_TYPES.get(content_type)
    if not ext:
        suffix = Path(photo.filename).suffix.lower()
        if suffix in {".jpg", ".jpeg"}:
            ext = ".jpg"
        elif suffix == ".png":
            ext = ".png"
        elif suffix == ".webp":
            ext = ".webp"
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported photo format. Please upload JPG, PNG, or WEBP.",
            )

    data = await photo.read()
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Photo exceeds 5 MB size limit.",
        )

    children_dir = settings.upload_root / "children"
    children_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{ext}"
    dest = children_dir / filename
    dest.write_bytes(data)
    return f"/uploads/children/{filename}"


def delete_uploaded_file(relative_url: str | None) -> None:
    if not relative_url or not relative_url.startswith("/uploads/"):
        return
    rel_part = relative_url.removeprefix("/uploads/").lstrip("/")
    target = settings.upload_root / rel_part
    try:
        if target.exists() and target.is_file():
            target.unlink()
    except OSError:
        pass
