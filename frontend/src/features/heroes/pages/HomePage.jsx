import {
  ArrowRight,
  Film,
  Flag,
  FlaskConical,
  Gift,
  LockOpen,
  Map,
  Mic,
  ScrollText,
  Sparkles,
} from "lucide-react";
import { Link } from "../router.jsx";
import { heroes, evidenceLabels } from "../data/heroes.js";
import { reels } from "../data/reels.js";
import { quests } from "../data/quests.js";
import { challenges } from "../data/challenges.js";
import { missions } from "../data/missions.js";
import { EvidenceTag, HeroEmblem } from "../components/common.jsx";

export const features = [
  {
    n: 1,
    title: "Gặp gỡ Anh hùng",
    text: "Trò chuyện với nhân vật lịch sử",
    icon: Mic,
    tone: "blue",
    href: "/app",
    external: true,
    does: "Nói chuyện",
    ai: "Nhân vật đối thoại, hướng dẫn",
  },
  {
    n: 2,
    title: "Hành trình Anh hùng",
    text: "Xem phim ngắn theo chương hồi",
    icon: Film,
    tone: "red",
    href: "/hanh-trinh",
    does: "Xem và khám phá",
    ai: "Hỗ trợ sản xuất phim",
  },
  {
    n: 3,
    title: "Thử thách Anh hùng",
    text: "Giải mã · Trắc nghiệm · Mở hộp bí mật",
    icon: Gift,
    tone: "green",
    href: "/thu-thach",
    does: "Chơi, giải đố",
    ai: "Nhân vật giao nhiệm vụ, giải thích",
  },
  {
    n: 4,
    title: "Em làm Quân sư",
    text: "Ra quyết định · Phản biện",
    icon: ScrollText,
    tone: "purple",
    href: "/quan-su",
    does: "Nhập vai, quyết định",
    ai: "Mô phỏng tình huống, phản biện",
  },
  {
    n: 5,
    title: "Phòng thí nghiệm Sử Việt",
    text: "Dự án khám phá lịch sử",
    icon: FlaskConical,
    tone: "gold",
    href: "/du-an",
    does: "Nghiên cứu, xây dựng sản phẩm",
    ai: "Hướng dẫn, kiểm tra chứng cứ",
  },
];

const lesson = [
  {
    minutes: 8,
    tone: "red",
    title: "Hero Reel",
    text: "Xem câu chuyện lịch sử",
  },
  {
    minutes: 8,
    tone: "blue",
    title: "Gặp Quang Trung",
    text: "Cả lớp đặt câu hỏi",
  },
  {
    minutes: 12,
    tone: "green",
    title: "Hero Quest",
    text: "Mở hộp bí mật theo đội",
  },
  {
    minutes: 12,
    tone: "purple",
    title: "Em làm Quân sư",
    text: "Ra quyết định, phản biện",
  },
  { minutes: 5, tone: "ink", title: "Tổng kết", text: "Giáo viên đánh giá" },
];

const evidenceText = {
  established: "Sự kiện có căn cứ vững, được kể trực tiếp.",
  attested: "Được ghi lại trong một bộ sử hoặc tác phẩm cụ thể.",
  disputed: "Có nhiều cách giải thích hoặc năm tháng khác nhau.",
  legend: "Truyền thuyết, giai thoại do dân gian lưu truyền.",
  dramatized: "Lời thoại hoặc tình huống được phục dựng để học tập.",
};

function ModeCard({ feature }) {
  const Component = feature.icon;
  const body = (
    <>
      <span className="dh-mode-top">
        <span className="dh-mode-icon">
          <Component size={28} aria-hidden="true" />
        </span>
        <span className="dh-mode-n" aria-hidden="true">
          {feature.n}
        </span>
      </span>
      <strong>{feature.title}</strong>
      <span className="dh-mode-text">{feature.text}</span>
      <dl className="dh-mode-meta">
        <div>
          <dt>Em làm</dt>
          <dd>{feature.does}</dd>
        </div>
        <div>
          <dt>AI giúp</dt>
          <dd>{feature.ai}</dd>
        </div>
      </dl>
      <span className="dh-mode-go">
        {feature.external ? "Mở trang trò chuyện" : "Vào khám phá"}
        <ArrowRight size={18} aria-hidden="true" />
      </span>
    </>
  );
  const className = `dh-mode dh-tone-${feature.tone}`;
  return feature.external ? (
    <a className={className} href={feature.href}>
      {body}
    </a>
  ) : (
    <Link className={className} to={feature.href}>
      {body}
    </Link>
  );
}

