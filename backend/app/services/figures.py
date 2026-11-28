"""The admin and user views share this database-backed character catalog."""

from app.core.errors import AppError
from app.core.speech import LOCAL_EPIC_MODEL
from app.database import new_id, now
from app.services.characters import CharacterService
from app.services.voices import VoiceService


class FigureService:
    def __init__(self, db):
        self.db = db
        self.models = CharacterService(db)
        self.voices = VoiceService(db)

    def get(self, figure_id, *, published_only=False):
        row = self.db.one("SELECT * FROM historical_figures WHERE id=?", figure_id)
        if not row or (published_only and not row["published"]):
            raise AppError(404, "Nhân vật không có trong danh sách đang hiển thị.")
        return row

    def public(self, row):
        voice = self.voices.get(row["voice_profile_id"]) if row["voice_profile_id"] else None
        engine = None
        if voice:
            engine = voice["engine"] if voice["enabled"] else "off"
        elif row["tts_model"] or row["tts_instructions"]:
            engine = "local" if row["tts_model"] == LOCAL_EPIC_MODEL else "openrouter"
        return {
            "id": row["id"],
            "name": row["name"],
            "period": row["period"],
            "description": row["description"],
            "portraitUrl": row["portrait_url"],
            "published": bool(row["published"]),
            "ttsEngine": engine,
            "model": self.models.get(row["model_id"]) if row["model_id"] else None,
        }

    def admin(self, row):
        return {
            **self.public(row),
            "systemPrompt": row["system_prompt"],
            "ttsVoice": row["tts_voice"],
            "ttsModel": row["tts_model"],
            "ttsInstructions": row["tts_instructions"],
            "voiceProfileId": row["voice_profile_id"],
            "voiceProfileName": self.voices.get(row["voice_profile_id"])["name"]
            if row["voice_profile_id"]
            else None,
            "modelId": row["model_id"],
        }

    def list(self, *, admin=False):
        condition = "" if admin else "WHERE published=1"
        rows = self.db.all(f"SELECT * FROM historical_figures {condition} ORDER BY created_at,id")
        serialize = self.admin if admin else self.public
        result = {"items": [serialize(row) for row in rows]}
        if admin:
            result["models"] = [item for item in self.models.list()["items"] if not item["builtin"]]
            result["voices"] = self.voices.list()["items"]
        return result

    def save(self, payload, actor, figure_id=None):
        if payload.modelId:
            if self.models.get(payload.modelId)["builtin"]:
                raise AppError(400, "Chọn một mô hình đã tải lên hoặc để trống mô hình 3D.")
        existing = self.get(figure_id) if figure_id else None
        if payload.voiceProfileId:
            voice = self.voices.get(payload.voiceProfileId)
            if not voice["enabled"] and (
                not existing or existing["voice_profile_id"] != payload.voiceProfileId
            ):
                raise AppError(
                    400, "Giọng này đang tắt. Bật giọng trong kho trước khi gán cho nhân vật."
                )
        timestamp = now()
        identifier = figure_id or new_id()
        values = (
            payload.name,
            payload.period,
            payload.description,
            payload.systemPrompt,
            payload.ttsVoice,
            payload.ttsModel,
            payload.ttsInstructions,
            payload.voiceProfileId,
            payload.portraitUrl,
            payload.modelId or None,
            int(payload.published),
            timestamp,
        )
        if figure_id:
            self.db.execute(
                "UPDATE historical_figures SET name=?,period=?,description=?,system_prompt=?,tts_voice=?,tts_model=?,tts_instructions=?,voice_profile_id=?,portrait_url=?,model_id=?,published=?,updated_at=? WHERE id=?",
                *values,
                identifier,
            )
        else:
            self.db.execute(
                "INSERT INTO historical_figures(name,period,description,system_prompt,tts_voice,tts_model,tts_instructions,voice_profile_id,portrait_url,model_id,published,updated_at,id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                *values,
                identifier,
                timestamp,
            )
        self.db.audit(actor["id"], "figure.update" if figure_id else "figure.create", identifier)
        return self.admin(self.get(identifier))
