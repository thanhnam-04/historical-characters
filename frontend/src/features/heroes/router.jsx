import { useSyncExternalStore } from "react";

// Bộ định tuyến nhỏ cho khu vực công khai. Máy chủ trả index.html cho mọi đường
// dẫn không thuộc /api, nên chỉ cần History API, không cần thư viện router.
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
};
const snapshot = () => window.location.pathname + window.location.search;

function trimSlashes(path) {
  let end = path.length;
  while (end > 1 && path[end - 1] === "/") end -= 1;
  return path.slice(0, end) || "/";
}

export function navigate(to, { replace = false, scroll = !replace } = {}) {
  if (to === snapshot()) return;
  history[replace ? "replaceState" : "pushState"](null, "", to);
  listeners.forEach((listener) => listener());
  if (scroll) window.scrollTo({ top: 0 });
}

export function useLocation() {
  const full = useSyncExternalStore(subscribe, snapshot, snapshot);
  const url = new URL(full, window.location.origin);
  return { path: trimSlashes(url.pathname), query: url.searchParams };
}

// Các trang thuộc khu vực anh hùng; trang khác (/app, /login, /admin) tải lại trang.
export const HERO_ROUTES = [
  "/",
  "/anh-hung",
  "/hanh-trinh",
  "/thu-thach",
  "/quan-su",
  "/du-an",
  "/ho-so",
];

export function isHeroPath(path) {
  const clean = trimSlashes(path);
  return HERO_ROUTES.some(
    (route) =>
      clean === route || (route !== "/" && clean.startsWith(route + "/")),
  );
}

export function Link({ to, onClick, children, ...props }) {
  return (
    <a
      href={to}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          !isHeroPath(new URL(to, window.location.origin).pathname)
        )
          return;
        event.preventDefault();
        navigate(to);
      }}
      {...props}
    >
      {children}
    </a>
  );
}
