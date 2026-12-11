import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Film,
  Infinity as InfinityIcon,
  Lightbulb,
  Lock,
  RotateCcw,
  Timer,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { heroById } from "../data/heroes.js";
import { boxTypes, questById, quests } from "../data/quests.js";
import {
  DramatizedNote,
  HeroEmblem,
  HeroSpeech,
  Icon,
  PageHead,
  Stars,
} from "../components/common.jsx";
import { Link } from "../router.jsx";
import { resetProgress, updateProgress, useProgress } from "../progress.js";
import { useModalFocus } from "../../../hooks/useModalFocus.js";
import NotFoundPage from "./NotFoundPage.jsx";
import { shuffle } from "../shuffle.js";

const POINTS = { 3: 100, 2: 60, 1: 20 };
const TEAM_NAMES = [
  "Đội Tây Sơn",
  "Đội Lam Sơn",
  "Đội Bạch Đằng",
  "Đội Thăng Long",
];

const totalStars = (state) =>
  Object.values(state?.boxes || {}).reduce((sum, stars) => sum + stars, 0);

export function QuestListPage() {
  const progress = useProgress();
  return (
    <>
      <PageHead kicker="Hero Quest" title="Thử thách Anh hùng">
        <p className="dh-lead">
          Mỗi chương là một bản đồ hành trình với những hộp bí mật. Nhân vật
          giao thử thách, em vượt qua để nhận sao, ấn tín và mở chặng tiếp theo.
        </p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <ul className="dh-card-list">
            {quests.map((quest) => {
              const hero = heroById(quest.heroId);
              const state = progress.quests[quest.id];
              const done = Object.keys(state?.boxes || {}).length;
              return (
                <li key={quest.id}>
                  <Link
                    className="dh-quest-card"
                    to={`/thu-thach/${quest.id}`}
                    style={{ "--hero": hero.color }}
                  >
                    <HeroEmblem hero={hero} />
                    <div>
                      <small>{hero.name}</small>
                      <strong>{quest.title}</strong>
                      <span>
                        {quest.subtitle} · {quest.boxes.length} hộp bí mật
                      </span>
                      <span className="dh-quest-meta">
                        <Stars
                          count={totalStars(state)}
                          max={quest.boxes.length * 3}
                          size={14}
                        />{" "}
                        {done}/{quest.boxes.length} hộp
                        {state?.sealed && (
                          <b className="dh-seal-chip">Đã nhận ấn tín</b>
                        )}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <h2 className="dh-h2">Các loại hộp bí mật</h2>
          <ul className="dh-box-types">
            {Object.entries(boxTypes).map(([key, type]) => (
              <li key={key}>
                <Icon name={type.icon} size={24} />
                <strong>{type.label}</strong>
                <span>{type.seconds} giây</span>
              </li>
            ))}
          </ul>
          <div className="dh-note">
            <b>Cách tính sao.</b> Đúng ngay lần đầu, trong thời gian quy định: 3
            sao. Đúng sau khi xem gợi ý hoặc thử lại: 2 sao. Chưa vượt qua: em
            được đọc lời giải, xem lại phim và thử lại; các hộp đã mở không bao
            giờ bị xóa.
          </div>
        </div>
      </section>
    </>
  );
}

export function QuestPlayPage({ id }) {
  const quest = questById(id);
  if (!quest) return <NotFoundPage />;
  return <QuestGame key={quest.id} quest={quest} />;
}

function QuestSetup({ quest, hero, onStart }) {
  const [teams, setTeams] = useState(0);
  const [untimed, setUntimed] = useState(false);
  return (
    <div className="dh-panel dh-setup">
      <HeroSpeech hero={hero}>{quest.intro}</HeroSpeech>
      <DramatizedNote />
      <fieldset className="dh-fieldset">
        <legend>Cách chơi</legend>
        <label className="dh-radio">
          <input
            type="radio"
            name="mode"
            checked={teams === 0}
            onChange={() => setTeams(0)}
          />
          <span>
            <b>Cá nhân</b> Một mình em đi hết hành trình.
          </span>
        </label>
        {[2, 3, 4].map((count) => (
          <label key={count} className="dh-radio">
            <input
              type="radio"
              name="mode"
              checked={teams === count}
              onChange={() => setTeams(count)}
            />
            <span>
              <b>Thi đấu {count} đội</b> Các đội lần lượt mở hộp, giáo viên điều
              khiển trên màn hình.
            </span>
          </label>
        ))}
      </fieldset>
      <label className="dh-switch">
        <input
          type="checkbox"
          checked={untimed}
          onChange={(event) => setUntimed(event.target.checked)}
        />
        <span>
          <InfinityIcon size={18} aria-hidden="true" /> Không giới hạn thời gian
          (phù hợp học sinh nhỏ tuổi)
        </span>
      </label>
      <button
        type="button"
        className="dh-btn dh-btn-gold dh-btn-lg"
        onClick={() => onStart({ teams, untimed })}
      >
        Bắt đầu hành trình
      </button>
    </div>
  );
}

function QuestGame({ quest }) {
  const hero = heroById(quest.heroId);
  const progress = useProgress();
  const state = progress.quests[quest.id];
  const [openBox, setOpenBox] = useState(null);
  const boxes = state?.boxes || {};
  const doneCount = Object.keys(boxes).length;
  const nextIndex = quest.boxes.findIndex((_, i) => boxes[i] === undefined);
  const finished = doneCount === quest.boxes.length;
  const route = quest.map.route;

  function start(settings) {
    updateProgress("quests", quest.id, {
      boxes: {},
      score: 0,
      sealed: false,
      untimed: settings.untimed,
      teams: settings.teams
        ? TEAM_NAMES.slice(0, settings.teams).map((name) => ({
            name,
            score: 0,
          }))
        : null,
    });
    // Màn chuẩn bị dài hơn bản đồ: đưa em về đầu trang để thấy chặng đầu tiên.
    window.scrollTo({ top: 0 });
  }

  function complete(index, stars) {
    updateProgress("quests", quest.id, (current) => {
      const teams = current.teams?.map((team, i) =>
        i === index % current.teams.length
          ? { ...team, score: team.score + POINTS[stars] }
          : team,
      );
      const nextBoxes = { ...current.boxes, [index]: stars };
      return {
        ...current,
        boxes: nextBoxes,
        score: current.score + POINTS[stars],
        teams: teams || null,
        sealed: Object.keys(nextBoxes).length === quest.boxes.length,
      };
    });
  }

  const head = (
    <PageHead
      back={{ to: "/thu-thach", label: "Thử thách" }}
      kicker={`${hero.name} · ${quest.subtitle}`}
      title={quest.title}
      accent={hero.color}
    />
  );

  if (!state)
    return (
      <>
        {head}
        <section className="dh-section dh-section-tight">
          <div className="dh-container">
            <QuestSetup quest={quest} hero={hero} onStart={start} />
          </div>
        </section>
      </>
    );

  const currentTeam =
    state.teams && nextIndex >= 0
      ? state.teams[nextIndex % state.teams.length]
      : null;

  return (
    <>
      {head}
      <section className="dh-section dh-section-tight">
        <div className="dh-container dh-quest">
          <div className="dh-quest-stats">
            <span>
              Đã vượt qua{" "}
              <b>
                {doneCount}/{quest.boxes.length}
              </b>
            </span>
            <span>
              Điểm <b>{state.score}</b>
            </span>
            <span>
              <Stars
                count={totalStars(state)}
                max={quest.boxes.length * 3}
                size={16}
              />
            </span>
            <span>
              Ấn tín <b>{state.sealed ? 1 : 0}</b>
            </span>
            {state.untimed && (
              <span className="dh-chip-static">
                <InfinityIcon size={16} aria-hidden="true" /> Không giới hạn giờ
              </span>
            )}
          </div>

          <div className="dh-quest-layout">
            <div className="dh-quest-map">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="dh-quest-route"
                aria-hidden="true"
              >
                <polyline
                  points={route.map((stop) => `${stop.x},${stop.y}`).join(" ")}
                />
                <polyline
                  className="is-done"
                  points={route
                    .slice(0, Math.max(1, doneCount + (finished ? 0 : 1)))
                    .map((stop) => `${stop.x},${stop.y}`)
                    .join(" ")}
                />
              </svg>
              {quest.boxes.map((box, index) => {
                const stop = route.find((item) => item.id === box.stop);
                const stars = boxes[index];
                const status =
                  stars !== undefined
                    ? "done"
                    : index === nextIndex
                      ? "open"
                      : "locked";
                return (
                  <button
                    key={index}
                    type="button"
                    className={`dh-box is-${status}`}
                    style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
                    disabled={status === "locked"}
                    onClick={() => setOpenBox(index)}
                    aria-label={`${index + 1}. ${stop.label}: ${
                      status === "done"
                        ? `đã vượt qua, ${stars} sao`
                        : status === "open"
                          ? "mở hộp"
                          : "chưa mở"
                    }`}
                  >
                    <span className="dh-box-icon">
                      {status === "locked" ? (
                        <Lock size={18} aria-hidden="true" />
                      ) : status === "done" ? (
                        <Check size={20} aria-hidden="true" />
                      ) : (
                        <Icon name={boxTypes[box.type].icon} size={20} />
                      )}
                    </span>
                    <span className="dh-box-label">
                      {index + 1}. {stop.label}
                    </span>
                    {status === "done" && <Stars count={stars} size={12} />}
                  </button>
                );
              })}
              <span className="dh-map-note">
                Sơ đồ minh họa thứ tự các chặng
              </span>
            </div>

            <aside className="dh-quest-side">
              {finished ? (
                <div className="dh-seal-card">
                  <span className="dh-seal" style={{ "--hero": hero.color }}>
                    <Trophy size={40} aria-hidden="true" />
                  </span>
                  <h2>{quest.sealName}</h2>
                  <p>
                    Em đã vượt qua cả {quest.boxes.length} hộp với{" "}
                    {totalStars(state)}/{quest.boxes.length * 3} sao và{" "}
                    {state.score} điểm.
                  </p>
                </div>
              ) : (
                <div className="dh-panel">
                  <p className="dh-kicker">Chặng tiếp theo</p>
                  <h2>
                    {nextIndex + 1}.{" "}
                    {
                      route.find(
                        (item) => item.id === quest.boxes[nextIndex].stop,
                      ).label
                    }
                  </h2>
                  <p>{boxTypes[quest.boxes[nextIndex].type].label}</p>
                  {currentTeam && (
                    <p className="dh-turn">
                      <Users size={18} aria-hidden="true" /> Lượt của{" "}
                      <b>{currentTeam.name}</b>
                    </p>
                  )}
                  <button
                    type="button"
                    className="dh-btn dh-btn-gold"
                    onClick={() => setOpenBox(nextIndex)}
                  >
                    Mở hộp
                  </button>
                </div>
              )}
              {state.teams && (
                <div className="dh-panel">
                  <p className="dh-kicker">Bảng điểm thi đấu</p>
                  <ol className="dh-scoreboard">
                    {[...state.teams]
                      .sort((a, b) => b.score - a.score)
                      .map((team) => (
                        <li key={team.name}>
                          <span>{team.name}</span>
                          <b>{team.score} điểm</b>
                        </li>
                      ))}
                  </ol>
                </div>
              )}
              <div className="dh-row">
                <Link
                  className="dh-btn dh-btn-ghost dh-btn-sm"
                  to={`/hanh-trinh/${quest.reelId}`}
                >
                  <Film size={16} aria-hidden="true" /> Xem lại phim
                </Link>
                <button
                  type="button"
                  className="dh-btn dh-btn-ghost dh-btn-sm"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Chơi lại từ đầu? Sao và điểm của hành trình này sẽ được xóa.",
                      )
                    )
                      resetProgress("quests", quest.id);
                  }}
                >
                  <RotateCcw size={16} aria-hidden="true" /> Chơi lại từ đầu
                </button>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {openBox !== null && (
        <BoxDialog
          quest={quest}
          hero={hero}
          index={openBox}
          untimed={state.untimed}
          already={boxes[openBox]}
          team={state.teams ? state.teams[openBox % state.teams.length] : null}
          onClose={() => setOpenBox(null)}
          onPass={(stars) => complete(openBox, stars)}
        />
      )}
    </>
  );
}

