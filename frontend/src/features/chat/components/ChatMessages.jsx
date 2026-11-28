import {
  Volume2,
  LoaderCircle,
  Flag,
  ExternalLink,
  BookOpen,
  Sparkles,
} from "lucide-react";
import FigurePicker from "./FigurePicker.jsx";
import QuestionStarters from "./QuestionStarters.jsx";

function Thinking({ children }) {
  return (
    <span className="thinking" role="status">
      {children}
      <span className="thinking-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}

export default function ChatMessages({
  hasOlder,
  switching,
  olderBusy,
  loadOlder,
  loading,
  messages,
  speechDisplay,
  me,
  play,
  bottom,
  report,
  archived,
  figure,
  choosingFigure,
  chooseFigure,
  catalog,
  chooseQuestion,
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
          {!archived && (
            <span className="discovery-tag">
              {choosingFigure ? (
                <BookOpen size={17} aria-hidden="true" />
              ) : (
                <Sparkles size={17} aria-hidden="true" />
              )}
              {choosingFigure
                ? "Mỗi câu hỏi, một điều mới"
                : "Cuộc trò chuyện của bạn"}
            </span>
          )}
          <h1 id="chat-start-title">
            {archived ? (
              "Chưa có tin nhắn."
            ) : choosingFigure ? (
              <>
                Cùng khám phá <span>lịch sử Việt Nam</span>
              </>
            ) : figure ? (
              `Cùng gặp gỡ ${figure.name}`
            ) : (
              "Bắt đầu trò chuyện"
            )}
          </h1>
          <p className="welcome-description">
            {archived
              ? "Khôi phục hội thoại để tiếp tục trao đổi."
              : choosingFigure
                ? "Gặp gỡ người xưa, lắng nghe câu chuyện và hỏi những điều bạn tò mò. Hôm nay, bạn muốn trò chuyện với ai?"
                : "Không cần một câu hỏi thật khó. Hãy bắt đầu bằng điều bạn muốn biết nhé!"}
          </p>
          {choosingFigure && (
            <ol className="discovery-steps" aria-label="Cách bắt đầu">
              <li>
                <span>1</span>Chọn nhân vật
              </li>
              <li>
                <span>2</span>Đặt câu hỏi
              </li>
              <li>
                <span>3</span>Nghe chuyện xưa
              </li>
            </ol>
          )}
          {choosingFigure && (
            <FigurePicker
              onSelect={chooseFigure}
              items={catalog.items}
              loading={catalog.loading}
              error={catalog.error}
              onRetry={catalog.reload}
            />
          )}
          {!choosingFigure && !archived && chooseQuestion && (
            <QuestionStarters
              onChoose={chooseQuestion}
              disabled={!me.config.ready}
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
              Phòng trò chuyện đang được chuẩn bị. Bạn hãy quay lại sau một chút
              nhé.
            </div>
          )}
        </section>
      ) : (
        messages.map((m) => (
          <article
            className={"message " + m.role}
            key={m.id}
            data-new={m.id.startsWith("local-") || undefined}
          >
            <span className="message-author">
              {m.role === "user" ? "Bạn" : figure?.name || "Long Vân"}
            </span>
            <div className="bubble">
              {speechDisplay?.messageId === m.id
                ? m.content.slice(0, speechDisplay.characters) || (
                    <Thinking>
                      {speechDisplay.phase === "generating"
                        ? "Đang soạn câu trả lời…"
                        : "Đang chuẩn bị giọng đọc…"}
                    </Thinking>
                  )
                : m.content || <Thinking>Đang trả lời…</Thinking>}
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
