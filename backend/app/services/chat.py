"""Streaming, cancellation and usage bookkeeping are independent of HTTP routes."""

import asyncio
import json
import re

import anyio
from fastapi.responses import Response, StreamingResponse

from app.core.errors import AppError
from app.core.speech import LOCAL_EPIC_MODEL
from app.database import now
from app.historical_figures import persona_prompt
from app.repositories.conversations import ConversationRepository
from app.services.figures import FigureService
from app.services.knowledge import KnowledgeService
from app.services.voices import VoiceService


def event(name, payload):
    return f"event: {name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


class ChatService:
    def __init__(self, db, configuration, usage, provider):
        self.db, self.configuration, self.usage, self.provider = db, configuration, usage, provider
        self.conversations = ConversationRepository(db)
        self.knowledge = KnowledgeService(db)
        self.figures = FigureService(db)

    async def reply(self, user, conversation, text, request_id=None):
        text = text.strip()
        if not text:
            raise AppError(400, "Tin nhắn không được để trống.")
        if conversation["deleted_at"]:
            raise AppError(400, "Khôi phục hội thoại trước khi gửi tin nhắn.")
        config = self.configuration.get()
        if conversation.get("figure_id"):
            figure = self.figures.get(conversation["figure_id"], published_only=True)
            config = config.model_copy(update={"systemPrompt": persona_prompt(figure)})
        self.provider.headers()
        self.configuration.model_allowed(config.chatModel)
        self.usage.recover_expired()
        previous = None
        if request_id:
            with self.db.transaction() as connection:
                row = connection.execute(
                    "SELECT * FROM message_requests WHERE id=?", (request_id,)
                ).fetchone()
                if row:
                    if (
                        row["user_id"] != user["id"]
                        or row["conversation_id"] != conversation["id"]
                        or row["content"] != text
                    ):
                        raise AppError(409, "Mã yêu cầu đã được dùng cho một tin nhắn khác.")
                    if row["status"] == "pending":
                        raise AppError(409, "Tin nhắn này đang được xử lý. Hãy tải lại hội thoại.")
                    previous = dict(row)
                if not row:
                    connection.execute(
                        "INSERT INTO message_requests VALUES(?,?,?,?,NULL,NULL,'pending',?)",
                        (request_id, user["id"], conversation["id"], text, now()),
                    )
                elif row["status"] == "error":
                    connection.execute(
                        "UPDATE message_requests SET status='pending',updated_at=? WHERE id=?",
                        (now(), request_id),
                    )
            if previous and previous["status"] in ("success", "cancelled"):
                saved = self.db.one(
                    "SELECT * FROM messages WHERE id=?", previous["answer_message_id"]
                )
                if saved:
                    self.knowledge.sources([saved])

                async def replay():
                    yield event(
                        "meta", {"userMessageId": previous["user_message_id"], "replayed": True}
                    )
                    if saved:
                        yield event("delta", {"text": saved["content"]})
                    yield event("done", {"message": saved, "used": self.usage.used(user["id"])})

                return StreamingResponse(replay(), media_type="text/event-stream")
        job = None
        try:
            self.usage.rate("send:" + user["id"], 15, 60)
            sources = self.knowledge.retrieve(text)
            if not sources and any(
                phrase in text.casefold()
                for phrase in (
                    "vì sao",
                    "giải thích thêm",
                    "nói rõ hơn",
                    "đoạn trên",
                    "câu trả lời trước",
                    "tiếp tục",
                    "nguồn đâu",
                )
            ):
                recent = self.db.one(
                    "SELECT content FROM messages WHERE conversation_id=? AND role='user' ORDER BY rowid DESC LIMIT 1",
                    conversation["id"],
                )
                if recent:
                    sources = self.knowledge.retrieve(recent["content"])
            if self.configuration.settings.require_knowledge and not sources:
                raise AppError(
                    503,
                    "Chưa có tài liệu đã duyệt phù hợp với câu hỏi. Hãy hỏi chủ đề khác hoặc liên hệ quản trị viên.",
                )
            job = self.usage.reserve(user, "chat", config.chatModel)
            sent = (
                self.db.one("SELECT * FROM messages WHERE id=?", previous["user_message_id"])
                if previous and previous["user_message_id"]
                else None
            )
            sent = sent or self.conversations.append(conversation["id"], "user", text)
            if request_id:
                self.db.execute(
                    "UPDATE message_requests SET user_message_id=? WHERE id=?",
                    sent["id"],
                    request_id,
                )
            messages = list(
                reversed(
                    self.db.all(
                        "SELECT role,content FROM messages WHERE conversation_id=? AND rowid<=(SELECT rowid FROM messages WHERE id=?) ORDER BY rowid DESC LIMIT 24",
                        conversation["id"],
                        sent["id"],
                    )
                )
            )
            upstream = await self.provider.chat(config, messages, sources)
        except BaseException:
            if job:
                self.usage.finish(job, "error")
            if request_id:
                self.db.execute(
                    "UPDATE message_requests SET status='error',updated_at=? WHERE id=?",
                    now(),
                    request_id,
                )
            raise

        async def generate():
            reply, status, saved = "", "success", None
            try:
                yield event("meta", {"userMessageId": sent["id"]})
                if "application/json" in upstream.headers.get("content-type", ""):
                    payload = json.loads(await upstream.aread())
                    reply = (payload.get("choices") or [{}])[0].get("message", {}).get(
                        "content"
                    ) or ""
                    yield event("delta", {"text": reply})
                else:
                    async for line in upstream.aiter_lines():
                        if not line.startswith("data:") or line[5:].strip() in ("", "[DONE]"):
                            continue
                        payload = json.loads(line[5:])
                        if payload.get("error"):
                            raise AppError(502, "Model gặp lỗi trong lúc tạo câu trả lời.")
                        text = (payload.get("choices") or [{}])[0].get("delta", {}).get("content")
                        if isinstance(text, str) and text:
                            reply += text
                            if len(reply) > 18000:
                                raise AppError(502, "Câu trả lời vượt giới hạn độ dài.")
                            yield event("delta", {"text": text})
                if not reply.strip():
                    raise AppError(502, "Model chưa trả lời bằng chữ. Hãy thử model khác.")
            except asyncio.CancelledError:
                status = "cancelled"
                raise
            except Exception as error:
                status = "error"
                yield event(
                    "error",
                    {
                        "error": error.message
                        if isinstance(error, AppError)
                        else "Kết nối AI bị gián đoạn. Hãy thử lại."
                    },
                )
            finally:
                with anyio.CancelScope(shield=True):
                    try:
                        if reply.strip():
                            saved = self.conversations.append(
                                conversation["id"],
                                "assistant",
                                reply,
                                config.chatModel,
                                "complete" if status == "success" else "interrupted",
                            )
                            saved["sources"] = self.knowledge.attach(saved["id"], sources)
                    finally:
                        self.usage.finish(job, status, len(reply))
                        if request_id:
                            self.db.execute(
                                "UPDATE message_requests SET status=?,answer_message_id=?,updated_at=? WHERE id=?",
                                status,
                                saved["id"] if saved else None,
                                now(),
                                request_id,
                            )
                        await upstream.aclose()
            yield event("done", {"message": saved, "used": self.usage.used(user["id"])})

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
        )

    async def speak(self, user, payload):
        config = self.configuration.get()
        if not config.ttsEnabled or config.ttsEngine == "off":
            raise AppError(400, "Giọng đọc đang tắt.")
        text = "Xin chào! Mình là Long Vân, người bạn rồng của bạn. Hôm nay bạn muốn kể cho mình nghe điều gì?"
        if not payload.sample:
            row = self.db.one(
                "SELECT m.content,c.figure_id FROM messages m JOIN conversations c ON c.id=m.conversation_id WHERE m.id=? AND c.user_id=? AND m.role='assistant' AND c.deleted_at IS NULL",
                payload.messageId,
                user["id"],
            )
            if not row:
                raise AppError(404, "Không tìm thấy câu trả lời để đọc.")
            text = row["content"]
            if row["figure_id"]:
                figure = self.figures.get(row["figure_id"])
                if figure["voice_profile_id"]:
                    voice = self.figures.voices.get(figure["voice_profile_id"])
                    if not voice["enabled"]:
                        raise AppError(400, "Giọng đọc của nhân vật đang tắt trong kho giọng.")
                    config = VoiceService.config(config, voice)
                elif figure["tts_model"] or figure["tts_instructions"]:
                    config = config.model_copy(
                        update={
                            "ttsEngine": "local"
                            if figure["tts_model"] == LOCAL_EPIC_MODEL
                            else "openrouter",
                            "ttsModel": figure["tts_model"] or "fish-audio/s2.1-pro-free:free",
                            "ttsVoice": figure["tts_voice"],
                            "ttsInstructions": figure["tts_instructions"],
                        }
                    )
                elif figure["tts_voice"]:
                    config = config.model_copy(update={"ttsVoice": figure["tts_voice"]})
        return await self._speech_response(user, config, text)

    async def preview_voice(self, user, voice_id, text):
        config = self.configuration.get()
        if not config.ttsEnabled or config.ttsEngine == "off":
            raise AppError(400, "Giọng đọc đang tắt trong cấu hình chung.")
        voice = self.figures.voices.get(voice_id)
        response = await self._speech_response(user, VoiceService.config(config, voice), text)
        self.db.audit(user["id"], "voice.preview", voice_id)
        return response

    async def _speech_response(self, user, config, text):
        if config.ttsEngine not in ("openrouter", "local"):
            raise AppError(400, "Nhân vật này đang dùng giọng đọc trình duyệt.")
        if config.ttsModel != LOCAL_EPIC_MODEL:
            self.provider.headers()
        self.configuration.model_allowed(config.ttsModel)
        text = re.sub(r"```[\s\S]*?```", " ", text)
        text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
        text = re.sub(r"[#*`_>]", "", text)[:5000]
        self.usage.rate("speech:" + user["id"], 10, 60)
        job = self.usage.reserve(user, "tts", config.ttsModel)
        try:
            audio, media_type = await self.provider.speech(config, text)
            self.usage.finish(job, "success", len(text))
            return Response(audio, media_type=media_type, headers={"Cache-Control": "no-store"})
        except BaseException:
            self.usage.finish(job, "error")
            raise