function BoxDialog({
  quest,
  hero,
  index,
  untimed,
  already,
  team,
  onClose,
  onPass,
}) {
  const box = quest.boxes[index];
  const type = boxTypes[box.type];
  const stop = quest.map.route.find((item) => item.id === box.stop);
  const root = useModalFocus(true, onClose);
  const [attempt, setAttempt] = useState(1);
  const [result, setResult] = useState(null); // null | "right" | "wrong" | "timeout"
  const [left, setLeft] = useState(type.seconds);
  const [earned, setEarned] = useState(null);
  // Chốt chế độ xem lại lúc mở hộp: khi vừa trả lời đúng, onPass lưu kết quả
  // và `already` đổi ngay, nhưng hộp vẫn phải hiện sao vừa nhận được.
  const [review] = useState(() => already !== undefined);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (untimed || result || review) return;
    if (left <= 0) {
      setResult("timeout");
      return;
    }
    const timer = setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, untimed, result, review]);

  function answer(correct) {
    if (result) return;
    if (correct) {
      setResult("right");
      if (!review) {
        const stars = attempt === 1 ? 3 : attempt === 2 ? 2 : 1;
        setEarned(stars);
        onPass(stars);
      }
    } else setResult("wrong");
  }

  function retry() {
    setAttempt((value) => value + 1);
    setResult(null);
    setLeft(type.seconds);
  }

  return (
    <div
      className="dh-modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={root}
        className="dh-modal dh-box-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dh-box-title"
      >
        <div className="dh-box-head">
          <span className="dh-box-type">
            <Icon name={type.icon} size={18} /> {type.label}
          </span>
          {!untimed && !review && (
            <span
              className={`dh-timer${left <= 5 ? " is-low" : ""}`}
              role="timer"
              aria-live="off"
            >
              <Timer size={18} aria-hidden="true" /> 00:
              {String(Math.max(0, left)).padStart(2, "0")}
            </span>
          )}
          <button
            type="button"
            className="dh-icon-btn"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <h2 id="dh-box-title" className="dh-sr-only">
          Hộp {index + 1}: {stop.label}
        </h2>
        {team && <p className="dh-turn">Lượt của {team.name}</p>}
        <HeroSpeech hero={hero}>{box.hero}</HeroSpeech>

        <div className="dh-box-question">
          <p className="dh-question">{box.question}</p>
          {box.clues && (
            <ol className="dh-clues">
              {box.clues.map((clue) => (
                <li key={clue}>{clue}</li>
              ))}
            </ol>
          )}
          {attempt > 1 && !result && (
            <p className="dh-hint">
              <Lightbulb size={18} aria-hidden="true" /> Gợi ý: {box.hint}
            </p>
          )}
          <BoxQuestion
            key={attempt}
            box={box}
            quest={quest}
            seed={attempt + index * 7}
            locked={Boolean(result)}
            onAnswer={answer}
          />
        </div>

        <div aria-live="polite">
          {result === "right" && (
            <div className="dh-feedback is-right">
              <strong>
                Chính xác! {earned && <Stars count={earned} size={16} />}
              </strong>
              <p>{box.explain}</p>
            </div>
          )}
          {(result === "wrong" || result === "timeout") && (
            <div className="dh-feedback is-wrong">
              <strong>
                {result === "timeout"
                  ? "Hết giờ rồi!"
                  : "Phương án ấy chưa phù hợp."}
              </strong>
              {attempt >= 2 ? (
                <p>{box.explain} Hãy đọc lời giải rồi thử lại nhé.</p>
              ) : (
                <p>Đừng lo, em sẽ có một gợi ý trước khi thử lại.</p>
              )}
            </div>
          )}
        </div>

        <div className="dh-row dh-box-actions">
          {result === "right" && (
            <button
              type="button"
              className="dh-btn dh-btn-gold"
              onClick={onClose}
              autoFocus
            >
              {review ? "Đóng" : "Tiếp tục hành trình"}
            </button>
          )}
          {(result === "wrong" || result === "timeout") && (
            <>
              <button
                type="button"
                className="dh-btn dh-btn-gold"
                onClick={retry}
                autoFocus
              >
                <RotateCcw size={18} aria-hidden="true" /> Thử lại
              </button>
              {attempt >= 2 && (
                <Link
                  className="dh-btn dh-btn-ghost"
                  to={`/hanh-trinh/${quest.reelId}`}
                >
                  <Film size={18} aria-hidden="true" /> Xem lại phim
                </Link>
              )}
            </>
          )}
        </div>
        <DramatizedNote />
      </div>
    </div>
  );
}

