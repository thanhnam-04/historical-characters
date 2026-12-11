import { useEffect, useRef, useState } from "react";
import {
  Check,
  CircleCheck,
  Eye,
  EyeOff,
  FlaskConical,
  Lightbulb,
  MapPin,
  Printer,
  RotateCcw,
  Waves,
} from "lucide-react";
import { heroById } from "../data/heroes.js";
import { missionById, missions, plannedMissions } from "../data/missions.js";
import {
  DramatizedNote,
  EvidenceTag,
  HeroEmblem,
  HeroSpeech,
  PageHead,
} from "../components/common.jsx";
import BachDangMap, { isOnBank } from "../components/BachDangMap.jsx";
import { Link } from "../router.jsx";
import { resetProgress, updateProgress, useProgress } from "../progress.js";
import NotFoundPage from "./NotFoundPage.jsx";

const MIN_DEFENSE = 30;
const blank = {
  team: "",
  step: 0,
  lowTide: false,
  showStakes: false,
  markers: [],
  note: "",
  evidence: [],
  evidenceChecked: false,
  plan: {},
  defenseEvidence: [],
  planChecked: false,
  defense: "",
  finishedAt: null,
};

export function MissionListPage() {
  const progress = useProgress();
  return (
    <>
      <PageHead kicker="Hero Mission Lab" title="Phòng thí nghiệm Sử Việt">
        <p className="dh-lead">
          Thực hiện một dự án khám phá lịch sử: nghiên cứu bản đồ, chọn chứng
          cứ, xây dựng phương án và tạo ra một sản phẩm có thể trình bày trước
          cả lớp.
        </p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <ul className="dh-card-list">
            {missions.map((mission) => {
              const hero = heroById(mission.heroId);
              const state = progress.missions[mission.id];
              return (
                <li key={mission.id}>
                  <Link
                    className="dh-quest-card"
                    to={`/du-an/${mission.id}`}
                    style={{ "--hero": hero.color }}
                  >
                    <HeroEmblem hero={hero} />
                    <div>
                      <small>
                        {mission.code} · {hero.name}
                      </small>
                      <strong>{mission.title}</strong>
                      <span>
                        {mission.grades} · {mission.duration} ·{" "}
                        {mission.steps.length} bước
                      </span>
                      {state?.finishedAt ? (
                        <span className="dh-done">
                          <CircleCheck size={16} aria-hidden="true" /> Đã có báo
                          cáo
                        </span>
                      ) : (
                        state && (
                          <span className="dh-done">
                            Đang làm: bước {state.step + 1}
                          </span>
                        )
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <h2 className="dh-h2">Nhiệm vụ đang biên soạn</h2>
          <ul className="dh-upcoming">
            {plannedMissions.map((item) => {
              const hero = heroById(item.heroId);
              return (
                <li key={item.heroId}>
                  <HeroEmblem hero={hero} size="sm" />
                  <div>
                    <strong>{item.title}</strong>
                    <span>{hero.name}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}

export function MissionLabPage({ id }) {
  const mission = missionById(id);
  if (!mission) return <NotFoundPage />;
  return <MissionLab key={mission.id} mission={mission} />;
}

function MissionLab({ mission }) {
  const hero = heroById(mission.heroId);
  const progress = useProgress();
  const saved = progress.missions[mission.id];
  const state = { ...blank, ...saved };
  const set = (patch) =>
    updateProgress("missions", mission.id, (current) => ({
      ...blank,
      ...current,
      ...patch,
    }));
  const step = mission.steps[state.step];
  // Khi đổi bước, nút vừa bấm biến mất: chuyển tiêu điểm tới tiêu đề bước mới
  // để người dùng bàn phím và trình đọc màn hình không bị lạc.
  const stepHeading = useRef(null);
  const focusStep = useRef(false);
  useEffect(() => {
    if (!focusStep.current) return;
    focusStep.current = false;
    stepHeading.current?.focus({ preventScroll: true });
  }, [state.step]);

  const goTo = (index, patch = {}) => {
    focusStep.current = true;
    set({ ...patch, step: index });
    window.scrollTo({ top: 0 });
  };

  const mapTasks = [
    { done: state.lowTide, label: "Chuyển sang trạng thái nước rút" },
    { done: state.showStakes, label: "Bật hiển thị bãi cọc" },
    {
      done: state.markers.length >= 2,
      label: "Đặt ít nhất 2 vị trí phục binh trên bờ sông",
    },
  ];
  const selectedEvidence = mission.evidence.filter((item) =>
    state.evidence.includes(item.id),
  );
  const planCorrect = mission.plan.every(
    (question) => state.plan[question.id] === question.answer,
  );
  const canNext = [
    state.team.trim().length > 0,
    mapTasks.every((task) => task.done),
    state.evidence.length >= 2 && state.evidenceChecked,
    state.planChecked && planCorrect && state.defenseEvidence.length > 0,
    state.defense.trim().length >= MIN_DEFENSE,
    true,
  ][state.step];

  function placeMarker(point) {
    if (!isOnBank(point.y, state.lowTide)) return;
    if (state.markers.length >= 3) return;
    set({ markers: [...state.markers, point] });
  }

  return (
    <>
      <PageHead
        back={{ to: "/du-an", label: "Phòng thí nghiệm" }}
        kicker={`${mission.code} · ${hero.name} · ${mission.grades}`}
        title={mission.title}
        accent={hero.color}
      >
        <p className="dh-lead">Nhiệm vụ: {mission.task}</p>
      </PageHead>
      <section className="dh-section dh-section-tight">
        <div className="dh-container">
          <ol className="dh-stepper" aria-label="Các bước nhiệm vụ">
            {mission.steps.map((item, i) => {
              const reachable =
                i <= state.step || (saved?.finishedAt && i <= 5);
              return (
                <li
                  key={item.id}
                  className={
                    i < state.step
                      ? "is-done"
                      : i === state.step
                        ? "is-current"
                        : ""
                  }
                  aria-current={i === state.step ? "step" : undefined}
                >
                  <button
                    type="button"
                    disabled={!reachable}
                    onClick={() => goTo(i)}
                  >
                    <span>
                      {i < state.step ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        i + 1
                      )}
                    </span>
                    {item.label} <small>{item.minutes}′</small>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="dh-panel dh-lab">
            <p className="dh-kicker" ref={stepHeading} tabIndex={-1}>
              Bước {state.step + 1}. {step.label} · khoảng {step.minutes} phút
            </p>

            {step.id === "briefing" && (
              <>
                <HeroSpeech hero={hero}>{mission.briefing}</HeroSpeech>
                <DramatizedNote />
                <dl className="dh-facts">
                  <div>
                    <dt>Tình huống</dt>
                    <dd>{mission.situation}</dd>
                  </div>
                  <div>
                    <dt>Sản phẩm cuối</dt>
                    <dd>{mission.product}</dd>
                  </div>
                </dl>
                <label className="dh-label" htmlFor="dh-team">
                  Tên đội của em
                </label>
                <input
                  id="dh-team"
                  className="dh-input"
                  value={state.team}
                  maxLength={40}
                  placeholder="Ví dụ: Đội Bạch Đằng"
                  onChange={(event) => set({ team: event.target.value })}
                />
              </>
            )}

            {step.id === "map" && (
              <div className="dh-lab-map">
                <div>
                  <BachDangMap
                    lowTide={state.lowTide}
                    showStakes={state.showStakes}
                    markers={state.markers}
                    onPlace={placeMarker}
                    onRemove={(index) =>
                      set({
                        markers: state.markers.filter((_, i) => i !== index),
                      })
                    }
                  />
                  <p className="dh-muted">
                    Sơ đồ minh họa cơ chế chiến thuật, không phải bản đồ khảo cổ
                    xác định chính xác vị trí bãi cọc năm 938. Chạm lên bờ sông
                    để đặt phục binh (tối đa 3), chạm lại vào dấu để xóa.
                  </p>
                </div>
                <div className="dh-lab-tools">
                  <div
                    className="dh-segment"
                    role="group"
                    aria-label="Trạng thái thủy triều"
                  >
                    <button
                      type="button"
                      aria-pressed={!state.lowTide}
                      onClick={() => set({ lowTide: false })}
                    >
                      <Waves size={16} aria-hidden="true" /> Nước lên
                    </button>
                    <button
                      type="button"
                      aria-pressed={state.lowTide}
                      onClick={() => set({ lowTide: true })}
                    >
                      Nước rút
                    </button>
                  </div>
                  <button
                    type="button"
                    className="dh-btn dh-btn-ghost dh-btn-sm"
                    aria-pressed={state.showStakes}
                    onClick={() => set({ showStakes: !state.showStakes })}
                  >
                    {state.showStakes ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                    {state.showStakes ? "Ẩn bãi cọc" : "Hiển thị bãi cọc"}
                  </button>
                  <div className="dh-row">
                    <button
                      type="button"
                      className="dh-btn dh-btn-ghost dh-btn-sm"
                      disabled={state.markers.length >= 3}
                      onClick={() =>
                        set({
                          markers: [
                            ...state.markers,
                            { x: 200 + state.markers.length * 120, y: 70 },
                          ],
                        })
                      }
                    >
                      <MapPin size={16} aria-hidden="true" /> Phục binh bờ bắc
                    </button>
                    <button
                      type="button"
                      className="dh-btn dh-btn-ghost dh-btn-sm"
                      disabled={state.markers.length >= 3}
                      onClick={() =>
                        set({
                          markers: [
                            ...state.markers,
                            { x: 220 + state.markers.length * 120, y: 300 },
                          ],
                        })
                      }
                    >
                      <MapPin size={16} aria-hidden="true" /> Phục binh bờ nam
                    </button>
                  </div>
                  <h3 className="dh-h3">Việc cần làm</h3>
                  <ul className="dh-tasks">
                    {mapTasks.map((task) => (
                      <li
                        key={task.label}
                        className={task.done ? "is-done" : ""}
                      >
                        <span aria-hidden="true">
                          {task.done ? <Check size={14} /> : ""}
                        </span>
                        {task.label}
                        <span className="dh-sr-only">
                          {task.done ? " (đã xong)" : " (chưa xong)"}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <label className="dh-label" htmlFor="dh-note">
                    Em quan sát thấy gì khi nước rút?
                  </label>
                  <textarea
                    id="dh-note"
                    rows={3}
                    value={state.note}
                    onChange={(event) => set({ note: event.target.value })}
                    placeholder="Ví dụ: Khi nước rút, thuyền giặc…"
                  />
                </div>
              </div>
            )}

            {step.id === "evidence" && (
              <>
                <p>
                  Chọn những thẻ chứng cứ giúp giải thích kế hoạch của Ngô Quyền
                  (ít nhất 2 thẻ), rồi bấm “Kiểm tra nguồn”.
                </p>
                <ul className="dh-evidence-grid">
                  {mission.evidence.map((item) => {
                    const chosen = state.evidence.includes(item.id);
                    return (
                      <li
                        key={item.id}
                        className={`dh-evidence-card${chosen ? " is-chosen" : ""}`}
                      >
                        <label>
                          <input
                            type="checkbox"
                            checked={chosen}
                            onChange={() =>
                              set({
                                evidence: chosen
                                  ? state.evidence.filter(
                                      (value) => value !== item.id,
                                    )
                                  : [...state.evidence, item.id],
                                evidenceChecked: false,
                              })
                            }
                          />
                          <span className="dh-evidence-code">{item.id}</span>
                          <strong>{item.title}</strong>
                        </label>
                        <p className="dh-evidence-kind">
                          {item.kind} <EvidenceTag status={item.status} />
                        </p>
                        <p>{item.text}</p>
                        {state.evidenceChecked && chosen && !item.useful && (
                          <p className="dh-feedback is-wrong">{item.lesson}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="dh-row">
                  <button
                    type="button"
                    className="dh-btn dh-btn-blue"
                    disabled={state.evidence.length < 2}
                    onClick={() => set({ evidenceChecked: true })}
                  >
                    Kiểm tra nguồn
                  </button>
                  <HintButton
                    hero={hero}
                    text="Ta đã dựa vào sông nước để đánh giặc. Chứng cứ nào nói về dòng nước, về bãi cọc và về những gì sử sách đã ghi?"
                  />
                </div>
                {state.evidenceChecked && (
                  <p
                    className={`dh-feedback ${selectedEvidence.every((item) => item.useful) ? "is-right" : "is-wrong"}`}
                    aria-live="polite"
                  >
                    {selectedEvidence.every((item) => item.useful)
                      ? "Các chứng cứ em chọn đều có nguồn và liên quan trực tiếp đến kế hoạch."
                      : "Có một thẻ chưa phải chứng cứ đáng tin. Em có thể bỏ chọn thẻ đó."}
                  </p>
                )}
              </>
            )}

            {step.id === "plan" && (
              <>
                {mission.plan.map((question, qi) => (
                  <fieldset key={question.id} className="dh-fieldset">
                    <legend>
                      {qi + 1}. {question.question}
                    </legend>
                    {question.options.map((label, oi) => {
                      const checked = state.plan[question.id] === oi;
                      const verdict =
                        state.planChecked && checked
                          ? oi === question.answer
                            ? "is-right"
                            : "is-wrong"
                          : "";
                      return (
                        <label key={label} className={`dh-radio ${verdict}`}>
                          <input
                            type="radio"
                            name={question.id}
                            checked={checked}
                            onChange={() =>
                              set({
                                plan: { ...state.plan, [question.id]: oi },
                                planChecked: false,
                              })
                            }
                          />
                          <span>{label}</span>
                        </label>
                      );
                    })}
                    {state.planChecked && (
                      <p className="dh-muted">{question.feedback}</p>
                    )}
                  </fieldset>
                ))}
                <fieldset className="dh-fieldset">
                  <legend>
                    {mission.plan.length + 1}. Chọn chứng cứ để bảo vệ phương án
                  </legend>
                  {selectedEvidence.map((item) => (
                    <label key={item.id} className="dh-radio">
                      <input
                        type="checkbox"
                        checked={state.defenseEvidence.includes(item.id)}
                        onChange={() =>
                          set({
                            defenseEvidence: state.defenseEvidence.includes(
                              item.id,
                            )
                              ? state.defenseEvidence.filter(
                                  (value) => value !== item.id,
                                )
                              : [...state.defenseEvidence, item.id],
                          })
                        }
                      />
                      <span>
                        {item.id} – {item.title}
                      </span>
                    </label>
                  ))}
                </fieldset>
                <button
                  type="button"
                  className="dh-btn dh-btn-blue"
                  disabled={
                    Object.keys(state.plan).length < mission.plan.length
                  }
                  onClick={() => set({ planChecked: true })}
                >
                  Kiểm tra phương án
                </button>
                {state.planChecked && (
                  <p
                    className={`dh-feedback ${planCorrect ? "is-right" : "is-wrong"}`}
                    aria-live="polite"
                  >
                    {planCorrect
                      ? "Phương án phù hợp với cách giải thích phổ biến về chiến thuật Bạch Đằng: tận dụng thủy triều, chướng ngại và lực lượng phục kích."
                      : "Một số lựa chọn chưa phù hợp. Đọc lời giải dưới mỗi câu, chỉnh lại rồi kiểm tra lần nữa nhé."}
                  </p>
                )}
              </>
            )}

            {step.id === "defense" && (
              <>
                <HeroSpeech hero={hero}>{mission.defenseQuestion}</HeroSpeech>
                <DramatizedNote />
                <label className="dh-label" htmlFor="dh-defense">
                  Bản thuyết minh chiến lược của {state.team || "đội em"}
                </label>
                <textarea
                  id="dh-defense"
                  rows={6}
                  value={state.defense}
                  onChange={(event) => set({ defense: event.target.value })}
                  placeholder="Vì nếu địch nhận ra bãi cọc từ trước thì… Theo chứng cứ E02…"
                />
                <p className="dh-muted">
                  {state.defense.trim().length < MIN_DEFENSE
                    ? `Viết thêm ít nhất ${MIN_DEFENSE - state.defense.trim().length} ký tự. Hãy nhắc đến hai chứng cứ đã chọn.`
                    : "Bản thuyết minh đã sẵn sàng để trình bày."}
                </p>
              </>
            )}

            {step.id === "report" && (
              <MissionReport mission={mission} hero={hero} state={state} />
            )}

            <div className="dh-row dh-lab-nav">
              {state.step > 0 && (
                <button
                  type="button"
                  className="dh-btn dh-btn-ghost"
                  onClick={() => goTo(state.step - 1)}
                >
                  Quay lại
                </button>
              )}
              {state.step < mission.steps.length - 1 ? (
                <button
                  type="button"
                  className="dh-btn dh-btn-gold"
                  disabled={!canNext}
                  onClick={() => {
                    if (state.step === mission.steps.length - 2)
                      goTo(state.step + 1, { finishedAt: Date.now() });
                    else goTo(state.step + 1);
                  }}
                >
                  {state.step === mission.steps.length - 2
                    ? "Nộp sản phẩm"
                    : "Bước tiếp theo"}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="dh-btn dh-btn-gold"
                    onClick={() => window.print()}
                  >
                    <Printer size={18} aria-hidden="true" /> In báo cáo
                  </button>
                  <button
                    type="button"
                    className="dh-btn dh-btn-ghost"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Làm lại nhiệm vụ từ đầu? Báo cáo hiện tại sẽ bị xóa.",
                        )
                      )
                        resetProgress("missions", mission.id);
                    }}
                  >
                    <RotateCcw size={18} aria-hidden="true" /> Làm lại
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function HintButton({ hero, text }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="dh-btn dh-btn-ghost"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Lightbulb size={18} aria-hidden="true" /> Hỏi {hero.name}
      </button>
      {open && (
        <div className="dh-hint-pop">
          <HeroSpeech hero={hero}>{text}</HeroSpeech>
        </div>
      )}
    </>
  );
}

function MissionReport({ mission, hero, state }) {
  const evidence = mission.evidence.filter((item) =>
    state.defenseEvidence.includes(item.id),
  );
  return (
    <article className="dh-report">
      <header>
        <FlaskConical size={28} aria-hidden="true" />
        <div>
          <p className="dh-kicker">Hero Mission Report</p>
          <h2>{mission.title}</h2>
          <p>
            {state.team} · {hero.name} ·{" "}
            {state.finishedAt
              ? new Date(state.finishedAt).toLocaleDateString("vi-VN")
              : ""}
          </p>
        </div>
      </header>
      <section>
        <h3>1. Bản đồ chiến dịch</h3>
        <BachDangMap lowTide showStakes markers={state.markers} readOnly />
        {state.note && <p>Quan sát của đội: {state.note}</p>}
      </section>
      <section>
        <h3>2. Phương án</h3>
        <ul>
          {mission.plan.map((question) => (
            <li key={question.id}>
              {question.question}{" "}
              <b>{question.options[state.plan[question.id]] ?? "Chưa chọn"}</b>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>3. Chứng cứ sử dụng</h3>
        <ul>
          {evidence.map((item) => (
            <li key={item.id}>
              <b>{item.id}</b> {item.title} – {item.kind}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>4. Thuyết minh chiến lược</h3>
        <p className="dh-report-text">{state.defense}</p>
      </section>
      <section>
        <h3>5. Nhận xét của giáo viên</h3>
        <ul className="dh-rubric">
          {mission.rubric.map((item) => (
            <li key={item.label}>
              <span>{item.label}</span>
              <b>…/{item.points}</b>
            </li>
          ))}
        </ul>
        <p className="dh-muted">
          Với những chi tiết sử học chưa thống nhất, hãy chấp nhận cách lý giải
          có căn cứ.
        </p>
      </section>
    </article>
  );
}
