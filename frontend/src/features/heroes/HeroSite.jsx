import { useEffect, useState } from "react";
import { Award, LogIn, Menu, X } from "lucide-react";
import { Link, useLocation } from "./router.jsx";
import { useProgress } from "./progress.js";
import HomePage from "./pages/HomePage.jsx";
import HeroListPage from "./pages/HeroListPage.jsx";
import HeroDetailPage from "./pages/HeroDetailPage.jsx";
import { ReelLibraryPage, ReelPlayerPage } from "./pages/ReelPages.jsx";
import { QuestListPage, QuestPlayPage } from "./pages/QuestPages.jsx";
import {
  ChallengeListPage,
  ChallengePlayPage,
} from "./pages/ChallengePages.jsx";
import { MissionListPage, MissionLabPage } from "./pages/MissionPages.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import "../../styles/heroes.css";

const nav = [
  { to: "/", label: "Trang chủ" },
  { to: "/anh-hung", label: "Nhân vật" },
  { to: "/hanh-trinh", label: "Hành trình" },
  { to: "/thu-thach", label: "Thử thách" },
  { to: "/quan-su", label: "Quân sư" },
  { to: "/du-an", label: "Dự án" },
];

const titles = {
  "/": "AI Digital Hero · Sử Việt sống trong từng câu chuyện",
  "/anh-hung": "19 Anh hùng · AI Digital Hero",
  "/hanh-trinh": "Hành trình Anh hùng · AI Digital Hero",
  "/thu-thach": "Thử thách Anh hùng · AI Digital Hero",
  "/quan-su": "Em làm Quân sư · AI Digital Hero",
  "/du-an": "Phòng thí nghiệm Sử Việt · AI Digital Hero",
  "/ho-so": "Hồ sơ của em · AI Digital Hero",
};

function route(path) {
  const [, section, id] = path.split("/");
  const base = "/" + (section || "");
  switch (base) {
    case "/":
      return <HomePage />;
    case "/anh-hung":
      return id ? <HeroDetailPage id={id} /> : <HeroListPage />;
    case "/hanh-trinh":
      return id ? <ReelPlayerPage id={id} /> : <ReelLibraryPage />;
    case "/thu-thach":
      return id ? <QuestPlayPage id={id} /> : <QuestListPage />;
    case "/quan-su":
      return id ? <ChallengePlayPage id={id} /> : <ChallengeListPage />;
    case "/du-an":
      return id ? <MissionLabPage id={id} /> : <MissionListPage />;
    case "/ho-so":
      return <ProfilePage />;
    default:
      return <NotFoundPage />;
  }
}

export default function HeroSite() {
  const { path } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = useProgress();
  const seals = Object.values(progress.quests).filter(
    (quest) => quest?.sealed,
  ).length;
  const section = "/" + (path.split("/")[1] || "");

  useEffect(() => {
    document.title = titles[section] || titles["/"];
    setMenuOpen(false);
  }, [path, section]);

  return (
    <div className="dh">
      <a className="dh-skip" href="#dh-main">
        Bỏ qua thanh điều hướng
      </a>
      <header className="dh-header">
        <div className="dh-container dh-header-inner">
          <Link
            className="dh-brand"
            to="/"
            aria-label="AI Digital Hero – Trang chủ"
          >
            <span className="dh-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40">
                <circle cx="20" cy="20" r="18" />
                {Array.from({ length: 14 }, (_, i) => (
                  <path
                    key={i}
                    d="M20 6 L22 17 L18 17 Z"
                    transform={`rotate(${i * (360 / 14)} 20 20)`}
                  />
                ))}
                <circle cx="20" cy="20" r="4" />
              </svg>
            </span>
            <span className="dh-brand-text">
              AI DIGITAL HERO
              <small>Sử Việt sống trong từng câu chuyện</small>
            </span>
          </Link>
          <nav
            id="dh-nav"
            className={`dh-nav${menuOpen ? " is-open" : ""}`}
            aria-label="Điều hướng chính"
          >
            <ul>
              {nav.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={section === item.to ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="dh-nav-actions">
              <Link
                className="dh-chip-link"
                to="/ho-so"
                aria-label={`Hồ sơ của em, ${seals} ấn tín`}
              >
                <Award size={18} aria-hidden="true" /> Hồ sơ
                <span className="dh-count">{seals}</span>
              </Link>
              <a className="dh-btn dh-btn-gold dh-btn-sm" href="/login">
                <LogIn size={16} aria-hidden="true" /> Đăng nhập
              </a>
            </div>
          </nav>
          <button
            type="button"
            className="dh-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="dh-nav"
            aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X size={24} aria-hidden="true" />
            ) : (
              <Menu size={24} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main id="dh-main" tabIndex={-1}>
        {route(path)}
      </main>

      <footer className="dh-footer">
        <div className="dh-container dh-footer-grid">
          <div>
            <p className="dh-footer-brand">AI DIGITAL HERO</p>
            <p>
              Nền tảng học lịch sử Việt Nam qua 19 anh hùng dân tộc: gặp gỡ, xem
              hành trình, giải thử thách, nhập vai quân sư và thực hiện dự án.
            </p>
            <p className="dh-footer-note">
              Lời thoại của nhân vật là tái hiện giáo dục. Nội dung lịch sử được
              gắn nhãn mức xác thực; truyền thuyết được ghi rõ là truyền thuyết.
            </p>
          </div>
          <nav aria-label="Liên kết cuối trang">
            <p className="dh-footer-title">Khám phá</p>
            <ul>
              {nav.slice(1).map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Tài khoản">
            <p className="dh-footer-title">Học tập</p>
            <ul>
              <li>
                <a href="/app">Gặp gỡ anh hùng</a>
              </li>
              <li>
                <Link to="/ho-so">Hồ sơ của em</Link>
              </li>
              <li>
                <a href="/login">Đăng nhập</a>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}
