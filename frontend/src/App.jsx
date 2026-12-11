import LoginPage from "./features/auth/LoginPage.jsx";
import HeroSite from "./features/heroes/HeroSite.jsx";
import { isHeroPath } from "./features/heroes/router.jsx";
import AppLayout from "./layouts/AppLayout.jsx";

export default function App() {
  const path = window.location.pathname;
  if (isHeroPath(path)) return <HeroSite />;
  if (path === "/login") return <LoginPage />;
  return <AppLayout initialPage={path === "/admin" ? "admin" : "chat"} />;
}
