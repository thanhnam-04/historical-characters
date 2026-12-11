import { Link } from "../router.jsx";

export default function NotFoundPage() {
  return (
    <section className="dh-section">
      <div className="dh-container dh-empty">
        <h1>Không tìm thấy trang này</h1>
        <p>
          Có thể đường dẫn đã thay đổi. Hãy quay lại để tiếp tục hành trình nhé!
        </p>
        <Link className="dh-btn dh-btn-gold" to="/">
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
