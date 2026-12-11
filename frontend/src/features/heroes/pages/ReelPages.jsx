import { useCallback, useEffect, useState } from "react";
import {
  CircleCheck,
  Gift,
  Mic,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { heroById, heroes } from "../data/heroes.js";
import { reelById, reelDuration, reels } from "../data/reels.js";
import { quests } from "../data/quests.js";
import { DramatizedNote, HeroEmblem, PageHead } from "../components/common.jsx";
import SceneArt from "../components/SceneArt.jsx";
import { Link } from "../router.jsx";
import { updateProgress, useProgress } from "../progress.js";
import NotFoundPage from "./NotFoundPage.jsx";

const clock = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const canSpeak = () =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  "SpeechSynthesisUtterance" in window;

export function ReelLibraryPage() {
  const progress = useProgress();
  const upcoming = heroes.filter(
    (hero) => !reels.some((reel) => reel.heroId === hero.id),
  );
  return (
    <>
      <PageHead kicker="Hero Reel Series" title="Hành trình Anh hùng">
        <p className="dh-lead">
          Mỗi anh hùng có một chuỗi phim ngắn theo chương hồi. Mỗi chương mở ra
          một sự kiện, một câu chuyện và một nhiệm vụ mới.
        </p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <h2 className="dh-h2">Tập thử nghiệm</h2>
          <ul className="dh-reel-grid">
            {reels.map((reel) => {
              const hero = heroById(reel.heroId);
              const watched = progress.reels[reel.id]?.watchedAt;
              return (
                <li key={reel.id}>
                  <Link className="dh-reel-card" to={`/hanh-trinh/${reel.id}`}>
                    <span className="dh-reel-thumb">
                      <SceneArt
                        visual={
                          reel.scenes[Math.min(4, reel.scenes.length - 1)]
                            .visual
                        }
                        hero={hero}
                      />
                      <span className="dh-reel-play">
                        <Play size={26} aria-hidden="true" />
                      </span>
                      <span className="dh-reel-time">
                        {clock(reelDuration(reel))}
                      </span>
                    </span>
                    <span className="dh-reel-body">
                      <small>{hero.name}</small>
                      <strong>{reel.chapter}</strong>
                      <span>
                        {reel.subtitle} · {reel.scenes.length} cảnh
                      </span>
                      {watched && (
                        <span className="dh-done">
                          <CircleCheck size={16} aria-hidden="true" /> Đã xem
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="dh-note">
            <b>Bản phân cảnh.</b> Phim hoạt hình 2D đang trong giai đoạn sản
            xuất. Trình phát hiện chạy bản phân cảnh theo đúng kịch bản, có phụ
            đề và lời dẫn; khi phim hoàn thành sẽ thay bằng video.
          </div>

          <h2 className="dh-h2">Sắp ra mắt</h2>
          <ul className="dh-upcoming">
            {upcoming.map((hero) => (
              <li key={hero.id}>
                <HeroEmblem hero={hero} size="sm" />
                <div>
                  <strong>{hero.name}</strong>
                  <span>
                    {hero.chapters.map((chapter) => chapter.title).join(" · ")}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export function ReelPlayerPage({ id }) {
  const reel = reelById(id);
  if (!reel) return <NotFoundPage />;
  return <ReelPlayer key={reel.id} reel={reel} />;
}

function ReelPlayer({ reel }) {
  const hero = heroById(reel.heroId);
  const quest = quests.find((item) => item.reelId === reel.id);
  const total = reelDuration(reel);
  const starts = reel.scenes.reduce(
    (list, scene, i) => [
      ...list,
      i ? list[i - 1] + reel.scenes[i - 1].duration : 0,
    ],
    [],
  );

  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [narrate, setNarrate] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const scene = reel.scenes[index];

  const finish = useCallback(() => {
    setPlaying(false);
    setEnded(true);
    updateProgress("reels", reel.id, { watchedAt: Date.now() });
  }, [reel.id]);

  const go = useCallback(
    (next) => {
      if (next >= reel.scenes.length) return finish();
      setIndex(Math.max(0, next));
      setElapsed(0);
      setEnded(false);
    },
    [finish, reel.scenes.length],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setElapsed((value) => Math.min(value + 0.25, scene.duration));
    }, 250);
    return () => clearInterval(timer);
  }, [playing, index, scene.duration]);

  // Hết thời lượng cảnh thì chuyển; khi bật lời dẫn, chờ đọc xong câu.
  useEffect(() => {
    if (playing && elapsed >= scene.duration && !speaking) go(index + 1);
  }, [playing, elapsed, speaking, scene.duration, index, go]);

  useEffect(() => {
    if (!narrate || !playing || !canSpeak()) return;
    const synth = window.speechSynthesis;
    const utterance = new window.SpeechSynthesisUtterance(
      `${scene.title}. ${scene.text}`,
    );
    utterance.lang = "vi-VN";
    const voice = synth.getVoices().find((item) => item.lang?.startsWith("vi"));
    if (voice) utterance.voice = voice;
    utterance.onend = utterance.onerror = () => setSpeaking(false);
    synth.cancel();
    setSpeaking(true);
    synth.speak(utterance);
    // Một số trình duyệt không báo kết thúc khi thiếu giọng đọc: không để phim kẹt.
    const guard = setTimeout(
      () => setSpeaking(false),
      (scene.duration + 12) * 1000,
    );
    return () => {
      clearTimeout(guard);
      utterance.onend = utterance.onerror = null;
      setSpeaking(false);
      synth.cancel();
    };
  }, [narrate, playing, index, scene.title, scene.text, scene.duration]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.target.closest("input, textarea, select, button, a")) return;
      if (event.key === " ") {
        event.preventDefault();
        setPlaying((value) => !value);
      }
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  function restart() {
    setIndex(0);
    setElapsed(0);
    setEnded(false);
    setPlaying(true);
  }

  const position = starts[index] + elapsed;

  return (
    <>
      <PageHead
        back={{ to: "/hanh-trinh", label: "Thư viện Hành trình" }}
        kicker={`${hero.name} · ${reel.style}`}
        title={reel.chapter}
        accent={hero.color}
      >
        <p className="dh-lead">{reel.subtitle}</p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          {reel.videoUrl ? (
            <video
              className="dh-video"
              src={reel.videoUrl}
              controls
              onEnded={finish}
            />
          ) : (
            <div className="dh-player">
              <div className="dh-player-stage">
                {ended ? (
                  <div className="dh-player-end">
                    <HeroEmblem hero={hero} />
                    <p className="dh-kicker">Câu hỏi sau khi xem</p>
                    <h2>{reel.question}</h2>
                    <div className="dh-row">
                      <a className="dh-btn dh-btn-blue" href="/app">
                        <Mic size={18} aria-hidden="true" /> Trả lời cùng{" "}
                        {hero.name}
                      </a>
                      {quest && (
                        <Link
                          className="dh-btn dh-btn-green"
                          to={`/thu-thach/${quest.id}`}
                        >
                          <Gift size={18} aria-hidden="true" /> Vào Thử thách
                        </Link>
                      )}
                      <button
                        type="button"
                        className="dh-btn dh-btn-ghost"
                        onClick={restart}
                      >
                        <RotateCcw size={18} aria-hidden="true" /> Xem lại
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="dh-player-scene" key={index}>
                      <SceneArt visual={scene.visual} hero={hero} />
                    </div>
                    <span className="dh-player-place">{scene.place}</span>
                    <div className="dh-player-caption" aria-live="polite">
                      <strong>{scene.title}</strong>
                      <p>{scene.text}</p>
                      {scene.dramatized && <DramatizedNote />}
                    </div>
                    {!playing && (
                      <button
                        type="button"
                        className="dh-player-big"
                        onClick={() => setPlaying(true)}
                        aria-label="Phát"
                      >
                        <Play size={40} aria-hidden="true" />
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="dh-player-bar">
                <div
                  className="dh-player-progress"
                  role="group"
                  aria-label="Chọn cảnh"
                >
                  {reel.scenes.map((item, i) => (
                    <button
                      key={i}
                      type="button"
                      style={{ flexGrow: item.duration }}
                      className={
                        i < index || ended
                          ? "is-done"
                          : i === index
                            ? "is-current"
                            : ""
                      }
                      onClick={() => go(i)}
                      aria-label={`Cảnh ${i + 1}: ${item.title}`}
                      aria-current={i === index && !ended ? "true" : undefined}
                    >
                      {i === index && !ended && (
                        <span
                          style={{
                            width: `${(elapsed / item.duration) * 100}%`,
                          }}
                        />
                      )}
                    </button>
                  ))}
                </div>
                <div className="dh-player-controls">
                  <button
                    type="button"
                    onClick={() => go(index - 1)}
                    aria-label="Cảnh trước"
                  >
                    <SkipBack size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="dh-player-toggle"
                    onClick={() =>
                      ended ? restart() : setPlaying((value) => !value)
                    }
                    aria-label={playing ? "Tạm dừng" : "Phát"}
                  >
                    {playing ? (
                      <Pause size={22} aria-hidden="true" />
                    ) : (
                      <Play size={22} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => go(index + 1)}
                    aria-label="Cảnh tiếp theo"
                  >
                    <SkipForward size={20} aria-hidden="true" />
                  </button>
                  <span className="dh-player-time">
                    {clock(ended ? total : position)} / {clock(total)}
                  </span>
                  {canSpeak() && (
                    <button
                      type="button"
                      className="dh-player-narrate"
                      aria-pressed={narrate}
                      onClick={() => setNarrate((value) => !value)}
                    >
                      {narrate ? (
                        <Volume2 size={18} aria-hidden="true" />
                      ) : (
                        <VolumeX size={18} aria-hidden="true" />
                      )}
                      Lời dẫn
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <ol className="dh-scene-list">
            {reel.scenes.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={i === index && !ended ? "is-current" : ""}
                  onClick={() => {
                    go(i);
                    setPlaying(true);
                  }}
                >
                  <span className="dh-scene-thumb">
                    <SceneArt visual={item.visual} hero={hero} />
                  </span>
                  <span>
                    <small>
                      {i + 1}. {clock(starts[i])}
                    </small>
                    <strong>{item.title}</strong>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="dh-muted">
            Bản phân cảnh minh họa theo kịch bản. Chi tiết về quân phục, chiến
            thuật và diễn biến sẽ được đối chiếu sử liệu trước khi sản xuất
            phim. Phím tắt: Space để phát/dừng, mũi tên để chuyển cảnh.
          </p>
        </div>
      </section>
    </>
  );
}
