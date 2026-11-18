const mib = (bytes) => (bytes / 1048576).toFixed(1) + " MiB";
export const modelProcessing = (model) =>
  ["queued", "processing"].includes(model?.optimization?.status);

export default function ModelOptimizationInfo({ model }) {
  const optimization = model?.optimization;
  if (!optimization) return null;
  const { status, report } = optimization;
  return (
    <div className="field-help" aria-live="polite">
      {modelProcessing(model) ? (
        <p>
          Đang tối ưu 3D, ưu tiên chất lượng… Bạn có thể chuyển màn hình, máy
          chủ vẫn xử lý tiếp.
        </p>
      ) : status === "failed" ? (
        <p>
          Chưa tạo được bản tối ưu trong giới hạn xử lý. Bản gốc vẫn được giữ và
          sử dụng.
        </p>
      ) : status === "unchanged" ? (
        <p>
          Giữ bản gốc vì bản nén không cải thiện đồng thời dung lượng file và bộ
          nhớ ước tính.
        </p>
      ) : (
        <>
          <p>
            File: {mib(report.originalBytes)} → {mib(report.optimizedBytes)} ·
            giảm{" "}
            {Math.round(
              100 * (1 - report.optimizedBytes / report.originalBytes),
            )}
            %.
          </p>
          <p>
            Bộ nhớ GPU ước tính: {mib(report.before.gpuBytesEstimate)} →{" "}
            {mib(report.after.gpuBytesEstimate)}.
          </p>
          <p>
            Giữ nguyên số tam giác, animation, khẩu hình và độ phân giải ảnh.
            Texture dùng nén chất lượng cao có hao hụt; bộ nhớ thực tế tùy thiết
            bị.
          </p>
        </>
      )}
      {!modelProcessing(model) && (
        <a
          href={`/api/characters/${model.id}/model`}
          download={`${model.name}.glb`}
        >
          Tải bản gốc
        </a>
      )}
    </div>
  );
}
