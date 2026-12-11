import { useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  Printer,
  RotateCcw,
  ScrollText,
  TriangleAlert,
} from "lucide-react";
import { heroById } from "../data/heroes.js";
import {
  challengeById,
  challengeRubric,
  challenges,
} from "../data/challenges.js";
import {
  DramatizedNote,
  HeroEmblem,
  HeroSpeech,
  Meter,
  PageHead,
} from "../components/common.jsx";
import { Link } from "../router.jsx";
import { updateProgress, useProgress } from "../progress.js";
import NotFoundPage from "./NotFoundPage.jsx";
import { seedFrom, shuffle } from "../shuffle.js";

const MIN_REASON = 15;
const STAGES = [
  "Nhận nhiệm vụ",
  "Thu thập thông tin",
  "Ra quyết định",
  "Phản biện",
  "Đối chiếu lịch sử",
];

function maxima(challenge) {
  return Object.fromEntries(
    challenge.metrics.map((metric) => [
      metric.id,
      challenge.rounds.reduce(
        (sum, round) =>
          sum +
          Math.max(
            ...round.options.map((option) => option.effects[metric.id] || 0),
          ),
        0,
      ),
    ]),
  );
}

function totals(challenge, picks) {
  const result = Object.fromEntries(
    challenge.metrics.map((metric) => [metric.id, 0]),
  );
  picks.forEach((pick, round) => {
    const option = challenge.rounds[round].options.find(
      (item) => item.id === pick.option,
    );
    Object.entries(option?.effects || {}).forEach(([key, value]) => {
      result[key] += value;
    });
  });
  return result;
}

