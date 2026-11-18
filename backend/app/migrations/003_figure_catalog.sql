CREATE TABLE historical_figures (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    period TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    system_prompt TEXT NOT NULL DEFAULT '',
    tts_voice TEXT NOT NULL DEFAULT '',
    portrait_url TEXT NOT NULL DEFAULT '',
    model_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
    published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);
INSERT INTO historical_figures(id,name,period,published,created_at,updated_at) VALUES
    ('tran-hung-dao','Trần Hưng Đạo','Nhà Trần',1,0,0),
    ('trung-trac','Trưng Trắc','Hai Bà Trưng',1,0,0),
    ('quang-trung','Quang Trung','Tây Sơn',1,0,0);
