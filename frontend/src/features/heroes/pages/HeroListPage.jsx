import { useMemo } from "react";
import { Search } from "lucide-react";
import { eraLabel, eras, heroes } from "../data/heroes.js";
import { HeroEmblem, PageHead } from "../components/common.jsx";
import { Link, navigate, useLocation } from "../router.jsx";

export const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

export default function HeroListPage() {
  const { query } = useLocation();
  const era = eras.some((item) => item.id === query.get("thoi-ky"))
    ? query.get("thoi-ky")
    : "all";
  const term = query.get("q") || "";

  // Bộ lọc nằm trên URL để có thể gửi đường dẫn hoặc quay lại đúng kết quả.
  function setFilter(next) {
    const params = new URLSearchParams();
    const nextEra = next.era ?? era;
    const nextTerm = next.term ?? term;
    if (nextEra !== "all") params.set("thoi-ky", nextEra);
    if (nextTerm) params.set("q", nextTerm);
    navigate("/anh-hung" + (params.size ? "?" + params : ""), {
      replace: true,
    });
  }

  const visible = useMemo(() => {
    const needle = normalize(term.trim());
    return heroes.filter(
      (hero) =>
        (era === "all" || hero.era === era) &&
        (!needle ||
          normalize(
            `${hero.name} ${hero.altName || ""} ${hero.title} ${hero.tagline}`,
          ).includes(needle)),
    );
  }, [era, term]);

  return (
    <>
      <PageHead kicker="Nhân vật" title="Danh sách 19 nhân vật Anh hùng">
        <p className="dh-lead">
          Chọn một anh hùng để đọc tiểu sử, xem các sự kiện chính và bắt đầu
          hành trình.
        </p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <div className="dh-toolbar">
            <div
              className="dh-chips"
              role="group"
              aria-label="Lọc theo thời kỳ"
            >
              {eras.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="dh-chip"
                  aria-pressed={era === item.id}
                  onClick={() => setFilter({ era: item.id })}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="dh-search">
              <Search size={18} aria-hidden="true" />
              <span className="dh-sr-only">Tìm nhân vật</span>
              <input
                type="search"
                value={term}
                placeholder="Tìm nhân vật, ví dụ: Bạch Đằng"
                onChange={(event) => setFilter({ term: event.target.value })}
              />
            </label>
          </div>
          <p className="dh-result-count" aria-live="polite">
            {visible.length} anh hùng
          </p>
          {visible.length ? (
            <ul className="dh-hero-grid">
              {visible.map((hero) => (
                <li key={hero.id}>
                  <Link
                    className="dh-hero-card"
                    to={`/anh-hung/${hero.id}`}
                    style={{ "--hero": hero.color }}
                  >
                    <HeroEmblem hero={hero} />
                    <strong>{hero.name}</strong>
                    <span>{eraLabel(hero.era)}</span>
                    <small>{hero.years}</small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dh-empty">
              <p>Không tìm thấy anh hùng phù hợp.</p>
              <button
                type="button"
                className="dh-btn dh-btn-ghost"
                onClick={() => setFilter({ era: "all", term: "" })}
              >
                Xem tất cả
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
