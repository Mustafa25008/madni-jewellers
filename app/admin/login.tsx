"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CircleAlert, ShieldCheck, User } from "lucide-react";
import { useExclusiveTransition } from "../../components/submission";
import { toast } from "../../components/feedback";
import { PasswordInput } from "../../components/password-input";
import { staffLoginHint, staffLoginPattern } from "../../lib/validation";
import { Brand } from "./panel";
import { panelLogin } from "./actions";

type Step = "reset" | "setup" | "verify";

function LoginError({ message }: { message: string }) {
  return message ? <div className="loginError" role="alert"><CircleAlert aria-hidden="true" />{message}</div> : null;
}

export function PanelLogin({ unavailable }: { unavailable: boolean }) {
  const [pending, start] = useExclusiveTransition();
  const credentials = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const resetKey = useRef("");
  const [step, setStep] = useState<Step>();
  const [qr, setQr] = useState("");
  const [error, setError] = useState(unavailable ? "Sign-in is temporarily unavailable." : "");

  useEffect(() => {
    if (!step) return;
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
  }, [step]);

  function cancel() {
    if (pending) return;
    dialog.current?.close();
    resetKey.current = "";
    setQr("");
    setError("");
    setStep(undefined);
    const password = credentials.current?.querySelector<HTMLInputElement>("[name=password]");
    if (password) {
      password.value = "";
      password.focus();
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !credentials.current) return;
    const form = new FormData(credentials.current);
    const entry = step ? event.currentTarget.querySelector("input") : null;
    if (step === "reset") {
      resetKey.current = entry?.value.trim() ?? "";
      if (!/^[a-f0-9]{32}$/.test(resetKey.current)) return setError("Enter the 32-character key from your admin.");
    } else if (step) {
      if (!entry || !/^\d{6}$/.test(entry.value)) return setError("Enter all six digits.");
      form.set("code", entry.value);
    } else {
      const email = String(form.get("email")).trim();
      form.set("email", email);
      if (!email) return setError("Enter your username or email.");
      if (!new RegExp("^" + staffLoginPattern + "$", "u").test(email)) return setError(staffLoginHint);
      if (String(form.get("password") ?? "").length < 8) return setError("Enter your password of at least 8 characters.");
    }
    if (resetKey.current) form.set("resetKey", resetKey.current);
    setError("");
    start(async () => {
      const result = await panelLogin(form);
      if (result.error) {
        setError(result.error);
        toast(result.error,true,dialog.current);
        entry?.select();
      } else if (result.step) {
        setQr(result.qr ?? "");
        setStep(result.step);
      }
    });
  }

  return (
    <main className="admin-auth" id="main-content">
      <form ref={credentials} className="panel" noValidate onSubmit={submit} onInput={() => setError("")}>
        <Brand />
        <h1>Admin & staff sign in</h1>
        <label>Username or email
          <span><User aria-hidden="true" />
            <input name="email" maxLength={254} autoCapitalize="none" spellCheck={false}
              placeholder="Username or email" autoComplete="username" required readOnly={pending} />
          </span>
        </label>
        <label>Password
          <PasswordInput lock name="password" minLength={8} maxLength={128} placeholder="Enter password"
            required autoComplete="current-password" readOnly={pending} />
        </label>
        {!step && <LoginError message={error} />}
        <button className="primary" disabled={pending || !!step}>{pending && !step ? "Checking…" : "Sign In"}</button>
      </form>
      {step && (
        <dialog ref={dialog} className="staffDialog loginMfa" aria-labelledby="mfaTitle"
          onCancel={e => { e.preventDefault(); cancel(); }}>
          <form noValidate onSubmit={submit} onInput={() => setError("")}>
            <ShieldCheck className="mfaShield" aria-hidden="true" />
            <h2 id="mfaTitle">{step === "verify" ? "Verify your identity" : "Set up your authenticator"}</h2>
            {qr && <>
              <p>Scan this QR code with your authenticator app.</p>
              <img src={qr} alt="Authenticator setup QR code" width={208} height={208} />
            </>}
            {step === "reset" ? (
              <label>Setup key
                <PasswordInput name="resetKey" autoComplete="off" maxLength={32} placeholder="Key from your admin" required readOnly={pending} />
              </label>
            ) : (
              <label>Authenticator code
                <input className="loginCode" name="code" inputMode="numeric" autoComplete="one-time-code"
                  placeholder="000000" maxLength={6} required readOnly={pending} />
              </label>
            )}
            <LoginError message={error} />
            <div className="tools">
              <button data-action="secondary" type="button" disabled={pending} onClick={cancel}>Cancel</button>
              <button className="primary" disabled={pending}>{pending ? "Verifying…" : step === "reset" ? "Continue" : "Login"}</button>
            </div>
          </form>
        </dialog>
      )}
    </main>
  );
}
