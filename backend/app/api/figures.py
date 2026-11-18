from fastapi import APIRouter, Depends, Request

from app.api.dependencies import require_admin, require_user, services
from app.schemas import FigureUpdate

router = APIRouter(tags=["Historical figures"])


@router.get("/figures")
def published(request: Request, user=Depends(require_user)):
    return services(request).figures.list()


@router.get("/admin/figures")
def library(request: Request, user=Depends(require_admin)):
    return services(request).figures.list(admin=True)


@router.post("/admin/figures", status_code=201)
def create(payload: FigureUpdate, request: Request, user=Depends(require_admin)):
    return {"figure": services(request).figures.save(payload, user)}


@router.put("/admin/figures/{figure_id}")
def update(figure_id: str, payload: FigureUpdate, request: Request, user=Depends(require_admin)):
    return {"figure": services(request).figures.save(payload, user, figure_id)}
