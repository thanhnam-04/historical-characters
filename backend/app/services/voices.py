"""Persistent voice presets, shared by character assignment and admin previews."""

from app.core.errors import AppError
from app.core.speech import LOCAL_EPIC_MODEL
from app.database import new_id, now


class VoiceService:
    def __init__(self, db):
        self.db = db

    def get(self, voice_id):
        row = self.db.one("SELECT * FROM voice_profiles WHERE id=?", voice_id)
        if not row:
            raise AppError(404, "Không tìm thấy giọng đọc trong kho.")
        return row

    def serialize(self, row):
        figures = self.db.all(
            "SELECT id,name FROM historical_figures WHERE voice_profile_id=? ORDER BY name",
            row["id"],
        )
        return {
            "id": row["id"],
            "name": row["name"],
            "description": row["description"],
            "accent": row["accent"],
            "engine": row["engine"],
            "model": row["model"],
            "voice": row["voice"],
            "instructions": row["instructions"],
            "sourceUrl": row["source_url"],
            "enabled": bool(row["enabled"]),
            "free": row["model"] == LOCAL_EPIC_MODEL or row["model"].endswith(":free"),
            "figures": figures,
            "createdAt": row["created_at"],
            "updatedAt": row["updated_at"],
        }

    def list(self):
        return {
            "items": [
                self.serialize(row)
                for row in self.db.all(
                    "SELECT * FROM voice_profiles ORDER BY enabled DESC,created_at,id"
                )
            ]
        }

    def save(self, payload, actor, voice_id=None):
        if voice_id:
            self.get(voice_id)
        identifier, timestamp = voice_id or new_id(), now()
        values = (
            payload.name,
            payload.description,
            payload.accent,
            payload.engine,
            payload.model,
            payload.voice,
            payload.instructions,
            payload.sourceUrl,
            int(payload.enabled),
            timestamp,
        )
        if voice_id:
            self.db.execute(
                "UPDATE voice_profiles SET name=?,description=?,accent=?,engine=?,model=?,voice=?,instructions=?,source_url=?,enabled=?,updated_at=? WHERE id=?",
                *values,
                identifier,
            )
        else:
            self.db.execute(
                "INSERT INTO voice_profiles(name,description,accent,engine,model,voice,instructions,source_url,enabled,updated_at,id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                *values,
                identifier,
                timestamp,
            )
        self.db.audit(actor["id"], "voice.update" if voice_id else "voice.create", identifier)
        return self.serialize(self.get(identifier))

    def delete(self, voice_id, actor):
        with self.db.transaction() as connection:
            if not connection.execute(
                "SELECT 1 FROM voice_profiles WHERE id=?", (voice_id,)
            ).fetchone():
                raise AppError(404, "Không tìm thấy giọng đọc trong kho.")
            if connection.execute(
                "SELECT 1 FROM historical_figures WHERE voice_profile_id=?", (voice_id,)
            ).fetchone():
                raise AppError(
                    409, "Giọng đang được gán cho nhân vật. Đổi giọng cho nhân vật trước khi xóa."
                )
            connection.execute("DELETE FROM voice_profiles WHERE id=?", (voice_id,))
        self.db.audit(actor["id"], "voice.delete", voice_id)

    @staticmethod
    def config(config, row):
        return config.model_copy(
            update={
                "ttsEngine": row["engine"],
                "ttsModel": row["model"],
                "ttsVoice": row["voice"],
                "ttsInstructions": row["instructions"],
            }
        )
