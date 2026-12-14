"use client";

import { useRef, useTransition, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";

// The ref also covers a second event before the disabled state has rendered.
export function useExclusiveTransition() {
  const [pending, transition] = useTransition();
  const locked = useRef(false);
  function start(task: () => Promise<void>) {
    if (locked.current || pending) return;
    locked.current = true;
    transition(async () => {
      try { await task(); }
      finally { locked.current = false; }
    });
  }
  return [pending, start] as const;
}

export function SubmitButton({ waiting, children, disabled, ...props }:
  ComponentProps<"button"> & { waiting: string }) {
  const { pending } = useFormStatus();
  return <button {...props} type="submit" disabled={pending || disabled} aria-busy={pending}>
    {pending ? waiting : children}
  </button>;
}
