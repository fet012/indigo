// Message box in the page: saved, warning or problem.
import { admin } from "@/lib/adminUi";

export default function Notice({ tone, role = "status", className = "", children }: {
  tone: keyof typeof admin.notice;
  role?: "status" | "alert";
  className?: string;
  children: React.ReactNode;
}) {
  return <div role={role} className={`${admin.noticeBox} ${admin.notice[tone]} ${className}`}>{children}</div>;
}
