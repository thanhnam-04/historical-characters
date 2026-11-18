import { useChatController } from "./useChatController.js";
import { useState, useRef, useEffect, useMemo } from "react";
import { write } from "../../services/api.js";
import ChatMessages from "./components/ChatMessages.jsx";
import FigurePicker from "./components/FigurePicker.jsx";
import { useFigureCatalog } from "./useFigureCatalog.js";
import {
  ArrowUp,
  Mic,
  Square,
  Volume2,
  VolumeX,
  Archive,
  RotateCcw,
  Download,
  Pencil,
  MoreHorizontal,
  X,
} from "lucide-react";
import ChatAvatar from "../../components/ChatAvatar.jsx";
import { warmAvatarModule } from "../../services/avatarRuntime.js";
export default function Chat({
  me,
  conversation,
  archived,
  notify,
  onCreate,
  onRefresh,
  onArchived,
  resetToken = 0,
  selectedFigureId = null,
  onSelectFigure,
}) {
  const [reportedMessage, setReportedMessage] = useState(null);
  const [reportReason, setReportReason] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const reportDialog = useRef(null);
  const deleteDialog = useRef(null);
  const inputRef = useRef(null);
  const figureDialog = useRef(null);
  const optionsRef = useRef(null);
  const catalog = useFigureCatalog();
  const figureId = conversation ? conversation.figure_id : selectedFigureId;
  const publishedFigure = catalog.items.find((item) => item.id === figureId);
  const figure = publishedFigure || conversation?.figure || null;
  const figureHidden =
    !!figureId &&
    (figure?.published === false ||
      (catalog.ready && !catalog.error && !publishedFigure));
  const choosingFigure = !conversation && !figure;
  const hasChatOptions =
    !!conversation || (me.config.ttsEnabled && me.config.ttsEngine !== "off");
  const canShowModel =
    !figureHidden && (!!figure?.model || (!!conversation && !figureId));
  const modelId = figure?.model?.id;
  const modelUrl = figure?.model?.url;
  const figureName = figure?.name;
  const model = useMemo(
    () =>
      modelId
        ? { id: modelId, url: modelUrl, name: figureName, builtin: false }
        : null,
    [modelId, modelUrl, figureName],
  );
  useEffect(() => {
    if (catalog.ready) onRefresh();
  }, [catalog.items, catalog.ready, onRefresh]);
  useEffect(() => {
    if (catalog.items.some((item) => item.model)) warmAvatarModule();
  }, [catalog.items]);
  useEffect(() => {
    const closeOptions = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") return;
      if (
        event.type === "pointerdown" &&
        optionsRef.current?.contains(event.target)
      )
        return;
      if (optionsRef.current?.open) {
        optionsRef.current.open = false;
        if (event.type === "keydown")
          optionsRef.current.querySelector("summary").focus();
      }
    };
    document.addEventListener("pointerdown", closeOptions);
    document.addEventListener("keydown", closeOptions);
    return () => {
      document.removeEventListener("pointerdown", closeOptions);
      document.removeEventListener("keydown", closeOptions);
    };
  }, []);
  function openReport(message) {
    setReportedMessage(message);
    setReportReason("");
    reportDialog.current.showModal();
  }
  async function submitReport(event) {
    event.preventDefault();
    if (!reportedMessage || actionBusy) return;
    setActionBusy(true);
    try {
      await write(
        "messages/" + reportedMessage.id + "/reports",
        { reason: reportReason },
        me.csrf,
      );
      reportDialog.current.close();
      notify("Đã gửi báo cáo cho quản trị viên.");
    } catch (error) {
      notify(error.message);
    } finally {
      setActionBusy(false);
    }
  }
  async function deleteConversation() {
    if (!conversation || actionBusy) return;
    setActionBusy(true);
    try {
      await write(
        "conversations/" + conversation.id + "/permanent",
        {},
        me.csrf,
        "DELETE",
      );
      deleteDialog.current.close();
      onArchived();
      notify("Đã xóa vĩnh viễn hội thoại và nội dung liên quan.");
    } catch (error) {
      notify(error.message);
    } finally {
      setActionBusy(false);
    }
  }
  const {
    messages,
    input,
    setInput,
    busy,
    loading,
    playing,
    read,
    setRead,
    listening,
    title,
    switching,
    avatarReady,
    renameDraft,
    setRenameDraft,
    olderBusy,
    hasOlder,
    bottom,
    readRef,
    voice,
    play,
    send,
    editTitle,
    archive,
    mic,
    loadOlder,
    abort,
  } = useChatController({
    me,
    conversation,
    archived,
    notify,
    onCreate,
    onRefresh,
    onArchived,
    resetToken,
    figureId,
  });
  return (
    <main
      className={
        "chat-workspace simple-chat " + (canShowModel ? "character-open" : "")
      }
    >
      {canShowModel && (
        <ChatAvatar
          model={model}
          onReady={avatarReady}
          stageId="chat-character"
        />
      )}
      <section className="conversation-panel">
        <header className="conversation-heading">
          <div>
            <h2 title={title}>
              {figure?.name || (conversation ? "Long Vân" : "Gặp gỡ người xưa")}
            </h2>
            {figure && <p>Nhân vật mô phỏng bằng AI</p>}
          </div>
          {!choosingFigure && (
            <button
              className="text-button change-figure"
              disabled={busy || switching || loading}
              onClick={() => figureDialog.current.showModal()}
            >
              Đổi nhân vật
            </button>
          )}
          {!choosingFigure && hasChatOptions && (
            <details className="chat-options" ref={optionsRef}>
              <summary
                aria-label="Tùy chọn trò chuyện"
                title="Tùy chọn trò chuyện"
              >
                <MoreHorizontal size={20} />
              </summary>
              <div
                className="chat-options-panel"
                onClick={(event) => {
                  if (event.target.closest("button, a"))
                    event.currentTarget.closest("details").open = false;
                }}
              >
                {conversation && (
                  <>
                    <button
                      disabled={busy || switching || loading}
                      title="Đổi tên"
                      aria-label="Đổi tên hội thoại"
                      onClick={() => {
                        setRenameDraft(title);
                        document.getElementById("rename").showModal();
                      }}
                    >
                      <Pencil size={14} />
                      Đổi tên hội thoại
                    </button>
                    <a
                      title="Xuất JSON"
                      aria-label="Xuất hội thoại"
                      href={"/api/conversations/" + conversation.id + "/export"}
                      download
                    >
                      <Download size={15} />
                      Xuất hội thoại
                    </a>
                    <button
                      disabled={busy || switching || loading}
                      title={conversation.deleted_at ? "Khôi phục" : "Lưu trữ"}
                      aria-label={
                        conversation.deleted_at
                          ? "Khôi phục hội thoại"
                          : "Lưu trữ hội thoại"
                      }
                      onClick={archive}
                    >
                      {conversation.deleted_at ? (
                        <RotateCcw size={15} />
                      ) : (
                        <Archive size={15} />
                      )}
                      {conversation.deleted_at
                        ? "Khôi phục hội thoại"
                        : "Lưu trữ hội thoại"}
                    </button>
                  </>
                )}
                {me.config.ttsEnabled && me.config.ttsEngine !== "off" && (
                  <button
                    className={"voice-toggle " + (read ? "on" : "")}
                    onClick={() => {
                      readRef.current = !readRef.current;
                      setRead(readRef.current);
                      if (!readRef.current) voice.current?.stop();
                    }}
                    aria-pressed={read}
                  >
                    {read ? <Volume2 size={14} /> : <VolumeX size={14} />}Đọc
                    câu trả lời
                  </button>
                )}
              </div>
            </details>
          )}
          {playing && (
            <button
              className="text-button"
              onClick={() => voice.current?.stop()}
            >
              <Square size={10} /> Dừng đọc
            </button>
          )}
        </header>
        <ChatMessages
          hasOlder={hasOlder}
          switching={switching}
          olderBusy={olderBusy}
          loadOlder={loadOlder}
          loading={loading}
          messages={messages}
          me={me}
          play={play}
          bottom={bottom}
          report={openReport}
          archived={archived || !!conversation?.deleted_at}
          figure={figure}
          choosingFigure={choosingFigure && !archived}
          chooseFigure={onSelectFigure}
          catalog={catalog}
        />
        {conversation?.deleted_at ? (
          <div className="archive-notice">
            <Archive size={17} />
            <span>Hội thoại đang được lưu trữ.</span>
            <button className="btn small" onClick={archive}>
              Khôi phục
            </button>
            <button
              className="btn small danger"
              onClick={() => deleteDialog.current.showModal()}
            >
              Xóa vĩnh viễn
            </button>
          </div>
        ) : figureHidden && conversation ? (
          <div className="archive-notice">
            Nhân vật này đang tạm ẩn. Bạn có thể xem lại hội thoại hoặc chọn
            nhân vật khác.
          </div>
        ) : !choosingFigure ? (
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) abort.current?.abort();
              else send();
            }}
          >
            <textarea
              ref={inputRef}
              aria-label={"Tin nhắn cho " + (figure?.name || "Long Vân")}
              maxLength={4000}
              rows={2}
              placeholder="Gõ tin nhắn hoặc dùng micro…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  if (!busy) send();
                }
              }}
            />
            <div className="composer-actions">
              <button
                type="button"
                className={"mic " + (listening ? "listening" : "")}
                onClick={mic}
                disabled={
                  switching ||
                  !!conversation?.deleted_at ||
                  (archived && !conversation)
                }
                aria-pressed={listening}
                aria-label={listening ? "Dừng micro" : "Nhập bằng giọng nói"}
                title={listening ? "Dừng micro" : "Nhập bằng giọng nói"}
              >
                <Mic size={16} />
              </button>
              <span>
                {busy
                  ? "Đang trả lời…"
                  : listening
                    ? "Xem lại lời nói rồi bấm gửi"
                    : ""}
              </span>
              <button
                className="send"
                disabled={
                  switching ||
                  (archived && !conversation) ||
                  loading ||
                  (!busy && !input.trim())
                }
                aria-label={busy ? "Dừng trả lời" : "Gửi tin nhắn"}
              >
                {busy ? <Square size={15} /> : <ArrowUp size={19} />}
              </button>
            </div>
          </form>
        ) : null}
        <footer className="chat-foot">
          <span>Nội dung do AI mô phỏng, có thể chưa chính xác.</span>
        </footer>
      </section>
      <dialog
        ref={figureDialog}
        className="figure-dialog"
        aria-labelledby="figure-dialog-title"
      >
        <div className="figure-dialog-heading">
          <h2 id="figure-dialog-title">Bạn muốn trò chuyện với ai?</h2>
          <button
            className="icon-btn"
            aria-label="Đóng chọn nhân vật"
            onClick={() => figureDialog.current.close()}
          >
            <X size={18} />
          </button>
        </div>
        {conversation && (
          <p>Cuộc trò chuyện hiện tại được lưu trong lịch sử.</p>
        )}
        <FigurePicker
          items={catalog.items}
          loading={catalog.loading}
          error={catalog.error}
          onRetry={catalog.reload}
          onSelect={(id) => {
            voice.current?.stop();
            if (listening) mic();
            figureDialog.current.close();
            onSelectFigure(id);
            inputRef.current?.focus();
          }}
        />
      </dialog>
      <dialog ref={reportDialog} aria-labelledby="report-title">
        <form onSubmit={submitReport}>
          <h2 id="report-title">Báo thông tin sai</h2>
          <p>Quản trị viên sẽ nhận nội dung câu trả lời và lý do bạn gửi.</p>
          <label>
            Chi tiết cần kiểm tra
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              minLength={5}
              maxLength={2000}
              required
              rows={4}
            />
          </label>
          <div className="form-actions">
            <button
              type="button"
              className="btn"
              disabled={actionBusy}
              onClick={() => reportDialog.current.close()}
            >
              Hủy
            </button>
            <button className="btn primary" disabled={actionBusy}>
              Gửi báo cáo
            </button>
          </div>
        </form>
      </dialog>
      <dialog ref={deleteDialog} aria-labelledby="delete-title">
        <h2 id="delete-title">Xóa vĩnh viễn hội thoại?</h2>
        <p>
          Tin nhắn, tài liệu tham khảo đã lưu và báo cáo gắn với hội thoại này
          sẽ bị xóa. Bản sao lưu hệ thống có thể còn giữ dữ liệu đến hết thời
          hạn lưu.
        </p>
        <div className="form-actions">
          <button
            className="btn"
            disabled={actionBusy}
            onClick={() => deleteDialog.current.close()}
          >
            Hủy
          </button>
          <button
            className="btn danger"
            disabled={actionBusy}
            onClick={deleteConversation}
          >
            Xóa vĩnh viễn
          </button>
        </div>
      </dialog>
      <dialog id="rename">
        <form onSubmit={editTitle}>
          <h2>Đổi tên câu chuyện</h2>
          <label>
            Tên hội thoại
            <input
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              required
              maxLength={100}
            />
          </label>
          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => {
                document.getElementById("rename").close();
              }}
            >
              Hủy
            </button>
            <button className="btn primary">Lưu tên</button>
          </div>
        </form>
      </dialog>
    </main>
  );
}
