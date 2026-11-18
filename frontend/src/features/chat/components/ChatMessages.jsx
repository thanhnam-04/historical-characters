import { Volume2, LoaderCircle, Flag, ExternalLink } from "lucide-react";
import FigurePicker from "./FigurePicker.jsx";
export default function ChatMessages({
  hasOlder,
  switching,
  olderBusy,
  loadOlder,
  loading,
  messages,
  me,
  play,
  bottom,
  report,
  archived,
  figure,
  choosingFigure,
  chooseFigure,
  catalog,
}) {
  return (
    <div
      className="messages"
      role="log"
      aria-live="polite"
      aria-label="Tin nhắn"
    >
      {hasOlder && !switching && (
        <button className="btn small" disabled={olderBusy} onClick={loadOlder}>
          Tải tin nhắn cũ hơn
        </button>
      )}
      {loading || switching ? (
        <div className="empty">
          <LoaderCircle className="spin" size={19} />
          Đang tải hội thoại…
        </div>
      ) : messages.length === 0 ? (
        <section className="welcome-message" aria-labelledby="chat-start-title">
          <h1 id="chat-start-title">
            {archived
              ? "Chưa có tin nhắn."
              : choosingFigure
                ? "Bạn muốn trò chuyện với ai?"
                : figure
                  ? `Xin chào, ta là ${figure.name}.`
                  : "Bắt đầu trò chuyện"}
          </h1>
          <p className="welcome-description">
            {archived
              ? "Khôi phục hội thoại để tiếp tục trao đổi."
              : choosingFigure
                ? "Chọn một nhân vật để bắt đầu."
                : "Gõ tin nhắn hoặc nhấn micro để đặt câu hỏi."}
          </p>
          {choosingFigure && (
            <FigurePicker
              onSelect={chooseFigure}
              items={catalog.items}
              loading={catalog.loading}
              error={catalog.error}
              onRetry={catalog.reload}
            />
          )}
          {me.config.knowledgeRequired && !me.config.knowledgeReady && (
            <div className="connection-note">
              Kho tài liệu chưa có nội dung đã duyệt. Quản trị viên cần chuẩn bị
              tài liệu trước khi mở chat.
            </div>
          )}
          {!me.config.ready && (
            <div className="connection-note">
              Admin chưa kết nối AI. Sau khi cấu hình OpenRouter, bạn có thể bắt
              đầu trò chuyện ngay.
            </div>
          )}
        </section>
      ) : (
        messages.map((m) => (
          <article className={"message " + m.role} key={m.id}>
            <span className="message-author">
              {m.role === "user" ? "Bạn" : figure?.name || "Long Vân"}
            </span>
            <div className="bubble">
              {m.content || <span className="thinking">Đang trả lời…</span>}
            </div>
            {m.sources?.length > 0 && (
              <details className="message-sources">
                <summary>Tài liệu để đối chiếu ({m.sources.length})</summary>
                <ul>
                  {m.sources.map((source) => (
                    <li key={source.id}>
                      <a href={source.url} target="_blank" rel="noreferrer">
                        [{source.label}] {source.title}{" "}
                        <ExternalLink size={12} />
                      </a>
                      <span>{source.author}</span>
                    </li>
                  ))}
                </ul>
                <p>
                  Hãy kiểm tra nội dung gốc; việc truy xuất tài liệu không bảo
                  đảm mọi chi tiết trong câu trả lời đều chính xác.
                </p>
              </details>
            )}
            {m.status === "interrupted" && (
              <small className="muted">Câu trả lời đã dừng giữa chừng.</small>
            )}
            {m.role === "assistant" &&
              m.content &&
              !m.id.startsWith("local-") && (
                <div className="message-actions">
                  {me.config.ttsEnabled && me.config.ttsEngine !== "off" && (
                    <button className="read-message" onClick={() => play(m)}>
                      <Volume2 size={14} />
                      Nghe lại
                    </button>
                  )}
                  <button className="read-message" onClick={() => report(m)}>
                    <Flag size={13} />
                    Báo thông tin sai
                  </button>
                </div>
              )}
          </article>
        ))
      )}
      <div ref={bottom} />
    </div>
  );
}
