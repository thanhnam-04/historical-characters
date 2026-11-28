import { useRef, useState } from "react";
import { Plus, Pencil, X } from "lucide-react";
import { write } from "../../../services/api.js";
import FigurePortrait from "../../../components/FigurePortrait.jsx";
import FigureModelField from "./FigureModelField.jsx";

const blank = {
  name: "",
  period: "",
  description: "",
  systemPrompt: "",
  ttsVoice: "",
  ttsModel: "",
  ttsInstructions: "",
  voiceProfileId: null,
  portraitUrl: "",
  modelId: null,
  published: false,
};
const editable = (figure) =>
  Object.fromEntries(
    Object.keys(blank).map((key) => [key, figure[key] ?? blank[key]]),
  );

export default function FiguresPanel({
  data,
  me,
  notify,
  onSaved,
  onModels,
  onVoices,
}) {
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const dialog = useRef(null);
  function edit(figure = null) {
    setEditing(figure?.id || null);
    setDraft(figure ? editable(figure) : { ...blank });
    setError("");
    setEditorOpen(true);
    dialog.current.showModal();
  }
  const field = (name, value) =>
    setDraft((current) => ({ ...current, [name]: value }));
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await write(
        "admin/figures" + (editing ? "/" + editing : ""),
        draft,
        me.csrf,
        editing ? "PUT" : "POST",
      );
      dialog.current.close();
      window.dispatchEvent(new Event("historical:figures-changed"));
      notify(
        draft.published
          ? "Đã lưu. Nhân vật đang hiển thị cho người dùng."
          : "Đã lưu nhân vật ở chế độ ẩn.",
      );
      onSaved();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }
  async function toggle(figure) {
    if (busy) return;
    setBusy(true);
    try {
      await write(
        "admin/figures/" + figure.id,
        { ...editable(figure), published: !figure.published },
        me.csrf,
        "PUT",
      );
      window.dispatchEvent(new Event("historical:figures-changed"));
      notify(
        figure.published
          ? "Đã ẩn nhân vật khỏi danh sách người dùng."
          : "Đã hiển thị nhân vật cho người dùng.",
      );
      onSaved();
    } catch (cause) {
      notify(cause.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel figure-admin">
      <div className="panel-heading">
        <h2>Danh sách nhân vật</h2>
        <button className="btn primary" disabled={busy} onClick={() => edit()}>
          <Plus size={16} /> Thêm nhân vật
        </button>
      </div>
      {data.items.length === 0 && (
        <p>Chưa có nhân vật. Thêm nhân vật để người dùng chọn và trò chuyện.</p>
      )}
      <div className="figure-admin-list">
        {data.items.map((figure) => (
          <article key={figure.id}>
            <FigurePortrait figure={figure} />
            <div className="figure-admin-name">
              <strong>{figure.name}</strong>
              <small>{figure.period || "Chưa có mô tả thời kỳ"}</small>
              {figure.model && <small>3D: {figure.model.name}</small>}
              {figure.voiceProfileName && (
                <small>Giọng: {figure.voiceProfileName}</small>
              )}
            </div>
            <span className={"badge " + (figure.published ? "green" : "")}>
              {figure.published ? "Đang hiển thị" : "Đang ẩn"}
            </span>
            <button
              className="btn small"
              disabled={busy}
              onClick={() => toggle(figure)}
              aria-label={
                (figure.published ? "Ẩn " : "Hiển thị ") + figure.name
              }
            >
              {figure.published ? "Ẩn" : "Hiển thị"}
            </button>
            <button
              className="btn small"
              disabled={busy}
              aria-label={
                (figure.model ? "Đổi 3D cho " : "Gắn 3D cho ") + figure.name
              }
              onClick={() => edit(figure)}
            >
              {figure.model ? "Đổi 3D" : "Gắn 3D"}
            </button>
            <button
              className="icon-btn"
              disabled={busy}
              aria-label={"Sửa " + figure.name}
              onClick={() => edit(figure)}
            >
              <Pencil size={16} />
            </button>
          </article>
        ))}
      </div>
      <dialog
        className="figure-editor"
        ref={dialog}
        aria-labelledby="figure-editor-title"
        onClose={() => setEditorOpen(false)}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <form onSubmit={save}>
          <div className="figure-dialog-heading">
            <h2 id="figure-editor-title">
              {editing ? "Sửa nhân vật" : "Thêm nhân vật"}
            </h2>
            <button
              type="button"
              className="icon-btn"
              disabled={busy}
              aria-label="Đóng chỉnh sửa nhân vật"
              onClick={() => dialog.current.close()}
            >
              <X size={18} />
            </button>
          </div>
          <label>
            Tên nhân vật
            <input
              required
              autoFocus
              maxLength={80}
              value={draft.name}
              onChange={(e) => field("name", e.target.value)}
            />
          </label>
          <FigureModelField
            models={data.models}
            value={draft.modelId}
            onChange={(id) => field("modelId", id)}
            csrf={me.csrf}
            open={editorOpen}
            busy={busy}
            setBusy={setBusy}
          />
          <label>
            Thời kỳ
            <input
              maxLength={120}
              placeholder="Ví dụ: Nhà Trần"
              value={draft.period}
              onChange={(e) => field("period", e.target.value)}
            />
          </label>
          <label>
            Giới thiệu ngắn
            <textarea
              rows={2}
              maxLength={500}
              value={draft.description}
              onChange={(e) => field("description", e.target.value)}
            />
          </label>
          <label>
            Hướng dẫn cách trả lời
            <textarea
              rows={4}
              maxLength={4000}
              placeholder="Ví dụ: Giải thích gần gũi, phù hợp với học sinh. Tập trung vào những bài học từ lịch sử."
              value={draft.systemPrompt}
              onChange={(e) => field("systemPrompt", e.target.value)}
            />
          </label>
          <label>
            Giọng đọc từ kho
            <select
              value={
                draft.voiceProfileId ||
                (draft.ttsModel || draft.ttsVoice || draft.ttsInstructions
                  ? "custom"
                  : "")
              }
              onChange={(event) => {
                const value = event.target.value;
                if (value === "custom")
                  setDraft((current) => ({
                    ...current,
                    voiceProfileId: null,
                    ttsModel:
                      current.ttsModel || "fish-audio/s2.1-pro-free:free",
                  }));
                else
                  setDraft((current) => ({
                    ...current,
                    voiceProfileId: value || null,
                    ttsModel: "",
                    ttsVoice: "",
                    ttsInstructions: "",
                  }));
              }}
            >
              <option value="">Dùng giọng mặc định</option>
              {(data.voices || []).map((voice) => (
                <option
                  key={voice.id}
                  value={voice.id}
                  disabled={!voice.enabled}
                >
                  {voice.name}
                  {voice.enabled ? "" : " (đang tắt)"}
                </option>
              ))}
              <option value="custom">Nhập cấu hình giọng riêng</option>
            </select>
          </label>
          {draft.voiceProfileId && (
            <p className="field-help">
              {
                data.voices?.find((voice) => voice.id === draft.voiceProfileId)
                  ?.description
              }{" "}
              Thay đổi giọng trong kho sẽ áp dụng cho nhân vật này.
            </p>
          )}
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={() => {
              dialog.current.close();
              onVoices?.();
            }}
          >
            Quản lý kho giọng đọc AI
          </button>
          <details className="figure-optional">
            <summary>Ảnh đại diện và giọng đọc (tuỳ chọn)</summary>
            <label>
              Link ảnh đại diện
              <input
                type="url"
                maxLength={2000}
                placeholder="https://…"
                value={draft.portraitUrl}
                onChange={(e) => field("portraitUrl", e.target.value)}
              />
            </label>
            {!draft.voiceProfileId && (
              <>
                <label>
                  Mã giọng đọc
                  <input
                    maxLength={160}
                    value={draft.ttsVoice}
                    onChange={(e) => field("ttsVoice", e.target.value)}
                    placeholder="Để trống để dùng giọng đọc chung"
                  />
                </label>
                <label>
                  Model giọng AI riêng
                  <input
                    maxLength={160}
                    value={draft.ttsModel}
                    onChange={(e) => field("ttsModel", e.target.value)}
                    placeholder="Để trống để dùng cấu hình chung"
                  />
                </label>
                <label>
                  Cách diễn giọng
                  <textarea
                    rows={5}
                    maxLength={2000}
                    value={draft.ttsInstructions}
                    onChange={(e) => field("ttsInstructions", e.target.value)}
                    placeholder="Ví dụ: Giọng nam trưởng thành, hào hùng, uy nghi, nhấn lời dứt khoát."
                  />
                </label>
                <p className="field-help">
                  Giọng AI riêng dùng cho nhân vật này, kể cả khi giọng chung là
                  giọng trình duyệt. Nếu chỉ nhập cách diễn, dùng Fish Audio
                  miễn phí. Tắt giọng đọc trong cấu hình chung vẫn tắt mọi nhân
                  vật.
                </p>
                {draft.ttsModel === "local/vieneu-v3-turbo:free" && (
                  <p className="field-help">
                    Giọng sử thi chạy trên máy này, tái tạo từ mẫu Grand Epic
                    Narrator bạn đã chọn. Đây là bản tái tạo bằng VieNeu, không
                    phải dịch vụ NaturalReader. Cách diễn lấy từ mẫu giọng.
                  </p>
                )}
              </>
            )}
          </details>
          <label className="check-row">
            <input
              type="checkbox"
              checked={draft.published}
              onChange={(e) => field("published", e.target.checked)}
            />{" "}
            Hiển thị cho người dùng
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => dialog.current.close()}
            >
              Hủy
            </button>
            <button className="btn primary" disabled={busy}>
              {busy ? "Đang lưu…" : "Lưu nhân vật"}
            </button>
          </div>
        </form>
      </dialog>
      <button className="text-button" onClick={onModels}>
        Mở thư viện mô hình 3D
      </button>
    </section>
  );
}
