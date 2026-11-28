import { useEffect, useRef, useState } from "react";

const DEFAULT_SIZE = { width: 36, height: 60 };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function chatSizeLimits(total, compact) {
  const chatMin = compact ? 280 : 320;
  const stageMin = compact ? 150 : 280;
  return {
    min: Math.max(25, Math.min(100, (chatMin / total) * 100)),
    max: Math.max(
      25,
      Math.min(compact ? 80 : 65, (1 - stageMin / total) * 100),
    ),
  };
}

function savedSize(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return {
      width: Number.isFinite(saved?.width)
        ? clamp(saved.width, 25, 65)
        : DEFAULT_SIZE.width,
      height: Number.isFinite(saved?.height)
        ? clamp(saved.height, 25, 80)
        : DEFAULT_SIZE.height,
    };
  } catch {
    return DEFAULT_SIZE;
  }
}

export function useChatLayout(userId, enabled) {
  const storageKey = `chat-layout:${userId}:v1`;
  const [size, setSize] = useState(() => savedSize(storageKey));
  const [compact, setCompact] = useState(
    () => window.matchMedia?.("(max-width: 850px)").matches || false,
  );
  const [total, setTotal] = useState(1000);
  const [collapsed, setCollapsed] = useState(false);
  const [resizing, setResizing] = useState(false);
  const workspace = useRef(null);
  const panel = useRef(null);
  const handle = useRef(null);
  const collapseButton = useRef(null);
  const restoreButton = useRef(null);
  const drag = useRef(null);
  const frame = useRef(null);
  const moveFocus = useRef(false);
  const axis = compact ? "height" : "width";
  const limits = chatSizeLimits(Math.max(1, total), compact);
  // Preserve minimum space for both the character and the message composer.
  const minimum = Math.min(limits.min, limits.max);
  const ratio = clamp(size[axis], minimum, limits.max);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(size));
    } catch {}
  }, [size, storageKey]);

  function paint(value, vertical) {
    const node = workspace.current;
    if (!node) return;
    node.style.setProperty(
      vertical ? "--chat-row" : "--chat-share",
      `${value}fr`,
    );
    node.style.setProperty(
      vertical ? "--stage-row" : "--stage-share",
      `${100 - value}fr`,
    );
    handle.current?.setAttribute("aria-valuenow", String(Math.round(value)));
    handle.current?.setAttribute(
      "aria-valuetext",
      `Khung chat chiếm ${Math.round(value)}% ${vertical ? "chiều cao" : "chiều rộng"}`,
    );
  }

  function finishDrag(event, cancel = false) {
    const current = drag.current;
    if (!current || (event && event.pointerId !== current.id)) return;
    window.cancelAnimationFrame(frame.current);
    frame.current = null;
    drag.current = null;
    if (!cancel) {
      paint(current.value, current.compact);
      setSize((previous) => ({ ...previous, [current.axis]: current.value }));
    } else paint(current.initial, current.compact);
    setResizing(false);
    if (current.target.hasPointerCapture?.(current.id))
      current.target.releasePointerCapture(current.id);
  }

  useEffect(() => {
    if (!enabled) {
      setCollapsed(false);
      setResizing(false);
      return;
    }
    const node = workspace.current;
    const media = window.matchMedia?.("(max-width: 850px)");
    const measure = () => {
      finishDrag(null, true);
      const vertical = media?.matches || false;
      setCompact(vertical);
      const style = window.getComputedStyle(node);
      const padding = vertical
        ? parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
        : parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      // The separator always occupies 20px; avoid measuring a moving panel.
      const available =
        (vertical ? node.clientHeight : node.clientWidth) - padding - 20;
      if (available > 0) setTotal(available);
    };
    measure();
    const observer =
      typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    window.addEventListener("resize", measure);
    media?.addEventListener("change", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      media?.removeEventListener("change", measure);
      const current = drag.current;
      drag.current = null;
      window.cancelAnimationFrame(frame.current);
      frame.current = null;
      if (current?.target.hasPointerCapture?.(current.id))
        current.target.releasePointerCapture(current.id);
    };
  }, [enabled]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (collapsed ? restoreButton : collapseButton).current?.focus();
  }, [collapsed]);

  function toggleChat() {
    finishDrag(null);
    moveFocus.current = true;
    setCollapsed((value) => !value);
  }
  function resetSize() {
    finishDrag(null, true);
    setSize({ ...DEFAULT_SIZE });
    paint(DEFAULT_SIZE[axis], compact);
  }
  function onPointerDown(event) {
    if (event.button !== 0 || event.isPrimary === false) return;
    event.preventDefault();
    handle.current?.focus({ preventScroll: true });
    const rect = panel.current.getBoundingClientRect();
    drag.current = {
      id: event.pointerId,
      target: event.currentTarget,
      compact,
      axis,
      origin: compact ? event.clientY : event.clientX,
      pixels: compact ? rect.height : rect.width,
      total,
      min: minimum,
      max: limits.max,
      value: ratio,
      initial: ratio,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setResizing(true);
  }
  function onPointerMove(event) {
    const current = drag.current;
    if (!current || event.pointerId !== current.id) return;
    const position = current.compact ? event.clientY : event.clientX;
    current.value = clamp(
      ((current.pixels + current.origin - position) / current.total) * 100,
      current.min,
      current.max,
    );
    if (frame.current !== null) return;
    frame.current = window.requestAnimationFrame(() => {
      frame.current = null;
      if (drag.current === current) paint(current.value, current.compact);
    });
  }
  function onKeyDown(event) {
    const increase = compact ? "ArrowUp" : "ArrowLeft";
    const decrease = compact ? "ArrowDown" : "ArrowRight";
    if (event.key === "Enter") {
      event.preventDefault();
      toggleChat();
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      resetSize();
      return;
    }
    if (![increase, decrease, "End"].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "End"
        ? limits.max
        : clamp(
            ratio +
              (event.key === increase ? 1 : -1) * (event.shiftKey ? 5 : 2),
            minimum,
            limits.max,
          );
    setSize((previous) => ({ ...previous, [axis]: next }));
  }

  return {
    workspace,
    panel,
    collapseButton,
    restoreButton,
    collapsed,
    resizing,
    toggleChat,
    resetSize,
    style: {
      "--chat-share": `${compact ? size.width : ratio}fr`,
      "--stage-share": `${100 - (compact ? size.width : ratio)}fr`,
      "--chat-row": `${compact ? ratio : size.height}fr`,
      "--stage-row": `${100 - (compact ? ratio : size.height)}fr`,
    },
    separator: {
      ref: handle,
      role: "separator",
      tabIndex: 0,
      "aria-label": "Điều chỉnh kích thước khung chat",
      "aria-orientation": compact ? "horizontal" : "vertical",
      "aria-valuemin": Math.round(minimum),
      "aria-valuemax": Math.round(limits.max),
      "aria-valuenow": Math.round(ratio),
      "aria-valuetext": `Khung chat chiếm ${Math.round(ratio)}% ${compact ? "chiều cao" : "chiều rộng"}`,
      title:
        "Kéo để đổi kích thước · Nháy đúp để đặt lại · Dùng phím mũi tên khi chọn thanh kéo",
      onPointerDown,
      onPointerMove,
      onPointerUp: (event) => finishDrag(event),
      onPointerCancel: (event) => finishDrag(event, true),
      onLostPointerCapture: (event) => finishDrag(event),
      onDoubleClick: resetSize,
      onKeyDown,
    },
  };
}
