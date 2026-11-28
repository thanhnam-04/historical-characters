import FigurePortrait from "../../../components/FigurePortrait.jsx";
import { ArrowRight } from "lucide-react";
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
      {items.map((figure, index) => (
        <button
          key={figure.id}
          className={"figure-card tone-" + (index % 3)}
          onClick={() => onSelect(figure.id)}
          onFocus={() => {
            if (figure.model) warmAvatarModule();
          }}
          onPointerEnter={() => {
            if (figure.model) warmAvatarModule();
          }}
        >
          <FigurePortrait figure={figure} />
          <span className="figure-card-copy">
            <strong>{figure.name}</strong>
            <small>{figure.period}</small>
          </span>
          {figure.description && (
            <p className="figure-card-description">{figure.description}</p>
          )}
          <span className="figure-card-link">
            Cùng trò chuyện <ArrowRight size={17} aria-hidden="true" />
          </span>
        </button>
      ))}
    </div>
  );
}
