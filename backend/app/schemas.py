"""Request validation. API field names stay compatible with the React client."""

from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator, model_validator

from app.core.speech import LOCAL_EPIC_MODEL, LOCAL_EPIC_VOICE


class UserIdentity(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: str = Field(max_length=254)

    @field_validator("email")
    @classmethod
    def email_address(cls, value):
        import re

        value = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Email không hợp lệ.")
        return value

    @field_validator("name")
    @classmethod
    def display_name(cls, value):
        if not value.strip():
            raise ValueError("Tên không được để trống.")
        return value.strip()


class Registration(UserIdentity):
    password: str = Field(min_length=12, max_length=128)


class Login(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)


class ResetPassword(BaseModel):
    token: str = Field(max_length=128)
    password: str = Field(min_length=12, max_length=128)


class ChangePassword(BaseModel):
    currentPassword: str = Field(max_length=128)
    password: str = Field(min_length=12, max_length=128)


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class ConversationCreate(BaseModel):
    title: str = Field(default="Cuộc trò chuyện mới", max_length=100)
    figureId: str | None = Field(default=None, pattern=r"^[a-z0-9][a-z0-9-]{0,63}$")


class FigureUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=80)
    period: str = Field(default="", max_length=120)
    description: str = Field(default="", max_length=500)
    systemPrompt: str = Field(default="", max_length=4000)
    ttsVoice: str = Field(default="", max_length=160)
    ttsModel: str = Field(default="", max_length=160)
    ttsInstructions: str = Field(default="", max_length=2000)
    voiceProfileId: str | None = Field(default=None, min_length=1, max_length=100)
    portraitUrl: str = Field(default="", max_length=2000)
    modelId: str | None = Field(default=None, max_length=36)
    published: bool = False

    @field_validator("portraitUrl")
    @classmethod
    def portrait_url(cls, value):
        if value:
            parsed = urlsplit(value)
            if (
                parsed.scheme not in ("https", "http")
                or not parsed.hostname
                or parsed.username
                or parsed.password
            ):
                raise ValueError("Ảnh đại diện cần là đường dẫn HTTP hoặc HTTPS hợp lệ.")
        return value


class ConversationUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=100)
    archived: bool | None = None


class VoiceUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=600)
    accent: Literal["unknown", "north", "central", "south", "standard"] = "unknown"
    engine: Literal["openrouter", "local"] = "openrouter"
    model: str = Field(min_length=1, max_length=160)
    voice: str = Field(default="", max_length=160)
    instructions: str = Field(default="", max_length=2000)
    sourceUrl: str = Field(default="", max_length=2000)
    enabled: bool = True

    @field_validator("sourceUrl")
    @classmethod
    def source_url(cls, value):
        if value:
            parsed = urlsplit(value)
            if (
                parsed.scheme not in ("https", "http")
                or not parsed.hostname
                or parsed.username
                or parsed.password
            ):
                raise ValueError("Nguồn giọng cần là đường dẫn HTTP hoặc HTTPS hợp lệ.")
        return value

    @model_validator(mode="after")
    def compatible_engine(self):
        if self.engine == "local":
            if self.model != LOCAL_EPIC_MODEL or self.voice != LOCAL_EPIC_VOICE:
                raise ValueError(
                    "Giọng cục bộ dùng model local/vieneu-v3-turbo:free và mã grand-epic-recreated."
                )
            if self.instructions:
                raise ValueError("Giọng cục bộ lấy cách diễn từ mẫu. Để trống cách diễn giọng.")
        elif self.model.startswith("local/"):
            raise ValueError("Chọn dịch vụ cục bộ cho model local/.")
        return self


class VoicePreview(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    text: str = Field(
        default="Tướng sĩ hãy nghe! Hãy chung sức đồng lòng vì non sông Đại Việt!",
        min_length=1,
        max_length=400,
    )


class ChatMessage(BaseModel):
    content: str = Field(min_length=1, max_length=4000)
    requestId: str | None = Field(default=None, pattern=r"^[a-zA-Z0-9-]{16,80}$")


class DocumentUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    author: str = Field(min_length=1, max_length=160)
    url: HttpUrl
    topic: str = Field(min_length=1, max_length=100)
    content: str = Field(min_length=1, max_length=30000)
    status: Literal["draft", "approved"] = "draft"


class MessageReport(BaseModel):
    reason: str = Field(min_length=5, max_length=2000)


class ReportUpdate(BaseModel):
    status: Literal["open", "resolved"]


class SpeechRequest(BaseModel):
    messageId: str | None = None
    sample: bool = False


class UserCreate(UserIdentity):
    role: Literal["admin", "user"] = "user"


class UserUpdate(BaseModel):
    role: Literal["admin", "user"] | None = None
    status: Literal["active", "suspended"] | None = None
    quota: int | None = Field(default=None, ge=0, le=10000)


class AIConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")
    appName: str = Field(default="Historical Characters", min_length=1, max_length=80)
    welcome: str = Field(
        default="Bạn muốn tìm hiểu về sự kiện, nhân vật hay một giai đoạn lịch sử?", max_length=400
    )
    chatModel: str = Field(default="openrouter/free", min_length=1, max_length=160)
    ttsModel: str = Field(default="fish-audio/s2.1-pro-free:free", max_length=160)
    ttsVoice: str = Field(default="", max_length=160)
    ttsInstructions: str = Field(default="", max_length=2000)
    ttsEngine: Literal["openrouter", "local", "browser", "off"] = "openrouter"
    systemPrompt: str = Field(
        default="Bạn là Long Vân, người bạn rồng thân thiện. Trả lời tiếng Việt rõ ràng, ấm áp, thường từ 2 đến 5 câu. Không giả vờ là người thật hoặc đã làm thao tác ngoài cuộc trò chuyện. Hạn chế Markdown vì câu trả lời có thể được đọc thành tiếng.",
        min_length=1,
        max_length=6000,
    )
    dailyQuota: int = Field(default=60, ge=1, le=10000)
    registrationOpen: bool = True
    ttsEnabled: bool = True
    freeOnly: bool = True
    maxTokens: int = Field(default=700, ge=50, le=2000)


class ConfigUpdate(BaseModel):
    config: dict = Field(default_factory=dict)
    apiKey: str | None = Field(default=None, max_length=512)
    clearKey: bool = False