export function ChallengeListPage() {
  const progress = useProgress();
  return (
    <>
      <PageHead kicker="Hero Challenge" title="Em làm Quân sư">
        <p className="dh-lead">
          Nhập vai người tham mưu trong một tình huống lịch sử: phân tích bối
          cảnh, chọn phương án, bảo vệ lập luận rồi đối chiếu với những gì lịch
          sử đã ghi lại.
        </p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <ul className="dh-card-list">
            {challenges.map((challenge) => {
              const hero = heroById(challenge.heroId);
              const record = progress.challenges[challenge.id];
              return (
                <li key={challenge.id}>
                  <Link
                    className="dh-quest-card"
                    to={`/quan-su/${challenge.id}`}
                    style={{ "--hero": hero.color }}
                  >
                    <HeroEmblem hero={hero} />
                    <div>
                      <small>{hero.name}</small>
                      <strong>{challenge.title}</strong>
                      <span>
                        {challenge.rounds.length} vòng quyết định ·{" "}
                        {challenge.duration}
                      </span>
                      {record && (
                        <span className="dh-done">
                          <Award size={16} aria-hidden="true" /> Đã có hồ sơ
                          quyết định
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="dh-note">
            <b>
              Hero Quest kiểm tra em biết gì; Em làm Quân sư kiểm tra em suy
              nghĩ và lý giải thế nào.
            </b>{" "}
            Chỉ số trong trò chơi là tham số minh họa do người thiết kế đặt ra,
            không phải số liệu lịch sử. Các tình huống giả định chỉ để học tập.
          </div>
        </div>
      </section>
    </>
  );
}

export function ChallengePlayPage({ id }) {
  const challenge = challengeById(id);
  if (!challenge) return <NotFoundPage />;
  return <ChallengeGame key={challenge.id} challenge={challenge} />;
}

function Stepper({ stage }) {
  return (
    <ol className="dh-stepper" aria-label="Các giai đoạn">
      {STAGES.map((label, i) => (
        <li
          key={label}
          className={i < stage ? "is-done" : i === stage ? "is-current" : ""}
          aria-current={i === stage ? "step" : undefined}
        >
          <span>
            {i < stage ? <Check size={14} aria-hidden="true" /> : i + 1}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}

function ChallengeGame({ challenge }) {
  const hero = heroById(challenge.heroId);
  const max = maxima(challenge);
  const [phase, setPhase] = useState("brief"); // brief | info | decide | reflect | history
  const [round, setRound] = useState(0);
  const [picks, setPicks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState("");
  const [reply, setReply] = useState("");
  const current = challenge.rounds[round];
  const option = current?.options.find((item) => item.id === selected);
  // Phương án đúng với lịch sử không được luôn nằm ở vị trí A.
  const shownOptions = current
    ? shuffle(current.options, seedFrom(`${challenge.id}:${round}`))
    : [];
  const stage = { brief: 0, info: 1, decide: 2, reflect: 3, history: 4 }[phase];

  function submit() {
    setPicks((list) => [
      ...list.slice(0, round),
      { option: selected, reason: reason.trim(), reply: "" },
    ]);
    setPhase("reflect");
  }

  function nextRound() {
    const finalPicks = picks.map((pick, i) =>
      i === round ? { ...pick, reply: reply.trim() } : pick,
    );
    setPicks(finalPicks);
    setReply("");
    setReason("");
    setSelected(null);
    if (round + 1 < challenge.rounds.length) {
      setRound(round + 1);
      setPhase("info");
      return;
    }
    const matches = finalPicks.filter(
      (pick, i) =>
        challenge.rounds[i].options.find((item) => item.id === pick.option)
          ?.historical,
    ).length;
    updateProgress("challenges", challenge.id, {
      completedAt: Date.now(),
      picks: finalPicks,
      matches,
    });
    setPhase("history");
  }

  function restart() {
    setPhase("brief");
    setRound(0);
    setPicks([]);
    setSelected(null);
    setReason("");
    setReply("");
  }

  const score = totals(challenge, picks);

  return (
    <>
      <PageHead
        back={{ to: "/quan-su", label: "Em làm Quân sư" }}
        kicker={`${hero.name} · ${challenge.duration}`}
        title={challenge.title}
        accent={hero.color}
      />
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <Stepper stage={stage} />

          {phase === "brief" && (
            <div className="dh-panel dh-challenge-brief">
              <HeroSpeech hero={hero}>{challenge.briefing}</HeroSpeech>
              <DramatizedNote />
              <dl className="dh-facts">
                <div>
                  <dt>Bối cảnh</dt>
                  <dd>{challenge.context}</dd>
                </div>
                <div>
                  <dt>Vai trò của em</dt>
                  <dd>{challenge.role}</dd>
                </div>
                <div>
                  <dt>Mục tiêu</dt>
                  <dd>
                    Đưa ra quyết định có căn cứ, giải thích lợi ích và rủi ro,
                    rồi so sánh với diễn biến lịch sử.
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                className="dh-btn dh-btn-gold dh-btn-lg"
                onClick={() => setPhase("info")}
              >
                <ScrollText size={20} aria-hidden="true" /> Nhận nhiệm vụ
              </button>
            </div>
          )}

          {(phase === "info" || phase === "decide" || phase === "reflect") && (
            <div className="dh-challenge">
              <aside className="dh-rounds" aria-label="Các vòng quyết định">
                {challenge.rounds.map((item, i) => (
                  <div
                    key={item.title}
                    className={
                      i < round ? "is-done" : i === round ? "is-current" : ""
                    }
                  >
                    <small>Vòng {i + 1}</small>
                    <strong>{item.title}</strong>
                    <span>{item.skill}</span>
                  </div>
                ))}
              </aside>

              <div className="dh-panel">
                <p className="dh-kicker">
                  Vòng {round + 1}/{challenge.rounds.length} · {current.skill}
                </p>
                <h2>{current.title}</h2>

                {phase === "info" && (
                  <>
                    <h3 className="dh-h3">Thông tin em được biết</h3>
                    <ul className="dh-fact-list">
                      {current.facts.map((fact) => (
                        <li key={fact}>
                          <BookOpen size={18} aria-hidden="true" /> {fact}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="dh-btn dh-btn-gold"
                      onClick={() => setPhase("decide")}
                    >
                      Xem các phương án
                    </button>
                  </>
                )}

                {phase === "decide" && (
                  <>
                    <div
                      className="dh-decisions"
                      role="radiogroup"
                      aria-label="Chọn phương án"
                    >
                      {shownOptions.map((item, i) => (
                        <button
                          key={item.id}
                          type="button"
                          role="radio"
                          aria-checked={selected === item.id}
                          className={`dh-decision dh-decision-${i}`}
                          onClick={() => setSelected(item.id)}
                        >
                          <span className="dh-option-letter">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span>
                            <strong>{item.label}</strong>
                            <small>{item.desc}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                    {option && (
                      <div className="dh-analysis">
                        <h3 className="dh-h3">Phân tích phương án đã chọn</h3>
                        <div className="dh-meters">
                          {challenge.metrics.map((metric) => (
                            <Meter
                              key={metric.id}
                              label={metric.label}
                              value={option.effects[metric.id] || 0}
                              max={3}
                            />
                          ))}
                        </div>
                        <p className="dh-risk">
                          <TriangleAlert size={18} aria-hidden="true" /> Rủi ro:{" "}
                          {option.risk}
                        </p>
                        <label className="dh-label" htmlFor="dh-reason">
                          Con hãy giải thích vì sao chọn phương án này
                        </label>
                        <textarea
                          id="dh-reason"
                          rows={3}
                          value={reason}
                          onChange={(event) => setReason(event.target.value)}
                          placeholder="Ví dụ: Con chọn phương án này vì…"
                          aria-describedby="dh-reason-help"
                        />
                        <p id="dh-reason-help" className="dh-muted">
                          {reason.trim().length < MIN_REASON
                            ? `Viết thêm ít nhất ${MIN_REASON - reason.trim().length} ký tự nữa.`
                            : "Lập luận đã sẵn sàng."}
                        </p>
                        <div className="dh-row">
                          <button
                            type="button"
                            className="dh-btn dh-btn-gold"
                            disabled={reason.trim().length < MIN_REASON}
                            onClick={submit}
                          >
                            Trình phương án lên {hero.name}
                          </button>
                          <button
                            type="button"
                            className="dh-btn dh-btn-ghost"
                            onClick={() => setSelected(null)}
                          >
                            Chọn phương án khác
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {phase === "reflect" && option && (
                  <>
                    <p className="dh-picked">
                      Em đã chọn: <b>{option.label}</b>
                    </p>
                    <HeroSpeech hero={hero}>{option.reflect}</HeroSpeech>
                    <DramatizedNote>
                      Câu hỏi phản biện được biên soạn sẵn. Kết quả trò chơi
                      không do AI quyết định.
                    </DramatizedNote>
                    <label className="dh-label" htmlFor="dh-reply">
                      Câu trả lời của em (không bắt buộc)
                    </label>
                    <textarea
                      id="dh-reply"
                      rows={3}
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                    />
                    <button
                      type="button"
                      className="dh-btn dh-btn-gold"
                      onClick={nextRound}
                    >
                      {round + 1 < challenge.rounds.length
                        ? "Sang vòng tiếp theo"
                        : "Đối chiếu với lịch sử"}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {phase === "history" && (
            <div className="dh-record">
              <div className="dh-panel">
                <p className="dh-kicker">Đối chiếu lịch sử</p>
                <h2>Lịch sử đã ghi lại điều gì?</h2>
                <p className="dh-history">{challenge.history}</p>
                <ol className="dh-compare">
                  {challenge.rounds.map((item, i) => {
                    const pick = item.options.find(
                      (entry) => entry.id === picks[i]?.option,
                    );
                    const real = item.options.find((entry) => entry.historical);
                    const same = pick?.id === real?.id;
                    return (
                      <li key={item.title} className={same ? "is-same" : ""}>
                        <strong>
                          Vòng {i + 1}. {item.title}
                        </strong>
                        <span>
                          Em chọn: <b>{pick?.label}</b>
                        </span>
                        <span>
                          Lịch sử: <b>{real?.label}</b>{" "}
                          {same && (
                            <Check size={16} aria-label="Trùng với lịch sử" />
                          )}
                        </span>
                        {picks[i]?.reason && <q>{picks[i].reason}</q>}
                      </li>
                    );
                  })}
                </ol>
                <p className="dh-muted">
                  Khác với lịch sử không có nghĩa là sai: điều quan trọng là lập
                  luận của em có căn cứ và thấy được rủi ro.
                </p>
              </div>
              <aside className="dh-panel dh-record-side">
                <span className="dh-badge">
                  <Award size={36} aria-hidden="true" />
                </span>
                <h3>Huy hiệu tư duy: Quân sư trẻ</h3>
                <div className="dh-meters">
                  {challenge.metrics.map((metric) => (
                    <Meter
                      key={metric.id}
                      label={metric.label}
                      value={score[metric.id]}
                      max={max[metric.id]}
                    />
                  ))}
                </div>
                <h3 className="dh-h3">Thang đánh giá cho giáo viên</h3>
                <ul className="dh-rubric">
                  {challengeRubric.map((item) => (
                    <li key={item.label}>
                      <span>{item.label}</span>
                      <b>…/{item.points}</b>
                    </li>
                  ))}
                </ul>
                <div className="dh-row">
                  <button
                    type="button"
                    className="dh-btn dh-btn-gold dh-btn-sm"
                    onClick={() => window.print()}
                  >
                    <Printer size={16} aria-hidden="true" /> In hồ sơ quyết định
                  </button>
                  <button
                    type="button"
                    className="dh-btn dh-btn-ghost dh-btn-sm"
                    onClick={restart}
                  >
                    <RotateCcw size={16} aria-hidden="true" /> Chơi lại
                  </button>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
