import type { ReactNode } from "react";
import "./admin.css";

export const metadata = {
  title: "Admin | Madni Jeweller",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-area">{children}</div>;
}
