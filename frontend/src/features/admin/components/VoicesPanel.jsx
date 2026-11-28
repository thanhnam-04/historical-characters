import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Plus,
  Pencil,
  Play,
  Square,
  Trash2,
  X,
  ExternalLink,
} from "lucide-react";
import { write } from "../../../services/api.js";
import { VoicePlayer } from "../../chat/voicePlayer.js";

const accents = {
  unknown: "Chưa xác định vùng miền",
  north: "Miền Bắc",
  central: "Miền Trung",
  south: "Miền Nam",
  standard: "Giọng phổ thông",
};
const blank = {
  name: "",
  description: "",
  accent: "unknown",
  engine: "openrouter",
  model: "fish-audio/s2.1-pro-free:free",
  voice: "",
  instructions: "",
  sourceUrl: "",
  enabled: true,
};
const editable = (item) =>
  Object.fromEntries(
    Object.keys(blank).map((key) => [key, item[key] ?? blank[key]]),
  );

export default function VoicesPanel({ data, me, notify, onSaved, onFigures }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [playing, setPlaying] = useState(null);
  const [sample, setSample] = useState(
    "Tướng sĩ hãy nghe! Hãy chung sức đồng lòng vì non sông Đại Việt!",
  );
  const dialog = useRef(null);
  const deleteDialog = useRef(null);
  const player = useRef(null);
  const previewId = useRef(null);
  useEffect(() => {
    const instance = new VoicePlayer(null, (active) =>
      setPlaying(active ? previewId.current : null),
    );
    player.current = instance;
    return () => {
      instance.dispose();
      player.current = null;
    };
  }, []);
  const field = (key) => ({
    value: draft[key],
    onChange: (event) =>
      setDraft((current) => ({ ...current, [key]: event.target.value })),
  });
  function edit(item = null) {
    player.current?.stop();
    setEditing(item?.id || null);
    setDraft(item ? editable(item) : { ...blank });
    setError("");
    dialog.current.showModal();
  }
  function changed() {
    window.dispatchEvent(new Event("historical:figures-changed"));
    onSaved();
  }
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await write(
        "admin/voices" + (editing ? "/" + editing : ""),
        draft,
        me.csrf,
        editing ? "PUT" : "POST",
      );
      dialog.current.close();
      notify("Đã lưu giọng vào kho.");
      changed();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }
  async function toggle(item) {
    if (busy) return;
    player.current?.stop();
    setBusy(true);
    try {
      await write(
        "admin/voices/" + item.id,
        { ...editable(item), enabled: !item.enabled },
        me.csrf,
        "PUT",
      );
      notify(
        item.enabled
          ? "Đã tắt giọng. Các nhân vật dùng giọng này sẽ tạm dừng đọc."
          : "Đã bật giọng đọc.",
      );
      changed();
    } catch (cause) {
      notify(cause.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (busy || !deleting) return;
    setBusy(true);
    setError("");
    try {
      await write("admin/voices/" + deleting.id, {}, me.csrf, "DELETE");
      deleteDialog.current.close();
      setDeleting(null);
      notify("Đã xóa giọng khỏi kho.");
      changed();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }
  async function preview(item) {
    if (playing === item.id) {
      player.current?.stop();
      return;
    }
    if (!sample.trim()) {
      notify("Nhập nội dung để nghe thử.");
      return;
    }
    previewId.current = item.id;
    try {
      await player.current?.play({
        text: sample.trim(),
        previewVoiceId: item.id,
        engine: item.engine,
        csrf: me.csrf,
      });
    } catch (cause) {
      notify(cause.message);
    }
  }
  const query = search.trim().toLocaleLowerCase("vi");
  const items = data.items.filter(
    (item) =>
      (status === "all" || item.enabled === (status === "enabled")) &&
      [
        item.name,
        item.description,
        accents[item.accent],
        ...item.figures.map((figure) => figure.name),
      ]
        .join(" ")
        .toLocaleLowerCase("vi")
        .includes(query),
  );

  return (
    <section className="voice-library">
      <div className="panel-heading">
        <p className="muted">
          {data.items.length} giọng đã lưu ·{" "}
          {data.items.filter((item) => item.enabled).length} đang bật
        </p>
        <button className="btn primary" disabled={busy} onClick={() => edit()}>
          <Plus size={16} /> Thêm giọng đọc
        </button>
      </div>
      <div className="panel voice-library-controls">
        <div className="form-grid">
          <label>
            Tìm giọng đọc
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tên giọng, vùng miền hoặc nhân vật…"
            />
          </label>
          <label>
            Trạng thái
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">Tất cả giọng</option>
              <option value="enabled">Đang bật</option>
              <option value="disabled">Đang tắt</option>
            </select>
          </label>
        </div>
        <label>
          Nội dung nghe thử
          <textarea
            rows={2}
            maxLength={400}
            value={sample}
            onChange={(event) => setSample(event.target.value)}
          />
        </label>
        <p className="field-help">
          Nghe thử dùng nội dung này và tính một lượt đọc.{" "}
          {data.freeOnly
            ? "Hệ thống đang chỉ cho phép model miễn phí."
            : "Giọng có phí sẽ dùng credit của dịch vụ đã kết nối."}
        </p>
        {data.ttsEnabled === false && (
          <p className="form-error">
            Giọng đọc đang tắt trong Cấu hình AI. Bật lại để nghe thử.
          </p>
        )}
      </div>
      {items.length === 0 ? (
        <div className="panel empty">
          <AudioLines />
          <h2>
            {data.items.length
              ? "Không có giọng phù hợp"
              : "Kho giọng đang trống"}
          </h2>
          <p>
            {data.items.length
              ? "Thử tên khác hoặc đổi bộ lọc."
              : "Thêm giọng đọc để nghe thử và dùng cho nhân vật."}
          </p>
        </div>
      ) : (
        <div className="voice-library-grid">
          {items.map((item) => (
            <article className="panel voice-library-card" key={item.id}>
              <div className="voice-library-card-heading">
                <span className="voice-library-icon">
                  <AudioLines size={23} />
                </span>
                <span className={"badge " + (item.enabled ? "green" : "")}>
                  {item.enabled ? "Đang bật" : "Đang tắt"}
                </span>
              </div>
              <h2>{item.name}</h2>
              <div className="voice-library-tags">
                <span className="badge">
                  {accents[item.accent] || accents.unknown}
                </span>
                <span className="badge">
                  {item.engine === "local" ? "Chạy trên máy" : "OpenRouter"}
                </span>
                <span className={"badge " + (item.free ? "green" : "")}>
                  {item.free ? "Model miễn phí" : "Model có phí"}
                </span>
              </div>
              <p className="voice-library-description">
                {item.description || "Chưa có ghi chú về giọng này."}
              </p>
              <div className="voice-library-usage">
                <strong>Nhân vật đang dùng</strong>
                <p>
                  {item.figures.length
                    ? item.figures.map((figure) => figure.name).join(", ")
                    : "Chưa gán cho nhân vật"}
                </p>
                <button className="btn small" onClick={onFigures}>
                  Gán cho nhân vật
                </button>
              </div>
              {item.sourceUrl && (
                <a
                  className="voice-library-source"
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Nguồn giọng <ExternalLink size={13} />
                </a>
              )}
              <div className="voice-library-actions">
                <button
                  className="btn primary small"
                  disabled={
                    busy ||
                    data.ttsEnabled === false ||
                    (data.freeOnly && !item.free)
                  }
                  onClick={() => preview(item)}
                  aria-label={
                    (playing === item.id ? "Dừng nghe " : "Nghe thử ") +
                    item.name
                  }
                >
                  {playing === item.id ? (
                    <Square size={14} />
                  ) : (
                    <Play size={14} />
                  )}
                  {playing === item.id ? "Dừng nghe" : "Nghe thử"}
                </button>
                <button
                  className="btn small"
                  disabled={busy}
                  onClick={() => edit(item)}
                  aria-label={"Sửa " + item.name}
                >
                  <Pencil size={14} /> Sửa
                </button>
                <button
                  className="btn small"
                  disabled={busy}
                  onClick={() => toggle(item)}
                  aria-label={(item.enabled ? "Tắt " : "Bật ") + item.name}
                >
                  {item.enabled ? "Tắt" : "Bật"}
                </button>
                <button
                  className="icon-btn"
                  disabled={busy || item.figures.length > 0}
                  title={
                    item.figures.length
                      ? "Đổi giọng cho nhân vật trước khi xóa"
                      : "Xóa khỏi kho"
                  }
                  aria-label={"Xóa " + item.name}
                  onClick={() => {
                    player.current?.stop();
                    setDeleting(item);
                    setError("");
                    deleteDialog.current.showModal();
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <dialog
        className="figure-editor voice-editor"
        ref={dialog}
        aria-labelledby="voice-editor-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <form onSubmit={save}>
          <div className="figure-dialog-heading">
            <h2 id="voice-editor-title">
              {editing ? "Sửa giọng đọc" : "Thêm giọng vào kho"}
            </h2>
            <button
              type="button"
              className="icon-btn"
              aria-label="Đóng chỉnh sửa giọng"
              disabled={busy}
              onClick={() => dialog.current.close()}
            >
              <X size={18} />
            </button>
          </div>
          <label>
            Tên giọng
            <input
              autoFocus
              required
              maxLength={100}
              {...field("name")}
              placeholder="Ví dụ: Giọng nam Bắc — uy nghi"
            />
          </label>
          <label>
            Mô tả / ghi chú
            <textarea
              rows={3}
              maxLength={600}
              {...field("description")}
              placeholder="Chất giọng, cách diễn và nhân vật phù hợp…"
            />
          </label>
          <div className="form-grid">
            <label>
              Vùng miền
              <select {...field("accent")}>
                {Object.entries(accents).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dịch vụ
              <select
                value={draft.engine}
                onChange={(event) => {
                  const engine = event.target.value;
                  setDraft((current) => ({
                    ...current,
                    engine,
                    model:
                      engine === "local"
                        ? "local/vieneu-v3-turbo:free"
                        : "fish-audio/s2.1-pro-free:free",
                    voice: engine === "local" ? "grand-epic-recreated" : "",
                    instructions: "",
                  }));
                }}
              >
                <option value="openrouter">OpenRouter</option>
                <option value="local">Giọng sử thi trên máy</option>
              </select>
            </label>
          </div>
          <label>
            Model giọng đọc
            <input
              required
              maxLength={160}
              readOnly={draft.engine === "local"}
              {...field("model")}
            />
          </label>
          <label>
            Mã giọng
            <input
              maxLength={160}
              readOnly={draft.engine === "local"}
              {...field("voice")}
              placeholder="Mã giọng từ nhà cung cấp"
            />
          </label>
          {draft.engine === "local" ? (
            <p className="field-help">
              Bản tái tạo từ mẫu Grand Epic Narrator bằng VieNeu. Chất giọng và
              cách diễn lấy từ mẫu đã lưu trên máy.
            </p>
          ) : (
            <label>
              Cách diễn giọng
              <textarea
                rows={3}
                maxLength={2000}
                {...field("instructions")}
                placeholder="Chỉ dẫn ngắn gọn theo model đang dùng"
              />
            </label>
          )}
          <label>
            Đường dẫn nguồn
            <input
              type="url"
              maxLength={2000}
              {...field("sourceUrl")}
              placeholder="https://…"
            />
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  enabled: event.target.checked,
                }))
              }
            />{" "}
            Bật giọng để gán và đọc cho nhân vật
          </label>
          {editing && (
            <p className="field-help">
              Thay đổi giọng trong kho sẽ áp dụng cho mọi nhân vật đang dùng
              giọng này.
            </p>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn primary" disabled={busy}>
            {busy ? "Đang lưu…" : "Lưu giọng đọc"}
          </button>
        </form>
      </dialog>
      <dialog
        className="figure-editor voice-delete-dialog"
        ref={deleteDialog}
        aria-labelledby="voice-delete-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <h2 id="voice-delete-title">Xóa giọng khỏi kho?</h2>
        <p>{deleting?.name}</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="voice-library-actions">
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              deleteDialog.current.close();
              setDeleting(null);
            }}
          >
            Giữ lại
          </button>
          <button className="btn danger" disabled={busy} onClick={remove}>
            {busy ? "Đang xóa…" : "Xóa giọng"}
          </button>
        </div>
      </dialog>
    </section>
  );
}
