import { useState } from "react";
import { Plus, Pencil, ExternalLink, X } from "lucide-react";
import { write, date } from "../../../services/api.js";

const blank = {
  title: "",
  author: "",
  url: "",
  topic: "",
  content: "",
  status: "draft",
};
export default function DocumentsPanel({ data, me, notify, onSaved }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function importDrafts() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/assets/starter-documents.json");
      if (!response.ok) throw new Error("Chưa tải được tài liệu mẫu.");
      const items = await response.json();
      let count = 0;
      for (const item of items) {
        if (data.items.some((existing) => existing.url === item.url)) continue;
        await write("admin/documents", { ...item, status: "draft" }, me.csrf);
        count++;
      }
      notify(
        count
          ? `Đã nhập ${count} bản nháp. Hãy kiểm tra nguồn trước khi duyệt.`
          : "Các nguồn gợi ý đã có trong thư viện.",
      );
    } catch (cause) {
      notify(cause.message);
    } finally {
      setBusy(false);
      onSaved();
    }
  }
  const field = (key) => ({
    value: draft[key],
    onChange: (event) => setDraft({ ...draft, [key]: event.target.value }),
  });
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { id, title, author, url, topic, content, status } = draft;
      await write(
        "admin/documents" + (id ? "/" + id : ""),
        { title, author, url, topic, content, status },
        me.csrf,
        id ? "PUT" : "POST",
      );
      setDraft(null);
      onSaved();
      notify("Đã lưu tài liệu.");
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="knowledge-manager">
      <div className="panel-heading">
        <p className="field-help">
          Có ba bản nháp gợi ý từ UNESCO và Bảo tàng Lịch sử quốc gia. Chúng
          chưa được duyệt và chưa dùng để trả lời.
        </p>
        <button className="btn" disabled={busy} onClick={importDrafts}>
          Nhập bản nháp gợi ý
        </button>
      </div>
      <div className="panel-heading">
        <p className="muted">
          {data.items.filter((item) => item.status === "approved").length} tài
          liệu đã duyệt · {data.items.length} tổng cộng
        </p>
        <button
          className="btn primary"
          onClick={() => {
            setDraft({ ...blank });
            setError("");
          }}
        >
          <Plus size={16} />
          Thêm tài liệu
        </button>
      </div>
      {draft && (
        <form className="panel document-editor" onSubmit={save}>
          <div className="panel-heading">
            <h2>{draft.id ? "Sửa tài liệu" : "Tài liệu mới"}</h2>
            <button
              type="button"
              className="icon-btn"
              aria-label="Đóng trình soạn tài liệu"
              onClick={() => setDraft(null)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="form-grid">
            <label>
              Tiêu đề
              <input {...field("title")} required maxLength={200} />
            </label>
            <label>
              Chủ đề
              <input
                {...field("topic")}
                required
                maxLength={100}
                placeholder="Ví dụ: Thăng Long – Hà Nội"
              />
            </label>
            <label>
              Tác giả / Cơ quan xuất bản
              <input {...field("author")} required maxLength={160} />
            </label>
            <label>
              Đường dẫn nguồn HTTPS
              <input
                {...field("url")}
                type="url"
                required
                maxLength={2000}
                placeholder="https://..."
              />
            </label>
          </div>
          <label>
            Nội dung tham khảo
            <textarea
              {...field("content")}
              required
              maxLength={30000}
              rows={12}
            />
          </label>
          <p className="field-help">
            Chỉ nhập nội dung bạn có quyền sử dụng. Kiểm tra sự kiện, niên đại
            và nguồn trước khi duyệt. AI chỉ nhận đoạn liên quan trong tài liệu
            đã duyệt.
          </p>
          <label>
            Trạng thái
            <select {...field("status")}>
              <option value="draft">Bản nháp — không dùng để trả lời</option>
              <option value="approved">Đã kiểm tra và duyệt nội dung</option>
            </select>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn primary" disabled={busy}>
            {busy ? "Đang lưu…" : "Lưu tài liệu"}
          </button>
        </form>
      )}
      {data.items.length === 0 ? (
        <div className="panel empty">
          <h2>Chưa có tài liệu lịch sử</h2>
          <p>
            Chuẩn bị nguồn cho các chủ đề đầu tiên, lưu bản nháp rồi duyệt sau
            khi kiểm tra. Hệ thống không tự đánh dấu nội dung là đã duyệt.
          </p>
        </div>
      ) : (
        <div className="document-list">
          {data.items.map((item) => (
            <article className="document-row" key={item.id}>
              <div>
                <span className="badge">{item.topic}</span>
                <h3>{item.title}</h3>
                <p>
                  {item.author} · Cập nhật {date(item.updated_at)}
                </p>
                <a href={item.url} target="_blank" rel="noreferrer">
                  Xem nguồn <ExternalLink size={13} />
                </a>
              </div>
              <div className="document-row-actions">
                <span
                  className={
                    "badge " + (item.status === "approved" ? "green" : "")
                  }
                >
                  {item.status === "approved" ? "Đã duyệt" : "Bản nháp"}
                </span>
                <button
                  className="btn"
                  onClick={() => {
                    setDraft(item);
                    setError("");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Pencil size={15} />
                  Sửa
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
