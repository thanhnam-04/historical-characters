CREATE TABLE IF NOT EXISTS message_sources (
    message_id TEXT PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE,
    sources TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS message_requests (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
    conversation_id TEXT NOT NULL REFERENCES conversations(id), content TEXT NOT NULL,
    user_message_id TEXT, answer_message_id TEXT, status TEXT NOT NULL,
    updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, url TEXT NOT NULL,
    topic TEXT NOT NULL, content TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft',
    updated_at INTEGER NOT NULL, reviewed_by TEXT REFERENCES users(id)
);
CREATE VIRTUAL TABLE IF NOT EXISTS documents_search USING fts5(
    document_id UNINDEXED, title, topic, content, tokenize='unicode61 remove_diacritics 2'
);
CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
    message_id TEXT REFERENCES messages(id) ON DELETE CASCADE,
    reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS requests_conversation ON message_requests(conversation_id);
CREATE INDEX IF NOT EXISTS reports_created ON reports(created_at);
