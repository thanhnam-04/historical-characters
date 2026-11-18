from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse

from app.api.dependencies import require_user, services
from app.core.errors import AppError
from app.database import new_id, now
from app.schemas import (
    ChatMessage,
    ConversationCreate,
    ConversationUpdate,
    MessageReport,
    SpeechRequest,
)

router = APIRouter(tags=["Conversations"])


@router.get("/conversations")
def conversations(
    request: Request,
    archived: bool = False,
    offset: int = Query(0, ge=0),
    user=Depends(require_user),
):
    return services(request).conversations.list(user["id"], archived, offset)


@router.post("/conversations", status_code=201)
def create(payload: ConversationCreate, request: Request, user=Depends(require_user)):
    app = services(request)
    app.usage.rate("conversation:" + user["id"], 30, 60)
    return {"conversation": app.conversations.create(user["id"], payload.title, payload.figureId)}


@router.get("/conversations/{conversation_id}")
def detail(
    conversation_id: str, request: Request, before: str | None = None, user=Depends(require_user)
):
    app = services(request)
    conversation = app.conversations.owned(conversation_id, user)
    return {
        "conversation": conversation,
        **app.conversations.history(conversation_id, before),
        "inFlight": app.usage.in_flight(user["id"]),
    }


@router.patch("/conversations/{conversation_id}")
def update(
    conversation_id: str, payload: ConversationUpdate, request: Request, user=Depends(require_user)
):
    app = services(request)
    app.conversations.owned(conversation_id, user)
    if payload.archived is not None:
        app.db.execute(
            "UPDATE conversations SET deleted_at=?,updated_at=? WHERE id=?",
            now() if payload.archived else None,
            now(),
            conversation_id,
        )
    elif payload.title and payload.title.strip():
        app.db.execute(
            "UPDATE conversations SET title=?,updated_at=? WHERE id=?",
            payload.title.strip(),
            now(),
            conversation_id,
        )
    else:
        raise AppError(400, "Tên hội thoại không được để trống.")
    return {"ok": True}


@router.delete("/conversations/{conversation_id}")
def archive(conversation_id: str, request: Request, user=Depends(require_user)):
    app = services(request)
    app.conversations.owned(conversation_id, user)
    app.db.execute(
        "UPDATE conversations SET deleted_at=?,updated_at=? WHERE id=?",
        now(),
        now(),
        conversation_id,
    )
    return {"ok": True}


@router.get("/conversations/{conversation_id}/export")
def export(conversation_id: str, request: Request, user=Depends(require_user)):
    app = services(request)
    conversation = app.conversations.owned(conversation_id, user)
    return StreamingResponse(
        app.conversations.export(conversation),
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="long-van-conversation.json"'},
    )


@router.post("/conversations/{conversation_id}/messages")
async def send(
    conversation_id: str, payload: ChatMessage, request: Request, user=Depends(require_user)
):
    app = services(request)
    return await app.chat.reply(
        user, app.conversations.owned(conversation_id, user), payload.content, payload.requestId
    )


@router.post("/tts")
async def speak(payload: SpeechRequest, request: Request, user=Depends(require_user)):
    return await services(request).chat.speak(user, payload)


@router.delete("/conversations/{conversation_id}/permanent")
def permanent_delete(conversation_id: str, request: Request, user=Depends(require_user)):
    app = services(request)
    conversation = app.conversations.owned(conversation_id, user)
    if not conversation["deleted_at"]:
        raise AppError(400, "Lưu trữ hội thoại trước khi xóa vĩnh viễn.")
    with app.db.transaction() as connection:
        lock = connection.execute(
            "SELECT 1 FROM locks WHERE user_id=? AND expires_at>?", (user["id"], now())
        ).fetchone()
        if lock:
            raise AppError(409, "Đợi yêu cầu AI kết thúc trước khi xóa hội thoại.")
        connection.execute(
            "DELETE FROM message_requests WHERE conversation_id=?", (conversation_id,)
        )
        connection.execute("DELETE FROM messages WHERE conversation_id=?", (conversation_id,))
        connection.execute("DELETE FROM conversations WHERE id=?", (conversation_id,))
    app.db.audit(user["id"], "conversation.delete", conversation_id)
    return {"ok": True}


@router.post("/messages/{message_id}/reports", status_code=201)
def report(message_id: str, payload: MessageReport, request: Request, user=Depends(require_user)):
    app = services(request)
    row = app.db.one(
        "SELECT m.id FROM messages m JOIN conversations c ON c.id=m.conversation_id WHERE m.id=? AND c.user_id=? AND m.role='assistant'",
        message_id,
        user["id"],
    )
    if not row:
        raise AppError(404, "Không tìm thấy câu trả lời.")
    app.usage.rate("report:" + user["id"], 10, 3600)
    app.db.execute(
        "INSERT INTO reports VALUES(?,?,?,?,'open',?)",
        new_id(),
        user["id"],
        message_id,
        payload.reason.strip(),
        now(),
    )
    return {"ok": True}
