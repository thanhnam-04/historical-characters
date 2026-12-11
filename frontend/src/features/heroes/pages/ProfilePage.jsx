import {
  Award,
  CircleCheck,
  Film,
  FlaskConical,
  Gift,
  ScrollText,
  Trash2,
  Trophy,
} from "lucide-react";
import { heroById } from "../data/heroes.js";
import { reels } from "../data/reels.js";
import { quests } from "../data/quests.js";
import { challenges } from "../data/challenges.js";
import { missions } from "../data/missions.js";
import { HeroEmblem, PageHead, Stars } from "../components/common.jsx";
import { Link } from "../router.jsx";
import { clearAllProgress, useProgress } from "../progress.js";

export default function ProfilePage() {
  const progress = useProgress();
  const seals = quests.filter((quest) => progress.quests[quest.id]?.sealed);
  const stars = quests.reduce(
    (sum, quest) =>
      sum +
      Object.values(progress.quests[quest.id]?.boxes || {}).reduce(
        (a, b) => a + b,
        0,
      ),
    0,
  );
  const badges = challenges.filter(
    (challenge) => progress.challenges[challenge.id],
  );
  const reports = missions.filter(
    (mission) => progress.missions[mission.id]?.finishedAt,
  );
  const watched = reels.filter((reel) => progress.reels[reel.id]?.watchedAt);

  const stats = [
    {
      icon: Trophy,
      label: "Ấn tín",
      value: seals.length,
      total: quests.length,
    },
    {
      icon: Gift,
      label: "Sao thử thách",
      value: stars,
      total: quests.reduce((sum, quest) => sum + quest.boxes.length * 3, 0),
    },
    {
      icon: Award,
      label: "Huy hiệu quân sư",
      value: badges.length,
      total: challenges.length,
    },
    {
      icon: FlaskConical,
      label: "Báo cáo dự án",
      value: reports.length,
      total: missions.length,
    },
    {
      icon: Film,
      label: "Phim đã xem",
      value: watched.length,
      total: reels.length,
    },
  ];

  return (
    <>
      <PageHead kicker="Learning Journey" title="Hồ sơ của em">
        <p className="dh-lead">
          Tiến độ được lưu trên trình duyệt của thiết bị này. Khi đăng nhập theo
          lớp học, hồ sơ sẽ được đồng bộ với giáo viên.
        </p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <ul className="dh-stats">
            {stats.map((item) => {
              const Component = item.icon;
              return (
                <li key={item.label}>
                  <Component size={26} aria-hidden="true" />
                  <b>
                    {item.value}
                    <small>/{item.total}</small>
                  </b>
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ul>

          <div className="dh-profile-grid">
            <div className="dh-panel">
              <h2 className="dh-h3">Hành trình thử thách</h2>
              <ul className="dh-progress-list">
                {quests.map((quest) => {
                  const state = progress.quests[quest.id];
                  const hero = heroById(quest.heroId);
                  const count = Object.values(state?.boxes || {}).reduce(
                    (a, b) => a + b,
                    0,
                  );
                  return (
                    <li key={quest.id}>
                      <HeroEmblem hero={hero} size="sm" />
                      <div>
                        <Link to={`/thu-thach/${quest.id}`}>{quest.title}</Link>
                        <span>
                          <Stars
                            count={count}
                            max={quest.boxes.length * 3}
                            size={13}
                          />{" "}
                          {Object.keys(state?.boxes || {}).length}/
                          {quest.boxes.length} hộp
                        </span>
                      </div>
                      {state?.sealed && (
                        <b className="dh-seal-chip">{quest.sealName}</b>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="dh-panel">
              <h2 className="dh-h3">Hồ sơ quyết định</h2>
              <ul className="dh-progress-list">
                {challenges.map((challenge) => {
                  const record = progress.challenges[challenge.id];
                  const hero = heroById(challenge.heroId);
                  return (
                    <li key={challenge.id}>
                      <HeroEmblem hero={hero} size="sm" />
                      <div>
                        <Link to={`/quan-su/${challenge.id}`}>
                          {challenge.title}
                        </Link>
                        <span>
                          {record
                            ? `${record.matches}/${challenge.rounds.length} quyết định trùng với lịch sử`
                            : "Chưa thực hiện"}
                        </span>
                      </div>
                      {record && (
                        <ScrollText size={18} aria-label="Đã hoàn thành" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="dh-panel">
              <h2 className="dh-h3">Dự án và phim</h2>
              <ul className="dh-progress-list">
                {missions.map((mission) => {
                  const state = progress.missions[mission.id];
                  return (
                    <li key={mission.id}>
                      <HeroEmblem hero={heroById(mission.heroId)} size="sm" />
                      <div>
                        <Link to={`/du-an/${mission.id}`}>{mission.title}</Link>
                        <span>
                          {state?.finishedAt
                            ? `Đã nộp báo cáo – ${state.team}`
                            : state
                              ? `Đang làm bước ${state.step + 1}/${mission.steps.length}`
                              : "Chưa bắt đầu"}
                        </span>
                      </div>
                    </li>
                  );
                })}
                {reels.map((reel) => (
                  <li key={reel.id}>
                    <HeroEmblem hero={heroById(reel.heroId)} size="sm" />
                    <div>
                      <Link to={`/hanh-trinh/${reel.id}`}>{reel.chapter}</Link>
                      <span>
                        {progress.reels[reel.id] ? "Đã xem" : "Chưa xem"}
                      </span>
                    </div>
                    {progress.reels[reel.id] && (
                      <CircleCheck size={18} aria-label="Đã xem" />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <button
            type="button"
            className="dh-btn dh-btn-ghost dh-btn-sm"
            onClick={() => {
              if (window.confirm("Xóa toàn bộ tiến độ trên thiết bị này?"))
                clearAllProgress();
            }}
          >
            <Trash2 size={16} aria-hidden="true" /> Xóa tiến độ trên thiết bị
            này
          </button>
        </div>
      </section>
    </>
  );
}
