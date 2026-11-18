import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../services/api.js";

export function useFigureCatalog() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const request = useRef(null);
  const reload = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      const data = await api("figures", { signal: controller.signal });
      if (
        !Array.isArray(data?.items) ||
        !data.items.every(
          (item) =>
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            typeof item.published === "boolean",
        )
      )
        throw new Error("Chưa tải được danh sách nhân vật. Hãy thử lại.");
      if (controller.signal.aborted) return;
      setItems(data.items);
      setError("");
      setReady(true);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    reload();
    const refreshVisible = () => {
      if (!document.hidden) reload();
    };
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    window.addEventListener("historical:figures-changed", refreshVisible);
    const timer = setInterval(refreshVisible, 30000);
    return () => {
      request.current?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
      window.removeEventListener("historical:figures-changed", refreshVisible);
    };
  }, [reload]);
  return { items, loading, error, ready, reload };
}
