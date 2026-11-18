export function ChatModelPicker({ models, freeOnly, value, onChange }) {
  const choices = models.filter(
    (model) => model.output.includes("text") && model.id !== "openrouter/free",
  );
  const free = choices.filter((model) => model.free);
  const paid = choices.filter((model) => !model.free);
  const savedOnly =
    value !== "openrouter/free" && !choices.some((model) => model.id === value);
  return (
    <div className="model-picker">
      <label>
        Model chat
        <select
          name="chatModel"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          aria-describedby="chat-model-help"
        >
          {savedOnly && (
            <option value={value}>
              {value} · Đang lưu, chưa có trong danh sách
            </option>
          )}
          <optgroup label="Miễn phí">
            <option value="openrouter/free">
              OpenRouter · Tự chọn model miễn phí
            </option>
            {free.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name || model.id}
              </option>
            ))}
          </optgroup>
          {paid.length > 0 && (
            <optgroup label="Có phí" disabled={freeOnly}>
              {paid.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name || model.id} · Có phí
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      <p className="field-help" id="chat-model-help">
        {freeOnly
          ? "Bỏ chọn “Chỉ cho phép model miễn phí” ở trên để chọn model có phí."
          : "Model có phí dùng số dư OpenRouter của admin."}{" "}
        Bấm Lưu cấu hình để áp dụng cho các yêu cầu chat tiếp theo.
      </p>
      <p className="field-help">
        Mã model đang chọn: <code>{value}</code>
      </p>
    </div>
  );
}

export function VoicePicker({
  models,
  freeOnly,
  model,
  voice,
  onModel,
  onVoice,
}) {
  const speech = models.filter((item) => item.output.includes("speech"));
  const visible = speech.filter((item) => !freeOnly || item.free);
  const selected = speech.find((item) => item.id === model);
  const voices = selected?.voices || [];
  const gemini =
    speech.find((item) => item.id === "google/gemini-3.8-flash-tts") ||
    speech.find((item) => item.id === "google/gemini-3.1-flash-tts-preview");
  const suggestions = [
    ["Sulafat", "Ấm áp"],
    ["Aoede", "Nhẹ nhàng"],
    ["Puck", "Tươi vui"],
  ];
  function chooseModel(id) {
    onModel(id);
    onVoice("");
  }
  return (
    <>
      <label>
        Model giọng đọc
        <select
          name="ttsModel"
          aria-label="Model giọng đọc"
          value={model}
          onChange={(event) => chooseModel(event.target.value)}
        >
          <option value="">Chọn model TTS…</option>
          {!visible.some((item) => item.id === model) && model && (
            <option value={model}>{model} · Đang lưu</option>
          )}
          {visible.map((item) => (
            <option value={item.id} key={item.id}>
              {item.name} · {item.free ? "Miễn phí" : "Có phí"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Giọng đọc
        <select
          name="ttsVoice"
          aria-label="Giọng đọc"
          value={voice}
          onChange={(event) => onVoice(event.target.value)}
        >
          <option value="">Giọng mặc định của model</option>
          {voice && !voices.includes(voice) && (
            <option value={voice}>{voice} · Đang lưu</option>
          )}
          {voices.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      {gemini && (
        <div className="voice-suggestions">
          <span className="eyebrow">GỢI Ý NGHE THỬ · GEMINI TTS · CÓ PHÍ</span>
          <div className="model-actions">
            {suggestions
              .filter(([id]) => gemini.voices.includes(id))
              .map(([id, label]) => (
                <button
                  type="button"
                  className="btn small"
                  key={id}
                  disabled={freeOnly}
                  onClick={() => {
                    onModel(gemini.id);
                    onVoice(id);
                  }}
                >
                  {id} · {label}
                </button>
              ))}
          </div>
          <p className="field-help">
            Hỗ trợ tiếng Việt.{" "}
            {freeOnly
              ? "Tắt chế độ chỉ miễn phí để chọn các giọng này."
              : "Lưu cấu hình rồi bấm Thử giọng đã lưu để so sánh."}{" "}
            <a
              href="https://ai.google.dev/gemini-api/docs/speech-generation"
              target="_blank"
              rel="noreferrer"
            >
              Thông tin giọng
            </a>
          </p>
        </div>
      )}
      {freeOnly && (
        <p className="field-help">
          Ưu tiên miễn phí: Fish Audio hoặc HeyGen nếu còn trong danh mục. Chất
          lượng và hạn mức phụ thuộc nhà cung cấp.
        </p>
      )}
    </>
  );
}
