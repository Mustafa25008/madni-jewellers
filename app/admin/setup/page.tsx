"use client";

import { Wordmark } from "../../../components/wordmark";
import {PasswordInput} from "../../../components/password-input";
import { useActionState } from "react";
import { enroll } from "./actions";
import { emailPattern } from "../../../lib/validation";

export default function Setup() {
  const [state, action, pending] = useActionState(enroll, {});
  return (
    <main className="admin-auth" id="main-content">
      <form className="panel" action={action}>
        <div className="mjBrand"><Wordmark /></div>
        <h1>Set up panel access</h1>
        {state.error && <p role="alert">{state.error}</p>}
        {state.qr ? (
          <>
            <input type="hidden" name="stage" value="finish" />
            <p>
              Scan this QR code with your authenticator app. Finish setup within
              10 minutes.
            </p>
            <img
              src={state.qr}
              width="240"
              height="240"
              alt="Private authenticator enrollment QR code"
            />
            <label>
              Invited email
              <input
                type="email"
                name="email"
                required
                maxLength={254}
                pattern={emailPattern}
                autoComplete="username"
              />
            </label>
            <label>
              Password (8 or more characters)
              <PasswordInput
                name="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            <span>Use the exact email on your invitation.</span>
            <label>
              Authenticator code
              <input
                required
                name="code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
              />
            </label>
          </>
        ) : (
          <>
            <input type="hidden" name="stage" value="start" />
            <label>
              One-time setup key
              <PasswordInput name="invite"
                required
                pattern="[a-f0-9]{64}"
                maxLength={64}
                autoComplete="off"
              />
            </label>
          </>
        )}
        <button className="button" disabled={pending}>
          {pending
            ? "Checking…"
            : state.qr
              ? "Activate panel access"
              : "Continue"}
        </button>
      </form>
    </main>
  );
}