function BoxQuestion({ box, quest, seed, locked, onAnswer }) {
  if (box.type === "timeline")
    return (
      <TimelineQuestion
        box={box}
        seed={seed}
        locked={locked}
        onAnswer={onAnswer}
      />
    );
  if (box.type === "place")
    return (
      <PlaceQuestion
        box={box}
        quest={quest}
        locked={locked}
        onAnswer={onAnswer}
      />
    );
  if (box.type === "decode")
    return (
      <DecodeQuestion
        box={box}
        seed={seed}
        locked={locked}
        onAnswer={onAnswer}
      />
    );
  return (
    <ChoiceQuestion box={box} seed={seed} locked={locked} onAnswer={onAnswer} />
  );
}

function ChoiceQuestion({ box, seed, locked, onAnswer }) {
  // Mỗi lần thử lại, thứ tự đáp án được xáo để tránh học thuộc vị trí.
  const order = useMemo(
    () =>
      shuffle(
        box.options.map((_, i) => i),
        seed,
      ),
    [box, seed],
  );
  const [picked, setPicked] = useState(null);
  return (
    <div className="dh-options">
      {order.map((optionIndex, position) => {
        const state = !locked
          ? ""
          : optionIndex === box.answer && picked === box.answer
            ? "is-right"
            : optionIndex === picked
              ? "is-wrong"
              : "";
        return (
          <button
            key={optionIndex}
            type="button"
            className={`dh-option ${state}`}
            disabled={locked}
            onClick={() => {
              setPicked(optionIndex);
              onAnswer(optionIndex === box.answer);
            }}
          >
            <span className="dh-option-letter">
              {String.fromCharCode(65 + position)}
            </span>
            {box.options[optionIndex]}
          </button>
        );
      })}
    </div>
  );
}

