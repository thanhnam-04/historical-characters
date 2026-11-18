from fastapi import APIRouter, Depends, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.api.dependencies import require_admin, require_user, services

router = APIRouter(tags=["3D characters"])


class Selection(BaseModel):
    id: str = Field(max_length=36)


@router.get("/character")
def active_character(request: Request, user=Depends(require_user)):
    return services(request).characters.active()


@router.get("/characters/{character_id}/model")
def model(character_id: str, request: Request, optimized: bool = False, user=Depends(require_user)):
    library = services(request).characters
    item = library.get(character_id)
    if character_id == "default":
        return FileResponse(
            services(request).settings.frontend_dist / "dragon/assets/dragon.glb",
            media_type="model/gltf-binary",
        )
    if optimized and (item.get("optimization") or {}).get("status") != "ready":
        from app.core.errors import AppError

        raise AppError(404, "Bản tối ưu chưa sẵn sàng.")
    return FileResponse(
        library.directory / (character_id + (".optimized.glb" if optimized else ".glb")),
        media_type="model/gltf-binary",
        headers={"Cache-Control": "private, max-age=86400"},
    )


@router.get("/admin/characters")
def library(request: Request, user=Depends(require_admin)):
    return services(request).characters.list()


@router.post("/admin/characters", status_code=201)
async def upload(request: Request, user=Depends(require_admin)):
    services(request).usage.rate("model-upload:" + user["id"], 10, 3600)
    return await services(request).characters.upload(request, user)


@router.get("/admin/characters/{character_id}")
def character_status(character_id: str, request: Request, user=Depends(require_admin)):
    return services(request).characters.get(character_id)


@router.post("/admin/characters/{character_id}/optimize")
async def optimize_character(character_id: str, request: Request, user=Depends(require_admin)):
    app = services(request)
    item = app.characters.get(character_id)
    if item["builtin"]:
        from app.core.errors import AppError

        raise AppError(400, "Tải mô hình vào thư viện để tạo bản tối ưu riêng.")
    if (item.get("optimization") or {}).get("status") in {"queued", "processing", "ready"}:
        return item
    app.usage.rate("model-upload:" + user["id"], 10, 3600)
    app.optimizer.enqueue(character_id)
    app.db.audit(user["id"], "character.optimize", character_id)
    return app.characters.get(character_id)


@router.patch("/admin/characters/active")
def activate(payload: Selection, request: Request, user=Depends(require_admin)):
    services(request).characters.activate(payload.id, user)
    return {"ok": True}


@router.delete("/admin/characters/{character_id}")
def delete(character_id: str, request: Request, user=Depends(require_admin)):
    services(request).characters.delete(character_id, user)
    return {"ok": True}
