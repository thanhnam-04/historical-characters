// Bound previous models by count and estimated memory; the current viewer owns itself.
export class AvatarCache {
  constructor({
    maxEntries = 2,
    maxBytes = 256 * 1024 * 1024,
    ttl = Infinity,
  } = {}) {
    this.maxEntries = maxEntries;
    this.maxBytes = maxBytes;
    this.ttl = ttl;
    this.entries = new Map();
  }
  remove(key) {
    const entry = this.entries.get(key);
    if (!entry) return;
    const { avatar, timer } = entry;
    this.entries.delete(key);
    clearTimeout(timer);
    avatar.destroy();
  }
  clear() {
    for (const key of this.entries.keys()) this.remove(key);
  }
  take(key) {
    const entry = this.entries.get(key);
    if (!entry) return null;
    this.entries.delete(key);
    clearTimeout(entry.timer);
    if (Date.now() >= entry.expires || !entry.avatar.canReuse()) {
      entry.avatar.destroy();
      return null;
    }
    return entry.avatar;
  }
  keep(key, avatar) {
    if (!avatar.canReuse()) {
      avatar.destroy();
      return;
    }
    avatar.suspend();
    const bytes = avatar.estimateBytes();
    if (
      !Number.isFinite(bytes) ||
      bytes > this.maxBytes ||
      this.maxEntries < 1
    ) {
      avatar.destroy();
      return;
    }
    this.remove(key);
    const usedBytes = () =>
      [...this.entries.values()].reduce((sum, entry) => sum + entry.bytes, 0);
    while (
      this.entries.size >= this.maxEntries ||
      usedBytes() + bytes > this.maxBytes
    )
      this.remove(this.entries.keys().next().value);
    const entry = { key, avatar, bytes, expires: Date.now() + this.ttl };
    if (Number.isFinite(this.ttl))
      entry.timer = setTimeout(() => {
        if (this.entries.get(key) === entry) this.remove(key);
      }, this.ttl);
    this.entries.set(key, entry);
  }
}

export const avatarCache = new AvatarCache();
let modulePromise;
export function loadAvatarModule() {
  if (!modulePromise) {
    const url = new URL(
      "/dragon/avatar.js?v=flexible-camera-v7",
      window.location.href,
    ).href;
    modulePromise = import(/* @vite-ignore */ url).catch((error) => {
      modulePromise = null;
      throw error;
    });
  }
  return modulePromise;
}
export function warmAvatarModule() {
  loadAvatarModule().catch(() => {});
}
