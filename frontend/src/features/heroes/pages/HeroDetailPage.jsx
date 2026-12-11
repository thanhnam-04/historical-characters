import { useState } from "react";
import {
  ExternalLink,
  Film,
  FlaskConical,
  Gift,
  Mic,
  Quote,
  ScrollText,
} from "lucide-react";
import { eraLabel, heroById } from "../data/heroes.js";
import { reels } from "../data/reels.js";
import { questsForHero } from "../data/quests.js";
import { challengesForHero } from "../data/challenges.js";
import { missionsForHero, plannedMissions } from "../data/missions.js";
import { EvidenceTag, HeroEmblem, PageHead } from "../components/common.jsx";
import { Link } from "../router.jsx";
import NotFoundPage from "./NotFoundPage.jsx";

const tabs = [
  { id: "bio", label: "Tiểu sử" },
  { id: "events", label: "Sự kiện chính" },
  { id: "chapters", label: "Chương hồi" },
  { id: "related", label: "Liên quan" },
  { id: "sources", label: "Nguồn tham khảo" },
];

function ActionButton({ to, href, icon: IconComponent, tone, children, soon }) {
  const content = (
    <>
      <IconComponent size={20} aria-hidden="true" />
      <span>{children}</span>
      {soon && <small>Đang biên soạn</small>}
    </>
  );
  if (soon)
    return (
      <span
        className={`dh-action dh-tone-${tone} is-soon`}
        aria-disabled="true"
      >
        {content}
      </span>
    );
  if (href)
    return (
      <a className={`dh-action dh-tone-${tone}`} href={href}>
        {content}
      </a>
    );
  return (
    <Link className={`dh-action dh-tone-${tone}`} to={to}>
      {content}
    </Link>
  );
}

