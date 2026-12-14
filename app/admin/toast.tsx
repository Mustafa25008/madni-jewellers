import { useEffect } from "react";
import { CheckCircle2, X } from "lucide-react";

export function Toast({ message, notify }: { message: string; notify: (text: string) => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(timer);
  }, [message, notify]);

  if (!message) return null;
  return (
    <div role="status" className="staffToast">
      <CheckCircle2 />
      {message}
      <button type="button" aria-label="Dismiss" onClick={() => notify("")}><X /></button>
    </div>
  );
}
