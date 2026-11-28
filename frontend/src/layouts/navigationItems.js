import {
  LayoutDashboard,
  Users,
  MessageCircle,
  Settings,
  ScrollText,
  Box,
  Library,
  Flag,
  UserRound,
  AudioLines,
} from "lucide-react";
export const adminNav = [
  { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { id: "users", label: "Người dùng", icon: Users },
  { id: "conversations", label: "Hội thoại", icon: MessageCircle },
  { id: "config", label: "Cấu hình AI", icon: Settings },
  { id: "figures", label: "Nhân vật lịch sử", icon: UserRound },
  { id: "voices", label: "Kho giọng đọc AI", icon: AudioLines },
  { id: "characters", label: "Mô hình 3D", icon: Box },
  { id: "documents", label: "Tài liệu lịch sử", icon: Library },
  { id: "reports", label: "Báo cáo nội dung", icon: Flag },
  { id: "audit", label: "Nhật ký quản trị", icon: ScrollText },
];
