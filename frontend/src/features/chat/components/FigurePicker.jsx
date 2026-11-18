import FigurePortrait from "../../../components/FigurePortrait.jsx";
import { warmAvatarModule } from "../../../services/avatarRuntime.js";

export default function FigurePicker({
  onSelect,
  items,
  loading,
  error,
  onRetry,
}) {
  if (error)
    return (
      <div className="connection-note" role="alert">
        {error}
        <button className="text-button" onClick={onRetry}>
          Thử lại danh sách nhân vật
        </button>
      </div>
    );
  if (loading && items.length === 0)
    return (
      <p className="muted" role="status">
        Đang tải nhân vật…
      </p>
    );
  if (items.length === 0)
    return (
      <p className="muted">Chưa có nhân vật được mở. Vui lòng quay lại sau.</p>
    );
  return (
    <div className="figure-picker" aria-label="Chọn nhân vật lịch sử">
      {items.map((figure) => (
        <button
          key={figure.id}
          onClick={() => onSelect(figure.id)}
          onFocus={() => {
            if (figure.model) warmAvatarModule();
          }}
          onPointerEnter={() => {
            if (figure.model) warmAvatarModule();
          }}
        >
          <FigurePortrait figure={figure} />
          <span>
            <strong>{figure.name}</strong>
            <small>{figure.period}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
