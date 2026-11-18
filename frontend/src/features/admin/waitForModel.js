import { api } from "../../services/api.js";
import { modelProcessing } from "./components/ModelOptimizationInfo.jsx";

export async function waitForModel(model, signal, onStatus) {
  while (modelProcessing(model)) {
    onStatus?.("Đang tối ưu mô hình, giữ nguyên chi tiết…");
    await new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener("abort", abort);
        resolve();
      }, 1200);
      if (signal.aborted) abort();
      else signal.addEventListener("abort", abort, { once: true });
    });
    model = await api("admin/characters/" + model.id, { signal });
  }
  return model;
}
