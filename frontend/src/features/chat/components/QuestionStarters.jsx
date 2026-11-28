import { MessageCircle, BookOpen, Lightbulb, ArrowUpRight } from "lucide-react";

const starters = [
  {
    icon: MessageCircle,
    title: "Làm quen một chút",
    description: "Bắt đầu từ câu chuyện cuộc đời",
    question:
      "Xin chào! Người có thể giới thiệu đôi nét về cuộc đời mình không?",
  },
  {
    icon: BookOpen,
    title: "Nghe chuyện ngày xưa",
    description: "Khám phá một kỷ niệm đáng nhớ",
    question:
      "Người hãy kể cho em một câu chuyện đáng nhớ trong cuộc đời mình.",
  },
  {
    icon: Lightbulb,
    title: "Cùng em ôn bài",
    description: "Tìm hiểu những sự kiện quan trọng",
    question:
      "Hãy giúp em tìm hiểu ba sự kiện lịch sử quan trọng gắn với người.",
  },
];

export default function QuestionStarters({ onChoose, disabled }) {
  return (
    <div className="question-starters" aria-label="Gợi ý câu hỏi">
      <p>Chưa biết hỏi gì? Thử bắt đầu từ đây nhé.</p>
      {starters.map(({ icon: Icon, title, description, question }) => (
        <button
          type="button"
          key={title}
          disabled={disabled}
          onClick={() => onChoose(question)}
        >
          <span className="starter-icon">
            <Icon size={20} aria-hidden="true" />
          </span>
          <span>
            <strong>{title}</strong>
            <small>{description}</small>
          </span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
