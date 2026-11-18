import { useState } from "react";
import { write, date } from "../../../services/api.js";

export default function ReportsPanel({ data, me, notify, onSaved }) {
  const [busy, setBusy] = useState(null);
  async function resolve(item) {
    setBusy(item.id);
    try {
      await write(
        "admin/reports/" + item.id,
        { status: item.status === "open" ? "resolved" : "open" },
        me.csrf,
        "PATCH",
      );
      onSaved();
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(null);
    }
  }
  if (!data.items.length)
    return <div className="panel empty">Chưa có báo cáo nội dung.</div>;
  return (
    <div className="report-list">
      {data.items.map((item) => (
        <article className="panel report-row" key={item.id}>
          <div className="panel-heading">
            <h2>{item.name}</h2>
            <span
              className={"badge " + (item.status === "resolved" ? "green" : "")}
            >
              {item.status === "resolved" ? "Đã xử lý" : "Cần kiểm tra"}
            </span>
          </div>
          <p className="muted">{date(item.created_at)}</p>
          <h3>Lý do báo cáo</h3>
          <p>{item.reason}</p>
          <details>
            <summary>Xem câu trả lời bị báo sai</summary>
            <blockquote>{item.content}</blockquote>
          </details>
          <button
            className="btn"
            disabled={busy === item.id}
            onClick={() => resolve(item)}
          >
            {item.status === "open" ? "Đánh dấu đã xử lý" : "Mở lại báo cáo"}
          </button>
        </article>
      ))}
    </div>
  );
}