// Hoa văn mặt trống đồng: ngôi sao nhiều cánh ở tâm và các vành trang trí.
function DrumArt() {
  const rings = [210, 178, 140, 104];
  return (
    <svg className="dh-drum" viewBox="0 0 440 440" aria-hidden="true">
      <circle cx="220" cy="220" r="214" className="dh-drum-face" />
      {rings.map((r) => (
        <circle key={r} cx="220" cy="220" r={r} className="dh-drum-ring" />
      ))}
      <g className="dh-drum-dots">
        {Array.from({ length: 36 }, (_, i) => (
          <circle
            key={i}
            cx="220"
            cy="26"
            r="4"
            transform={`rotate(${i * 10} 220 220)`}
          />
        ))}
      </g>
      <g className="dh-drum-zigzag">
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            d="M214 52 L220 70 L226 52"
            transform={`rotate(${i * 15} 220 220)`}
          />
        ))}
      </g>
      <g className="dh-drum-star">
        {Array.from({ length: 14 }, (_, i) => (
          <path
            key={i}
            d="M220 120 L230 204 L210 204 Z"
            transform={`rotate(${i * (360 / 14)} 220 220)`}
          />
        ))}
        <circle cx="220" cy="220" r="26" />
      </g>
    </svg>
  );
}

export default function HomePage() {
  const featured = [
    "hung-vuong",
    "hai-ba-trung",
    "ngo-quyen",
    "ly-thai-to",
    "tran-hung-dao",
    "quang-trung",
  ].map((id) => heroes.find((hero) => hero.id === id));
  const totalMinutes = lesson.reduce((sum, item) => sum + item.minutes, 0);
  const library = [
    { icon: Film, value: reels.length, label: "phim hành trình", tone: "red" },
    {
      icon: Map,
      value: quests.length,
      label: "bản đồ thử thách",
      tone: "green",
    },
    {
      icon: ScrollText,
      value: challenges.length,
      label: "tình huống quân sư",
      tone: "purple",
    },
    {
      icon: FlaskConical,
      value: missions.length,
      label: "dự án nghiên cứu",
      tone: "gold",
    },
  ];

  return (
    <>
      <section className="dh-hero">
        <div className="dh-container dh-hero-inner">
          <div className="dh-hero-copy">
            <p className="dh-hero-badge">
              <Sparkles size={16} aria-hidden="true" /> Dành cho học sinh lớp
              6–9
            </p>
            <p className="dh-hero-brand">AI Digital Hero</p>
            <h1 className="dh-hero-title">
              Học Sử Việt cùng <mark>19 anh hùng</mark>
            </h1>
            <p className="dh-hero-lead">
              Xem phim chương hồi, mở hộp bí mật, nhập vai quân sư và làm dự án
              nghiên cứu. Mỗi anh hùng là một hành trình em tự khám phá.
            </p>
            <div className="dh-row">
              <Link className="dh-btn dh-btn-gold dh-btn-lg" to="/anh-hung">
                Bắt đầu hành trình <ArrowRight size={20} aria-hidden="true" />
              </Link>
              <Link className="dh-btn dh-btn-light dh-btn-lg" to="/thu-thach">
                <Gift size={20} aria-hidden="true" /> Mở hộp bí mật
              </Link>
            </div>
            <ul className="dh-hero-stats">
              <li>
                <b>19</b> anh hùng
              </li>
              <li>
                <b>5</b> cách học
              </li>
              <li>
                <b>45′</b> mỗi tiết
              </li>
            </ul>
          </div>
          <div className="dh-hero-art" aria-hidden="true">
            <DrumArt />
            <ul className="dh-hero-ring">
              {featured.map((hero, index) => (
                <li key={hero.id} style={{ "--i": index }}>
                  <HeroEmblem hero={hero} />
                  <span>{hero.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="dh-section">
        <div className="dh-container">
          <div className="dh-section-head">
            <p className="dh-kicker">5 cách học</p>
            <h2>Mỗi anh hùng, năm cách khám phá</h2>
            <p>
              Mỗi cách học rèn một kỹ năng: từ trò chuyện, xem phim, giải đố đến
              ra quyết định và nghiên cứu như một nhà sử học nhí.
            </p>
          </div>
          <ul className="dh-modes">
            {features.map((feature) => (
              <li key={feature.n}>
                <ModeCard feature={feature} />
              </li>
            ))}
          </ul>

          <div className="dh-journey-wrap">
            <h3 className="dh-journey-title">Cơ chế trải nghiệm liên tục</h3>
            <ol className="dh-journey">
              <li className="dh-journey-start">
                <span className="dh-journey-dot">
                  <Flag size={18} aria-hidden="true" />
                </span>
                <span>Chọn 1 trong 19 anh hùng</span>
              </li>
              {features.map((feature) => (
                <li key={feature.n} className={`dh-tone-${feature.tone}`}>
                  <span className="dh-journey-dot">{feature.n}</span>
                  <span>{feature.does}</span>
                </li>
              ))}
              <li className="dh-journey-end">
                <span className="dh-journey-dot">
                  <LockOpen size={18} aria-hidden="true" />
                </span>
                <span>Lưu tiến độ, mở khóa anh hùng tiếp theo</span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="dh-section dh-section-alt">
        <div className="dh-container">
          <div className="dh-section-head dh-section-head-row">
            <div>
              <p className="dh-kicker">19 anh hùng dân tộc</p>
              <h2>Từ Hùng Vương đến Quang Trung</h2>
            </div>
            <Link className="dh-btn dh-btn-ghost" to="/anh-hung">
              Xem cả 19 anh hùng <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <ul className="dh-hero-grid dh-hero-grid-6">
            {featured.map((hero) => (
              <li key={hero.id}>
                <Link
                  className="dh-hero-card"
                  to={`/anh-hung/${hero.id}`}
                  style={{ "--hero": hero.color }}
                >
                  <HeroEmblem hero={hero} />
                  <strong>{hero.name}</strong>
                  <small>{hero.years}</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="dh-section">
        <div className="dh-container dh-two-col">
          <div className="dh-panel">
            <p className="dh-kicker">Ví dụ một tiết học {totalMinutes} phút</p>
            <h2>Quang Trung – Đại phá quân Thanh</h2>
            <div className="dh-lesson-bar" aria-hidden="true">
              {lesson.map((item) => (
                <span
                  key={item.title}
                  className={`dh-tone-${item.tone}`}
                  style={{ flexGrow: item.minutes }}
                >
                  {item.minutes}′
                </span>
              ))}
            </div>
            <ol className="dh-lesson">
              {lesson.map((item) => (
                <li key={item.title} className={`dh-tone-${item.tone}`}>
                  <b>{item.minutes} phút</b>
                  <span>
                    <strong>{item.title}</strong> – {item.text}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="dh-library">
            <p className="dh-kicker">Kho nội dung thử nghiệm</p>
            <h2>Đã sẵn sàng cho lớp học</h2>
            <ul>
              {library.map((item) => {
                const Component = item.icon;
                return (
                  <li key={item.label} className={`dh-tone-${item.tone}`}>
                    <span className="dh-library-icon">
                      <Component size={24} aria-hidden="true" />
                    </span>
                    <b>{item.value}</b>
                    <span>{item.label}</span>
                  </li>
                );
              })}
            </ul>
            <p className="dh-muted">
              Nội dung cho các anh hùng khác đang được biên soạn và sẽ mở dần
              theo từng chương.
            </p>
          </div>
        </div>
      </section>

      <section className="dh-section dh-section-alt">
        <div className="dh-container">
          <div className="dh-section-head">
            <p className="dh-kicker">Lịch sử có căn cứ</p>
            <h2>Phân biệt sự kiện, sử liệu và truyền thuyết</h2>
            <p>
              Mỗi sự kiện trong hồ sơ anh hùng đều có nhãn cho biết mức độ xác
              thực. Em sẽ biết điều nào có căn cứ vững, điều nào còn tranh luận
              và điều nào chỉ là truyền thuyết.
            </p>
          </div>
          <ul className="dh-legend">
            {Object.keys(evidenceLabels).map((status) => (
              <li key={status}>
                <EvidenceTag status={status} />
                <span>{evidenceText[status]}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
