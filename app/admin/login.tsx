"use client";
import { useExclusiveTransition } from "../../components/submission";
import { useState } from "react";
import { KeyRound, User } from "lucide-react";
import { Brand } from "./panel";
import { PasswordInput } from "../../components/password-input";
import { staffLoginHint, staffLoginPattern } from "../../lib/validation";
import { panelLogin } from "./actions";

export function PanelLogin({ unavailable }: { unavailable: boolean }) {
  const [pending, start] = useExclusiveTransition();
  const [qr, setQr] = useState("");
  const [error, setError] = useState(
    unavailable ? "Admin service unavailable. Try again shortly." : "",
  );
  return (
    <main className="admin-auth" id="main-content">
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setError("");
          start(async () => {
            const result = await panelLogin(form);
            if (result.qr) setQr(result.qr);
            if (result.error) setError(result.error);
          });
        }}
      >
        <Brand />
        <span className="tag gold">Admin Panel</span>
        <h1>Sign in to manage your shop</h1>
        {error && <p role="alert">{error}</p>}
        <label>
          Username or email
          <span>
            <User />
            <input
              type="text"
              name="email"
              maxLength={254}
              pattern={staffLoginPattern} title={staffLoginHint} autoCapitalize="none" spellCheck={false}
              placeholder="Username or email"
              autoComplete="username"
              required
              onChange={() => setQr("")}
            />
          </span>
        </label>
        <label>
          Password
          <PasswordInput
            lock
            name="password"
            minLength={8}
            maxLength={128}
            placeholder="At least 8 characters"
            required
            autoComplete="current-password"
            onChange={() => setQr("")}
          />
        </label>
        <details>
          <summary>Admin reset your MFA?</summary>
          <label>One-time MFA setup key
            <PasswordInput name="resetKey" autoComplete="off" pattern="[a-f0-9]{32}" maxLength={32} placeholder="Paste the key from your admin" onChange={()=>setQr("")}/>
          </label>
          <p>Leave the authenticator code blank and select Sign In. Scan the new QR code, then enter the new code.</p>
        </details>
        {qr ? (
          <>
            <p>
              Scan this private QR code in your authenticator app, then enter
              the code below.
            </p>
            <img
              width={210}
              height={210}
              style={{ justifySelf: "center" }}
              src={qr}
              alt="Authenticator setup QR code"
            />
          </>
        ) : (
          <p>
            New staff only: leave the code blank on first sign-in to set up your
            authenticator.
          </p>
        )}
        <label>
          Authenticator code
          <span>
            <KeyRound />
            <input
              name="code"
              maxLength={6}
              placeholder="6-digit code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              required={!!qr}
            />
          </span>
        </label>
        <button className="primary" disabled={pending}>
          {pending ? "Checking…" : qr ? "Verify & sign in" : "Sign In"}
        </button>
        <details>
          <summary>Forgot password?</summary>Contact the shop owner for account
          recovery.
        </details>
        <p>Restricted area · Authorised staff only</p>
      </form>
    </main>
  );
}

