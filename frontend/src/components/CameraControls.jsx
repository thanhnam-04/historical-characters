import { useEffect, useRef, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  Move,
  Focus,
  RotateCcw,
  MoreHorizontal,
  UserRound,
  ArrowLeft,
  ArrowRight,
  Play,
  Maximize,
  Info,
} from "lucide-react";

export default function CameraControls({
  viewer,
  ready,
  motion,
  onMotion,
  onFullscreen,
  onInfo,
  helpId,
}) {
  const [camera, setCamera] = useState({
    zoom: 100,
    mode: "rotate",
    preset: "body",
  });
  const [open, setOpen] = useState(false);
  const tools = useRef(null),
    menu = useRef(null),
    more = useRef(null);
  useEffect(() => {
    if (!ready || !viewer) return;
    viewer.setCameraListener?.((next) =>
      setCamera((previous) =>
        previous.zoom === next.zoom &&
        previous.mode === next.mode &&
        previous.preset === next.preset
          ? previous
          : next,
      ),
    );
    return () => viewer.setCameraListener?.(null);
  }, [viewer, ready]);
  useEffect(() => {
    if (!open) return;
    const close = (event) => {
      if (event.type === "keydown") {
        if (event.key !== "Escape") return;
        more.current?.focus();
      } else if (
        tools.current?.contains(event.target) ||
        menu.current?.contains(event.target)
      )
        return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const choose = (action) => {
    setOpen(false);
    more.current?.focus();
    action();
  };
  return (
    <>
      <div
        className="stage-tools camera-toolbar"
        ref={tools}
        role="group"
        aria-label="Điều khiển góc nhìn nhân vật"
      >
        <button
          type="button"
          className="icon-btn"
          disabled={!ready || camera.zoom <= 40}
          aria-label="Thu nhỏ nhân vật"
          title="Thu nhỏ (−)"
          onClick={() => viewer?.zoomBy?.(1 / 1.2)}
        >
          <ZoomOut size={18} />
        </button>
        <input
          className="camera-zoom-slider"
          type="range"
          min="40"
          max="600"
          step="1"
          value={camera.zoom}
          disabled={!ready}
          aria-label="Mức phóng to nhân vật"
          aria-valuetext={`${camera.zoom}%`}
          onChange={(event) => viewer?.zoomTo?.(Number(event.target.value))}
        />
        <button
          type="button"
          className="icon-btn"
          disabled={!ready || camera.zoom >= 600}
          aria-label="Phóng to nhân vật"
          title="Phóng to (+)"
          onClick={() => viewer?.zoomBy?.(1.2)}
        >
          <ZoomIn size={18} />
        </button>
        <span className="camera-zoom-value" aria-hidden="true">
          {camera.zoom}%
        </span>
        <span className="camera-tool-divider" aria-hidden="true" />
        <button
          type="button"
          className="icon-btn"
          disabled={!ready}
          aria-label="Chế độ kéo di chuyển"
          title={
            camera.mode === "pan"
              ? "Đang kéo di chuyển · Bấm để xoay"
              : "Chuyển sang kéo di chuyển"
          }
          aria-pressed={camera.mode === "pan"}
          onClick={() =>
            viewer?.setCameraMode?.(camera.mode === "pan" ? "rotate" : "pan")
          }
        >
          <Move size={18} />
        </button>
        <button
          type="button"
          className="icon-btn camera-frame-toggle"
          disabled={!ready}
          aria-label="Đổi góc nhìn"
          title={camera.preset === "head" ? "Xem toàn thân" : "Xem cận mặt"}
          onClick={() => viewer?.toggleCamera?.()}
        >
          <Focus size={18} />
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={!ready}
          aria-label="Đặt lại góc nhìn"
          title="Về góc nhìn mặc định (0)"
          onClick={() => {
            viewer?.setCameraMode?.("rotate");
            viewer?.viewBody?.();
          }}
        >
          <RotateCcw size={18} />
        </button>
        <button
          type="button"
          className="icon-btn"
          ref={more}
          aria-label="Tùy chọn góc nhìn"
          title="Góc nhìn và hướng dẫn"
          aria-expanded={open}
          aria-controls={`${helpId}-options`}
          onClick={() => setOpen((value) => !value)}
        >
          <MoreHorizontal size={20} />
        </button>
      </div>
      <div
        className="camera-menu"
        ref={menu}
        id={`${helpId}-options`}
        hidden={!open}
        role="group"
        aria-label="Góc nhìn và hướng dẫn"
      >
        <span className="camera-menu-label">Góc nhìn nhanh</span>
        <div className="camera-preset-grid">
          <button
            type="button"
            disabled={!ready}
            onClick={() => choose(() => viewer?.viewBody?.())}
          >
            <UserRound size={17} /> Toàn thân
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => choose(() => viewer?.viewHead?.())}
          >
            <Focus size={17} /> Cận mặt
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => choose(() => viewer?.rotateView?.(-Math.PI / 4))}
          >
            <ArrowLeft size={17} /> Xoay trái 45°
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => choose(() => viewer?.rotateView?.(Math.PI / 4))}
          >
            <ArrowRight size={17} /> Xoay phải 45°
          </button>
        </div>
        <button
          type="button"
          disabled={!ready}
          aria-pressed={motion}
          onClick={() => choose(onMotion)}
        >
          <Play size={17} />{" "}
          {motion ? "Tắt chuyển động nhân vật" : "Bật chuyển động nhân vật"}
        </button>
        <button type="button" onClick={() => choose(onFullscreen)}>
          <Maximize size={17} /> Toàn màn hình
        </button>
        <button type="button" onClick={() => choose(onInfo)}>
          <Info size={17} /> Thông tin nhân vật
        </button>
        <p id={helpId}>
          Kéo để xoay. Cuộn chuột hoặc chụm hai ngón để zoom. Chuột phải hoặc
          kéo hai ngón để di chuyển.
          <br />
          Phím + / − để zoom, mũi tên để di chuyển, 0 để đặt lại. Nháy đúp lên
          nhân vật để về toàn thân.
        </p>
      </div>
    </>
  );
}
