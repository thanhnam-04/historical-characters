CREATE TABLE model_optimizations (
    character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK(status IN ('queued','processing','ready','unchanged','failed')),
    report TEXT,
    updated_at INTEGER NOT NULL
);
