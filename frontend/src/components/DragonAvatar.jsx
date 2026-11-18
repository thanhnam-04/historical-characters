import { useLayoutEffect, useRef, useState } from "react";
import { Focus, Play, Info, Maximize, RotateCcw, X } from "lucide-react";
import { api } from "../services/api.js";
import { avatarCache, loadAvatarModule } from "../services/avatarRuntime.js";

export default function Avatar({
  onReady,
  model = null,
  stageId,
  onClose,
  reuse = false,
  active = true,
}) {
  const stage = useRef(null),
    host = useRef(null),
    instance = useRef(null),
    callback = useRef(onReady);
  callback.current = onReady;
  const activeRef = useRef(active);
  activeRef.current = active;
  const nameRef = useRef(model?.name);
  nameRef.current = model?.name;
  const modelId = model?.id;
  const modelUrl = model?.url;
  const [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0),
    [motion, setMotion] = useState(false);
  const [character, setCharacter] = useState(model);
  useLayoutEffect(() => {
    const controller = new AbortController();
    let gone = false;
    let cacheKey = null;
    setReady(false);
    setError("");
    setMotion(false);
    async function load() {
      try {
        const [selected, { DragonAvatar }] = await Promise.all([
          model || api("character", { signal: controller.signal }),
          loadAvatarModule(),
        ]);
        if (gone) return;
        setCharacter(selected);
        cacheKey = selected.id + ":" + selected.url;
        const options = {
          host: host.current,
          modelUrl: selected.url,
          name: nameRef.current || selected.name,
          builtin: selected.id === "default",
          onLoaded: (avatar) => {
            if (!gone) {
              setReady(true);
              setMotion(!!avatar?.motion);
            }
          },
          onError: () => {
            if (!gone)
              setError(
                "Chưa hiển thị được mô hình. Kiểm tra file hoặc thử lại.",
              );
          },
        };
        const cached = reuse && avatarCache.take(cacheKey);
        let avatar;
        try {
          avatar = cached ? cached.resume(options) : new DragonAvatar(options);
        } catch (cause) {
          cached?.destroy();
          throw cause;
        }
        instance.current = avatar;
        if (!activeRef.current) avatar.pause();
        callback.current?.(avatar);
      } catch (cause) {
        if (!gone)
          setError(cause.message || "Thiết bị chưa hỗ trợ hiển thị 3D.");
      }
    }
    load();
    return () => {
      gone = true;
      controller.abort();
      callback.current?.(null);
      if (instance.current) {
        if (reuse && cacheKey) avatarCache.keep(cacheKey, instance.current);
        else instance.current.destroy();
      }
      instance.current = null;
    };
  }, [modelId, modelUrl, revision, reuse]);
  useLayoutEffect(() => {
    if (model?.name) instance.current?.setName(model.name);
  }, [model?.name]);
  useLayoutEffect(() => {
    const avatar = instance.current;
    if (!avatar) return;
    if (!active) {
      avatar.pause();
      setMotion(false);
    } else if (avatar.ready && !avatar.canReuse()) {
      setRevision((value) => value + 1);
    } else {
      avatar.activate();
      setMotion(!!avatar.motion);
    }
  }, [active]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current.requestFullscreen();
    } catch {
      setError("Trình duyệt chưa cho phép toàn màn hình.");
    }
  }
  return (
    <section
      id={stageId}
      ref={stage}
      className={
        "dragon-stage character-stage " + (model ? "preview-stage" : "")
      }
      aria-label="Nhân vật 3D"
    >
      <div className="character-stage-heading">
        <span className="eyebrow">MÔ HÌNH 3D</span>
        <h2>{model?.name || character?.name || "Long Vân"}</h2>
        <p>Kéo để xoay, thu phóng để xem chi tiết.</p>
      </div>
      {onClose && (
        <button
          className="icon-btn character-close"
          aria-label="Đóng nhân vật 3D"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      )}
      <div className="character-floor" aria-hidden="true" />
      <div id="view" ref={host} />
      <div className="loading" id="loading" hidden={ready || !!error}>
        <span className="loader" />
        <strong id="loadingText">Đang tải nhân vật…</strong>
        <small>Bạn vẫn có thể chat trong lúc chờ.</small>
        <progress id="loadProgress" max={100} value={0} />
      </div>
      {error && (
        <div className="character-error" role="alert">
          <p>{error}</p>
          <button
            className="btn"
            onClick={() => setRevision((value) => value + 1)}
          >
            Thử lại mô hình
          </button>
        </div>
      )}
      <div className="stage-tools">
        <button
          className="icon-btn"
          disabled={!ready}
          title="Đổi góc nhìn"
          aria-label="Đổi góc nhìn"
          onClick={() => instance.current?.toggleCamera()}
        >
          <Focus size={18} />
        </button>
        <button
          className="icon-btn"
          disabled={!ready}
          title="Đặt lại góc nhìn"
          aria-label="Đặt lại góc nhìn"
          onClick={() => instance.current?.viewBody()}
        >
          <RotateCcw size={17} />
        </button>
        <button
          className="icon-btn"
          disabled={!ready}
          aria-label="Bật tắt chuyển động"
          title="Bật/tắt chuyển động"
          aria-pressed={motion}
          onClick={() => setMotion(!!instance.current?.toggleMotion())}
        >
          <Play size={17} />
        </button>
        <button
          className="icon-btn"
          title="Toàn màn hình"
          aria-label="Toàn màn hình"
          onClick={fullscreen}
        >
          <Maximize size={17} />
        </button>
      </div>
      <div className="avatar-caption">
        <i className="dot" />
        <span id="avatarState">Đang tải mô hình</span>
        <span className="divider" />
        <span id="mouthLabel">Nhân vật 3D tương tác</span>
      </div>
      <div className="stage-footer">
        <span>Kéo để xoay · Cuộn để thu phóng</span>
        <button
          onClick={() => stage.current.querySelector("dialog").showModal()}
        >
          <Info size={12} />
          Thông tin nhân vật
        </button>
      </div>
      <dialog>
        <h2>{model?.name || character?.name || "Nhân vật 3D"}</h2>
        {character?.id === "default" ? (
          <p>
            Dragon Character 3D của OSCAR CREATIVO ·{" "}
            <a
              href="https://creativecommons.org/licenses/by-nc/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-NC 4.0
            </a>
            , dành cho mục đích phi thương mại. Bản đã giảm dung lượng và bổ
            sung khẩu hình.
          </p>
        ) : (
          <p>
            Mô hình do quản trị viên tải lên. Người tải chịu trách nhiệm về
            quyền sử dụng tài sản.
          </p>
        )}
        <p>
          Khẩu hình phụ thuộc morph target có trong mô hình. Việc tải lên không
          tự tạo khẩu hình. Nội dung chat và TTS được gửi đến OpenRouter; admin
          có thể xem hội thoại và thao tác được ghi nhật ký.
        </p>
        <button
          className="btn primary"
          onClick={() => stage.current.querySelector("dialog").close()}
        >
          Đóng
        </button>
      </dialog>
    </section>
  );
}