function TimelineQuestion({ box, seed, locked, onAnswer }) {
  const [order, setOrder] = useState(() => {
    const indices = box.items.map((_, i) => i);
    let attempt = shuffle(indices, seed);
    if (attempt.every((value, i) => value === i))
      attempt = [...attempt].reverse();
    return attempt;
  });
  const listRef = useRef(null);

  function move(position, step) {
    const target = position + step;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[position], next[target]] = [next[target], next[position]];
    setOrder(next);
    requestAnimationFrame(() => {
      listRef.current
        ?.querySelectorAll("li")
        [target]?.querySelector(step < 0 ? ".is-up" : ".is-down")
        ?.focus();
    });
  }

  return (
    <>
      <ol className="dh-sort" ref={listRef}>
        {order.map((itemIndex, position) => (
          <li key={itemIndex}>
            <span className="dh-sort-n">{position + 1}</span>
            <span className="dh-sort-text">{box.items[itemIndex]}</span>
            <button
              type="button"
              className="dh-icon-btn is-up"
              disabled={locked || position === 0}
              onClick={() => move(position, -1)}
              aria-label={`Đưa “${box.items[itemIndex]}” lên trước`}
            >
              <ArrowUp size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="dh-icon-btn is-down"
              disabled={locked || position === order.length - 1}
              onClick={() => move(position, 1)}
              aria-label={`Đưa “${box.items[itemIndex]}” ra sau`}
            >
              <ArrowDown size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="dh-btn dh-btn-blue"
        disabled={locked}
        onClick={() => onAnswer(order.every((value, i) => value === i))}
      >
        Kiểm tra thứ tự
      </button>
    </>
  );
}

function PlaceQuestion({ box, quest, locked, onAnswer }) {
  const [picked, setPicked] = useState(null);
  const route = quest.map.route;
  return (
    <div className="dh-place-map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline
          points={route.map((stop) => `${stop.x},${stop.y}`).join(" ")}
        />
      </svg>
      {route.map((stop, i) => {
        const start = i === 0;
        const state =
          locked && picked === stop.id
            ? stop.id === box.target
              ? "is-right"
              : "is-wrong"
            : "";
        return (
          <button
            key={stop.id}
            type="button"
            className={`dh-place-dot ${state}`}
            style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
            disabled={locked || start}
            onClick={() => {
              setPicked(stop.id);
              onAnswer(stop.id === box.target);
            }}
            aria-label={
              start ? `Điểm xuất phát: ${stop.label}` : `Vị trí số ${i}`
            }
          >
            {start ? stop.label : i}
          </button>
        );
      })}
    </div>
  );
}

function DecodeQuestion({ box, seed, locked, onAnswer }) {
  const effects = useMemo(
    () =>
      shuffle(
        box.pairs.map((pair) => pair.effect),
        seed + 3,
      ),
    [box, seed],
  );
  const [choice, setChoice] = useState(() => box.pairs.map(() => ""));
  const ready = choice.every(Boolean);
  return (
    <>
      <ul className="dh-decode">
        {box.pairs.map((pair, i) => (
          <li key={pair.cause}>
            <label htmlFor={`dh-decode-${i}`}>{pair.cause}</label>
            <select
              id={`dh-decode-${i}`}
              value={choice[i]}
              disabled={locked}
              onChange={(event) =>
                setChoice((current) =>
                  current.map((value, j) =>
                    j === i ? event.target.value : value,
                  ),
                )
              }
            >
              <option value="">Chọn kết quả…</option>
              {effects.map((effect) => (
                <option key={effect} value={effect}>
                  {effect}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="dh-btn dh-btn-blue"
        disabled={locked || !ready}
        onClick={() =>
          onAnswer(box.pairs.every((pair, i) => choice[i] === pair.effect))
        }
      >
        Kiểm tra
      </button>
    </>
  );
}
