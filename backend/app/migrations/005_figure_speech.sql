ALTER TABLE historical_figures ADD COLUMN tts_model TEXT NOT NULL DEFAULT '';
ALTER TABLE historical_figures ADD COLUMN tts_instructions TEXT NOT NULL DEFAULT '';

UPDATE historical_figures
SET tts_model='fish-audio/s2.1-pro-free:free',
    tts_voice='0d8d700984bd49d3b286694256cbddde',
    tts_instructions='heroic, powerful, authoritative, dignified'
WHERE id='tran-hung-dao';
