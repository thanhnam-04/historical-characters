"""Only explicitly reviewed documents can become model context or public references."""

import json
import re
import unicodedata
from urllib.parse import urlsplit

from app.core.errors import AppError
from app.database import new_id, now


class KnowledgeService:
    def __init__(self, db):
        self.db = db

    def list(self):
        return self.db.all("SELECT * FROM documents ORDER BY updated_at DESC")

    def save(self, actor, payload, document_id=None):
        document_id = document_id or new_id()
        if payload.status == "approved" and len(payload.content.strip()) < 100:
            raise AppError(400, "Tài liệu cần ít nhất 100 ký tự nội dung trước khi duyệt.")
        if urlsplit(str(payload.url)).scheme != "https":
            raise AppError(400, "Nguồn tài liệu cần dùng HTTPS.")
        with self.db.transaction() as connection:
            connection.execute(
                "INSERT INTO documents VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,author=excluded.author,url=excluded.url,topic=excluded.topic,content=excluded.content,status=excluded.status,updated_at=excluded.updated_at,reviewed_by=excluded.reviewed_by",
                (
                    document_id,
                    payload.title.strip(),
                    payload.author.strip(),
                    str(payload.url),
                    payload.topic.strip(),
                    payload.content.strip(),
                    payload.status,
                    now(),
                    actor["id"] if payload.status == "approved" else None,
                ),
            )
            connection.execute("DELETE FROM documents_search WHERE document_id=?", (document_id,))
            if payload.status == "approved":
                connection.execute(
                    "INSERT INTO documents_search VALUES(?,?,?,?)",
                    (document_id, payload.title, payload.topic, payload.content),
                )
        self.db.audit(actor["id"], "document.save", document_id, status=payload.status)
        return self.db.one("SELECT * FROM documents WHERE id=?", document_id)

    def retrieve(self, text):
        stop = set(
            "toi ban minh mot nhung cac hay ke cho ve gi vi sao la cua va co duoc trong khi thi ma voi nay nay ay vay nhu the nao tim hieu lich su hoac them ro noi giai thich".split()
        )

        def useful(term):
            plain = "".join(
                char
                for char in unicodedata.normalize("NFD", term.casefold())
                if unicodedata.category(char) != "Mn"
            ).replace("đ", "d")
            return len(plain) >= 2 and plain not in stop

        terms = [term for term in re.findall(r"[^\W_]+", text, flags=re.UNICODE) if useful(term)][
            :24
        ]
        if not terms:
            return []
        query = " OR ".join('"' + term + '"' for term in terms)
        rows = self.db.all(
            "SELECT d.*,snippet(documents_search,3,'','',' … ',60) excerpt FROM documents_search JOIN documents d ON d.id=documents_search.document_id WHERE documents_search MATCH ? AND d.status='approved' ORDER BY bm25(documents_search,0,4,3,1) LIMIT 3",
            query,
        )
        return [
            {
                "id": row["id"],
                "label": f"D{index + 1}",
                "title": row["title"],
                "author": row["author"],
                "url": row["url"],
                "excerpt": row["excerpt"][:2400],
            }
            for index, row in enumerate(rows)
        ]

    def attach(self, message_id, sources):
        public = [
            {key: source[key] for key in ("id", "label", "title", "author", "url")}
            for source in sources
        ]
        self.db.execute(
            "INSERT OR REPLACE INTO message_sources VALUES(?,?)",
            message_id,
            json.dumps(public, ensure_ascii=False),
        )
        return public

    def sources(self, messages):
        for message in messages:
            row = self.db.one(
                "SELECT sources FROM message_sources WHERE message_id=?", message["id"]
            )
            message["sources"] = json.loads(row["sources"]) if row else []
        return messages
