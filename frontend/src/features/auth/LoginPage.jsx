import { useEffect, useState } from "react";
import {
  ArrowRight,
  LoaderCircle,
  BookOpen,
  MessageCircle,
  Headphones,
} from "lucide-react";
import { api, write } from "../../services/api.js";
export default function Login() {
  const [status, setStatus] = useState(null);
  const [tab, setTab] = useState("login");
  const [reset, setReset] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const token = new URLSearchParams(location.search).get("reset");
    if (token) {
      setReset(token);
      setTab("reset");
    }
    setLoading(true);
    setError("");
    api("auth/status", { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (data.mode !== "password")
          throw new Error("Máy chủ chưa trả về chế độ đăng nhập hợp lệ.");
        setStatus(data);
        if (data.setupRequired && data.mode === "password") setTab("setup");
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);
  async function submit(event) {
    event.preventDefault();
    if (busy || !status) return;
    const form = new FormData(event.currentTarget);
    if (tab !== "login" && form.get("password") !== form.get("confirm")) {
      setError("Hai mật khẩu chưa khớp.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await write(
        "auth/" + tab,
        {
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
          token: reset,
        },
        "",
      );
      if (tab === "reset") {
        setSuccess("Đã đặt mật khẩu. Bạn có thể đăng nhập ngay.");
        setReset("");
        setTab("login");
        history.replaceState(null, "", "/login");
      } else location.assign("/app");
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }
  function backToLogin() {
    setTab("login");
    setReset("");
    setError("");
    setSuccess("");
    history.replaceState(null, "", "/login");
  }
  return (
    <main className="login-shell student-login">
      <section className="login-story">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            Sử
          </span>
          <span>
            Lịch sử cùng bạn<small>Một câu hỏi, nhiều điều mới</small>
          </span>
        </a>
        <div className="login-welcome">
          <span className="discovery-tag">
            <BookOpen size={17} aria-hidden="true" /> Cùng học, cùng khám phá
          </span>
          <h1>
            Chuyện ngày xưa.
            <br />
            <span>Gần hơn bạn nghĩ.</span>
          </h1>
          <p>
            Gặp gỡ nhân vật lịch sử, nghe chuyện kể và tìm lời giải cho những
            điều bạn tò mò.
          </p>
          <div className="login-learning">
            <span>
              <MessageCircle size={17} aria-hidden="true" /> Hỏi điều bạn thích
            </span>
            <span>
              <Headphones size={17} aria-hidden="true" /> Nghe để hiểu hơn
            </span>
          </div>
        </div>
      </section>
      <section className="login-form-section">
        <div className="login-card">
          <span className="product-label">Hỏi đáp lịch sử</span>
          <h2>
            {tab === "setup"
              ? "Tạo quản trị viên đầu tiên"
              : tab === "register"
                ? "Tạo tài khoản"
                : tab === "reset"
                  ? "Đặt mật khẩu mới"
                  : "Chào bạn, cùng học nhé!"}
          </h2>
          <p>
            {tab === "setup"
              ? "Hoàn tất bước này để mở không gian admin và cấu hình AI."
              : tab === "reset"
                ? "Link do admin cấp có hiệu lực trong một giờ và chỉ dùng một lần."
                : tab === "register"
                  ? "Tạo tài khoản để đặt câu hỏi và lưu hội thoại."
                  : "Đăng nhập để bắt đầu hành trình khám phá lịch sử của riêng bạn."}
          </p>
          {loading ? (
            <div className="empty">
              <LoaderCircle className="spin" />
              Đang kết nối máy chủ…
            </div>
          ) : !status ? (
            <div className="empty" role="alert">
              <p>{error || "Chưa kết nối được máy chủ."}</p>
              <button className="btn" onClick={() => setRevision((n) => n + 1)}>
                Thử lại
              </button>
            </div>
          ) : (
            <>
              {status.registrationOpen && !["setup", "reset"].includes(tab) && (
                <div className="auth-tabs">
                  {["login", "register"].map((value) => (
                    <button
                      disabled={
                        busy ||
                        tab === "setup" ||
                        tab === "reset" ||
                        (value === "register" && !status.registrationOpen)
                      }
                      className={tab === value ? "active" : ""}
                      key={value}
                      onClick={() => {
                        setTab(value);
                        setError("");
                        setSuccess("");
                      }}
                    >
                      {value === "login" ? "Đăng nhập" : "Đăng ký"}
                    </button>
                  ))}
                </div>
              )}
              <form onSubmit={submit}>
                {["register", "setup"].includes(tab) && (
                  <label>
                    Tên hiển thị
                    <input
                      required
                      name="name"
                      autoComplete="name"
                      maxLength={80}
                      placeholder="Bạn muốn được gọi là gì?"
                    />
                  </label>
                )}
                {tab !== "reset" && (
                  <label>
                    Email
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="ban@example.com"
                    />
                  </label>
                )}
                <label>
                  {tab === "reset" ? "Mật khẩu mới" : "Mật khẩu"}
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={tab === "login" ? 1 : 12}
                    maxLength={128}
                    autoComplete={
                      tab === "login" ? "current-password" : "new-password"
                    }
                    placeholder={
                      tab === "login"
                        ? "Nhập mật khẩu của bạn"
                        : "Ít nhất 12 ký tự"
                    }
                  />
                </label>
                {tab !== "login" && (
                  <label>
                    Nhập lại mật khẩu
                    <input
                      name="confirm"
                      type="password"
                      required
                      minLength={12}
                      maxLength={128}
                      autoComplete="new-password"
                    />
                  </label>
                )}
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                {success && (
                  <p className="form-success" role="status">
                    {success}
                  </p>
                )}
                <button disabled={busy} className="btn primary full">
                  {busy ? (
                    <LoaderCircle className="spin" size={17} />
                  ) : (
                    <ArrowRight size={17} />
                  )}
                  {tab === "setup"
                    ? "Tạo tài khoản admin"
                    : tab === "register"
                      ? "Tạo tài khoản"
                      : tab === "reset"
                        ? "Lưu mật khẩu mới"
                        : "Đăng nhập"}
                </button>
              </form>
              {tab === "reset" && (
                <button className="text-button" onClick={backToLogin}>
                  Quay lại đăng nhập
                </button>
              )}
              {tab === "login" && (
                <p className="field-help">
                  Quên mật khẩu? Liên hệ quản trị viên để nhận đường dẫn đặt
                  lại.
                </p>
              )}
            </>
          )}
          <details className="login-fine">
            <summary>Về AI và dữ liệu hội thoại</summary>
            <p>
              Long Vân là trợ lý AI; câu trả lời cần được đối chiếu với tư liệu
              gốc. Nội dung chat và giọng đọc AI có thể được xử lý qua
              OpenRouter. Quản trị viên có thể xem hội thoại để hỗ trợ; các lần
              xem được ghi nhật ký.
            </p>
          </details>
        </div>
      </section>
      <figure className="login-archive">
        <div className="archive-heading">
          <span className="product-label">Tư liệu nhìn lại</span>
          <h1>Hà Nội năm 1873</h1>
        </div>
        <a
          className="archive-image"
          href="https://commons.wikimedia.org/wiki/File:Hano%C3%AF,_1873._Plan_dessin%C3%A9_par_Pham-Dinh-Bach.jpg"
          target="_blank"
          rel="noreferrer"
          aria-label="Xem bản đồ Hà Nội năm 1873 và thông tin nguồn"
        >
          <img
            src="/assets/hanoi-1873-map.jpg"
            alt="Bản đồ thể hiện Hà Nội năm 1873, với thành Hà Nội và sông Hồng."
            width="960"
            height="1016"
            fetchPriority="high"
          />
        </a>
        <figcaption>
          <span>Phạm Đình Bách · BnF, GE C-15056</span>
          <a
            href="https://commons.wikimedia.org/wiki/File:Hano%C3%AF,_1873._Plan_dessin%C3%A9_par_Pham-Dinh-Bach.jpg"
            target="_blank"
            rel="noreferrer"
          >
            Xem tư liệu gốc <ArrowRight size={13} />
          </a>
        </figcaption>
      </figure>
    </main>
  );
}
