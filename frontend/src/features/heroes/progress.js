import { useSyncExternalStore } from "react";

// Tiến độ học được lưu trên trình duyệt này. Khi có Classroom Engine phía máy chủ,
// chỉ cần thay phần đọc/ghi ở đây.
const KEY = "digital-hero:progress:v1";
const empty = { quests: {}, challenges: {}, missions: {}, reels: {} };
const listeners = new Set();
let cache = null;

function read() {
  if (cache) return cache;
  try {
    cache = { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    cache = { ...empty };
  }
  return cache;
}

function write(next) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((listener) => listener());
}

export function updateProgress(section, id, value) {
  const current = read();
  const previous = current[section][id];
  const entry = typeof value === "function" ? value(previous) : value;
  write({ ...current, [section]: { ...current[section], [id]: entry } });
}

export function resetProgress(section, id) {
  const current = read();
  const nextSection = { ...current[section] };
  delete nextSection[id];
  write({ ...current, [section]: nextSection });
}

export function clearAllProgress() {
  write({ ...empty });
}

function subscribe(listener) {
  listeners.add(listener);
  const onStorage = (event) => {
    if (event.key !== KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress() {
  return useSyncExternalStore(subscribe, read, read);
}
