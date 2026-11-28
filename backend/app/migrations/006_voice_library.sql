CREATE TABLE voice_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    accent TEXT NOT NULL DEFAULT 'unknown',
    engine TEXT NOT NULL CHECK(engine IN ('openrouter','local')),
    model TEXT NOT NULL,
    voice TEXT NOT NULL DEFAULT '',
    instructions TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

INSERT INTO voice_profiles VALUES (
    'grand-epic-local', 'Grand Epic — sử thi (tái tạo)',
    'Giọng nam sử thi tái tạo từ mẫu Grand Epic Narrator bằng VieNeu. Chạy trên máy, có thể khác giọng gốc NaturalReader.',
    'unknown', 'local', 'local/vieneu-v3-turbo:free', 'grand-epic-recreated', '',
    'https://www.naturalreaders.com/ai-voices/vietnamese/', 1,
    CAST(strftime('%s','now') AS INTEGER)*1000, CAST(strftime('%s','now') AS INTEGER)*1000
);
INSERT INTO voice_profiles VALUES (
    'fish-vietnamese-deep', 'Nam trầm — Fish Audio',
    'Giọng nam trầm tiếng Việt, phong cách mạnh mẽ và uy nghi. Dùng model miễn phí có giới hạn lượt gọi.',
    'unknown', 'openrouter', 'fish-audio/s2.1-pro-free:free',
    '0d8d700984bd49d3b286694256cbddde', 'heroic, powerful, authoritative, dignified',
    'https://fish.audio/app/m/0d8d700984bd49d3b286694256cbddde/', 1,
    CAST(strftime('%s','now') AS INTEGER)*1000, CAST(strftime('%s','now') AS INTEGER)*1000
);

ALTER TABLE historical_figures ADD COLUMN voice_profile_id TEXT REFERENCES voice_profiles(id) ON DELETE RESTRICT;
CREATE INDEX historical_figures_voice ON historical_figures(voice_profile_id);

UPDATE historical_figures
SET voice_profile_id=(
    SELECT v.id FROM voice_profiles v
    WHERE v.model=historical_figures.tts_model AND v.voice=historical_figures.tts_voice
      AND v.instructions=historical_figures.tts_instructions
    LIMIT 1
)
WHERE tts_model<>'';

-- Preserve custom speech settings from existing databases as named profiles.
INSERT INTO voice_profiles (id,name,description,engine,model,voice,instructions,created_at,updated_at)
SELECT 'imported-'||id, name||' — giọng đã lưu', 'Chuyển từ cấu hình giọng riêng của nhân vật.',
    CASE WHEN tts_model='local/vieneu-v3-turbo:free' THEN 'local' ELSE 'openrouter' END,
    tts_model,tts_voice,tts_instructions,created_at,updated_at
FROM historical_figures WHERE tts_model<>'' AND voice_profile_id IS NULL;

UPDATE historical_figures SET voice_profile_id='imported-'||id
WHERE tts_model<>'' AND voice_profile_id IS NULL;
