"use client";
import { useState, type ComponentProps } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

export function VisibilityButton({
  visible,
  toggle,
}: {
  visible: boolean;
  toggle: () => void;
}) {
  const label = visible ? "Hide password" : "Show password";
  return (
    <button
      type="button"
      className="password-eye"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      {visible ? <EyeOff /> : <Eye />}
    </button>
  );
}
export function PasswordInput({
  lock = false,
  ...props
}: ComponentProps<"input"> & { lock?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="password-field">
      {lock && <Lock />}
      <input {...props} type={visible ? "text" : "password"} />
      <VisibilityButton
        visible={visible}
        toggle={() => setVisible((v) => !v)}
      />
    </span>
  );
}
