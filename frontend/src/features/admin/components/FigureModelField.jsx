import { useEffect, useId, useRef, useState } from "react";
import { Upload, RefreshCw } from "lucide-react";
import { api } from "../../../services/api.js";
import ModelOptimizationInfo from "./ModelOptimizationInfo.jsx";
import { waitForModel } from "../waitForModel.js";

export default function FigureModelField({
  models,
  value,
  onChange,
  csrf,
  open,
  busy,
  setBusy,
}) {
  const [items, setItems] = useState(models);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useRef(null);
  const upload = useRef(null);
  const input = useRef(null);
  const selectId = useId();
  async function reload() {
    refresh.current?.abort();
    const controller = new AbortController();
    refresh.current = controller;
    setRefreshing(true);
    try {
      const data = await api("admin/characters", { signal: controller.signal });
      if (!Array.isArray(data.items))
        throw new Error("Chưa tải được thư viện mô hình.");
      if (!controller.signal.aborted) {
        setItems(data.items.filter((item) => !item.builtin));
        setError("");
      }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause.message);
    } finally {
      if (!controller.signal.aborted) setRefreshing(false);
    }
  }
  useEffect(() => {
    if (open) {
      setStatus("");
      reload();
    }
    return () => refresh.current?.abort();
  }, [open]);
  useEffect(() => () => upload.current?.abort(), []);

  async function uploadFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setError("");
    setStatus("");
    if (
      !file.name.toLowerCase().endsWith(".glb") ||
      file.size > 500 * 1024 * 1024
    ) {
      setError("Chọn file .glb tối đa 500 MB.");
      return;
    }
    refresh.current?.abort();
    setRefreshing(false);
    const controller = new AbortController();
    upload.current = controller;
    setBusy(true);
    setStatus("Đang tải mô hình…");
    try {
      const response = await fetch(
        "/api/admin/characters?name=" +
          encodeURIComponent(file.name.replace(/\.glb$/i, "")),
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "X-CSRF-Token": csrf,
            "Content-Type": "model/gltf-binary",
          },
          body: file,
          signal: controller.signal,
        },
      );
      let model = await response.json();
      if (!response.ok)
        throw new Error(model.error || "Chưa tải được mô hình.");
      if (typeof model.id !== "string" || typeof model.name !== "string")
        throw new Error("Máy chủ trả về mô hình chưa hợp lệ.");
      try {
        model = await waitForModel(model, controller.signal, setStatus);
      } catch (cause) {
        if (controller.signal.aborted) throw cause;
        setError(
          "File đã tải lên; chưa lấy được kết quả tối ưu. Bạn có thể cập nhật thư viện để kiểm tra lại.",
        );
      }
      if (controller.signal.aborted) return;
      setItems((current) => [
        model,
        ...current.filter((item) => item.id !== model.id),
      ]);
      onChange(model.id);
      setStatus("Đã chọn mô hình vừa tải. Bấm Lưu nhân vật để áp dụng.");
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(
          cause instanceof TypeError
            ? "Mất kết nối khi tải mô hình. Hãy thử lại."
            : cause.message,
        );
        setStatus("");
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusy(false);
        upload.current = null;
      }
    }
  }
  return (
    <section className="figure-model-field" aria-label="Gắn mô hình 3D">
      <label htmlFor={selectId}>Mô hình 3D</label>
      <select
        id={selectId}
        value={value || ""}
        disabled={busy}
        onChange={(event) => {
          onChange(event.target.value || null);
          setStatus("");
        }}
      >
        <option value="">Không dùng 3D</option>
        {items.map((model) => (
          <option key={model.id} value={model.id}>
            {model.name}
          </option>
        ))}
      </select>
      <div className="figure-model-actions">
        <input
          ref={input}
          type="file"
          accept=".glb"
          aria-label="Tải file 3D"
          hidden
          disabled={busy}
          onChange={uploadFile}
        />
        <button
          type="button"
          className="btn small"
          disabled={busy}
          onClick={() => input.current.click()}
        >
          <Upload size={15} />
          Tải file .glb
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={busy || refreshing}
          onClick={reload}
          title="Cập nhật thư viện mô hình"
          aria-label="Cập nhật thư viện mô hình"
        >
          <RefreshCw size={15} className={refreshing ? "spin" : ""} />
        </button>
      </div>
      <p className="field-help">
        {items.length
          ? "Chọn mô hình đã có hoặc tải file mới, tối đa 500 MB."
          : "Chưa có mô hình trong thư viện. Bạn có thể tải file GLB tại đây."}
      </p>
      {status && (
        <p className="field-help" role="status">
          {status}
        </p>
      )}
      <ModelOptimizationInfo model={items.find((item) => item.id === value)} />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
