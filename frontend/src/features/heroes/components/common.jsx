import {
  ArrowLeft,
  BookOpen,
  Castle,
  Clock,
  Crown,
  Drum,
  Feather,
  Flag,
  KeyRound,
  Landmark,
  Link2,
  MapPin,
  Mountain,
  Search,
  Shield,
  Ship,
  Sprout,
  Stamp,
  Star,
  Swords,
  Trees,
  Waves,
  Wheat,
  Zap,
} from "lucide-react";
import { evidenceLabels } from "../data/heroes.js";
import { Link } from "../router.jsx";

const icons = {
  BookOpen,
  Castle,
  Clock,
  Crown,
  Drum,
  Feather,
  Flag,
  KeyRound,
  Landmark,
  Link2,
  MapPin,
  Mountain,
  Search,
  Shield,
  Ship,
  Sprout,
  Stamp,
  Swords,
  Trees,
  Waves,
  Wheat,
  Zap,
};

export function Icon({ name, size = 22, ...props }) {
  const Component = icons[name] || Star;
  return <Component size={size} aria-hidden="true" {...props} />;
}

const initials = (name) =>
  name
    .split(/\s+/)
    .filter((word) => word.length > 1)
    .slice(-2)
    .map((word) => word[0])
    .join("")
    .toLocaleUpperCase("vi");

// Chưa có chân dung được cấp phép, nên mỗi anh hùng dùng một huy hiệu minh họa
// theo màu và biểu tượng riêng thay vì ảnh không rõ nguồn.
export function HeroEmblem({ hero, size = "md" }) {
  return (
    <span
      className={`dh-emblem dh-emblem-${size}`}
      style={{ "--hero": hero.color }}
      aria-hidden="true"
    >
      <svg className="dh-emblem-rays" viewBox="0 0 100 100">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M50 50 L47 4 L53 4 Z"
            transform={`rotate(${i * 30} 50 50)`}
          />
        ))}
      </svg>
      <span className="dh-emblem-core">
        <Icon
          name={hero.icon}
          size={size === "lg" ? 44 : size === "sm" ? 20 : 30}
        />
        {size !== "sm" && <b>{initials(hero.altName || hero.name)}</b>}
      </span>
    </span>
  );
}

export function EvidenceTag({ status }) {
  const meta = evidenceLabels[status];
  if (!meta) return null;
  return (
    <span className={`dh-evidence dh-evidence-${meta.tone}`}>{meta.label}</span>
  );
}

export function Stars({ count, max = 3, size = 18 }) {
  return (
    <span className="dh-stars" aria-label={`${count}/${max} sao`}>
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          size={size}
          className={i < count ? "is-on" : ""}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function PageHead({ back, kicker, title, children, accent }) {
  return (
    <header
      className="dh-page-head"
      style={accent ? { "--accent": accent } : undefined}
    >
      <div className="dh-container">
        {back && (
          <Link className="dh-back" to={back.to}>
            <ArrowLeft size={18} aria-hidden="true" /> {back.label}
          </Link>
        )}
        {kicker && <p className="dh-kicker">{kicker}</p>}
        <h1>{title}</h1>
        {children}
      </div>
    </header>
  );
}

export function Meter({ label, value, max }) {
  const width = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="dh-meter">
      <span>{label}</span>
      <span className="dh-meter-track" aria-hidden="true">
        <span style={{ width: `${width}%` }} />
      </span>
      <b>
        {value}/{max}
      </b>
    </div>
  );
}

export function DramatizedNote({
  children = "Lời dẫn tái hiện cho mục đích giáo dục, không phải lời nói nguyên văn của nhân vật.",
}) {
  return <p className="dh-dramatized">{children}</p>;
}

export function HeroSpeech({ hero, children }) {
  return (
    <div className="dh-speech" style={{ "--hero": hero.color }}>
      <HeroEmblem hero={hero} size="sm" />
      <div>
        <p className="dh-speech-name">{hero.name}</p>
        <p className="dh-speech-text">“{children}”</p>
      </div>
    </div>
  );
}
