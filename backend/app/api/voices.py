from fastapi import APIRouter, Depends, Request

from app.api.dependencies import require_admin, services
from app.schemas import VoicePreview, VoiceUpdate

router = APIRouter(prefix="/admin/voices", tags=["AI voice library"])


@router.get("")
def library(request: Request, user=Depends(require_admin)):
    app = services(request)
    config = app.configuration.get()
    return {
        **app.voices.list(),
        "freeOnly": config.freeOnly,
        "ttsEnabled": config.ttsEnabled and config.ttsEngine != "off",
    }


@router.post("", status_code=201)
def create(payload: VoiceUpdate, request: Request, user=Depends(require_admin)):
    return {"voice": services(request).voices.save(payload, user)}


@router.put("/{voice_id}")
def update(voice_id: str, payload: VoiceUpdate, request: Request, user=Depends(require_admin)):
    return {"voice": services(request).voices.save(payload, user, voice_id)}


@router.delete("/{voice_id}")
def delete(voice_id: str, request: Request, user=Depends(require_admin)):
    services(request).voices.delete(voice_id, user)
    return {"ok": True}


@router.post("/{voice_id}/preview")
async def preview(
    voice_id: str, payload: VoicePreview, request: Request, user=Depends(require_admin)
):
    return await services(request).chat.preview_voice(user, voice_id, payload.text)