export default function HeroDetailPage({ id }) {
  const hero = heroById(id);
  const [tab, setTab] = useState("bio");
  if (!hero) return <NotFoundPage />;

  const reel = reels.find((item) => item.heroId === hero.id);
  const quest = questsForHero(hero.id)[0];
  const challenge = challengesForHero(hero.id)[0];
  const mission = missionsForHero(hero.id)[0];
  const planned = plannedMissions.find((item) => item.heroId === hero.id);
  const related = hero.related.map(heroById).filter(Boolean);

  function onTabKey(event) {
    const index = tabs.findIndex((item) => item.id === tab);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    setTab(next.id);
    document.getElementById(`dh-tab-${next.id}`)?.focus();
  }

  return (
    <>
      <PageHead
        back={{ to: "/anh-hung", label: "19 anh hùng" }}
        kicker={eraLabel(hero.era)}
        title={hero.name}
        accent={hero.color}
      >
        <p className="dh-lead">
          {hero.altName && <>{hero.altName} · </>}
          {hero.years}
        </p>
      </PageHead>

      <section className="dh-section dh-section-tight">
        <div className="dh-container dh-profile">
          <aside className="dh-profile-card" style={{ "--hero": hero.color }}>
            <HeroEmblem hero={hero} size="lg" />
            <p className="dh-profile-title">{hero.title}</p>
            <p className="dh-profile-tagline">{hero.tagline}</p>
            {hero.quote && (
              <figure className="dh-quote">
                <Quote size={20} aria-hidden="true" />
                <blockquote>{hero.quote.text}</blockquote>
                <figcaption>
                  {hero.quote.note} <EvidenceTag status={hero.quote.status} />
                </figcaption>
              </figure>
            )}
            <div className="dh-actions">
              <ActionButton href="/app" icon={Mic} tone="blue">
                Gặp gỡ nhân vật
              </ActionButton>
              <ActionButton
                to={reel && `/hanh-trinh/${reel.id}`}
                icon={Film}
                tone="red"
                soon={!reel}
              >
                Xem hành trình
              </ActionButton>
              <ActionButton
                to={quest && `/thu-thach/${quest.id}`}
                icon={Gift}
                tone="green"
                soon={!quest}
              >
                Thử thách
              </ActionButton>
              <ActionButton
                to={challenge && `/quan-su/${challenge.id}`}
                icon={ScrollText}
                tone="purple"
                soon={!challenge}
              >
                Em làm Quân sư
              </ActionButton>
              <ActionButton
                to={mission && `/du-an/${mission.id}`}
                icon={FlaskConical}
                tone="gold"
                soon={!mission}
              >
                Dự án Sử Việt
              </ActionButton>
            </div>
          </aside>

          <div className="dh-profile-main">
            <div
              className="dh-tabs"
              role="tablist"
              aria-label="Thông tin anh hùng"
              onKeyDown={onTabKey}
            >
              {tabs.map((item) => (
                <button
                  key={item.id}
                  id={`dh-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  aria-controls="dh-tabpanel"
                  tabIndex={tab === item.id ? 0 : -1}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div
              className="dh-tabpanel"
              id="dh-tabpanel"
              role="tabpanel"
              aria-labelledby={`dh-tab-${tab}`}
            >
              {tab === "bio" && (
                <div className="dh-prose">
                  <p>{hero.summary}</p>
                  <h2>Hành trình nổi bật</h2>
                  <p className="dh-tagline-big">{hero.tagline}</p>
                  {planned && (
                    <p className="dh-muted">
                      Dự án sắp ra mắt: <b>{planned.title}</b>
                    </p>
                  )}
                </div>
              )}
              {tab === "events" && (
                <ol className="dh-events">
                  {hero.events.map((event, index) => (
                    <li key={index}>
                      <span className="dh-events-year">{event.year}</span>
                      <p>{event.text}</p>
                      <EvidenceTag status={event.status} />
                    </li>
                  ))}
                </ol>
              )}
              {tab === "chapters" && (
                <ol className="dh-chapters">
                  {hero.chapters.map((chapter, index) => {
                    const linked = reel && reel.chapter === chapter.title;
                    return (
                      <li key={chapter.title}>
                        <span className="dh-chapter-n">
                          {String.fromCharCode(65 + index)}
                        </span>
                        <div>
                          <strong>{chapter.title}</strong>
                          <p>{chapter.summary}</p>
                        </div>
                        {linked ? (
                          <Link
                            className="dh-btn dh-btn-sm dh-btn-gold"
                            to={`/hanh-trinh/${reel.id}`}
                          >
                            Xem
                          </Link>
                        ) : (
                          <span className="dh-soon">Đang sản xuất</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
              {tab === "related" && (
                <ul className="dh-hero-grid dh-hero-grid-small">
                  {related.map((item) => (
                    <li key={item.id}>
                      <Link
                        className="dh-hero-card"
                        to={`/anh-hung/${item.id}`}
                        style={{ "--hero": item.color }}
                      >
                        <HeroEmblem hero={item} size="sm" />
                        <strong>{item.name}</strong>
                        <span>{item.years}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {tab === "sources" && (
                <div className="dh-prose">
                  <p>
                    Hồ sơ được tóm tắt từ kiến thức phổ thông và sách giáo khoa.
                    Khi bộ Historical Knowledge Core được biên soạn và duyệt,
                    từng sự kiện sẽ dẫn tới nguồn sử cụ thể.
                  </p>
                  <ul className="dh-sources">
                    <li>
                      <a
                        href={`https://vi.wikipedia.org/w/index.php?search=${encodeURIComponent(hero.altName ? `${hero.name} ${hero.altName.split(",")[0]}` : hero.name)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Đọc thêm trên Wikipedia tiếng Việt{" "}
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </li>
                    <li>
                      Đại Việt sử ký toàn thư (bản dịch) – bộ chính sử tiêu biểu
                      thời phong kiến.
                    </li>
                    <li>
                      Sách giáo khoa Lịch sử và Địa lí cấp Trung học cơ sở.
                    </li>
                  </ul>
                  <p className="dh-muted">
                    Hãy hỏi thầy cô hoặc bố mẹ khi đọc tài liệu trên Internet.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
