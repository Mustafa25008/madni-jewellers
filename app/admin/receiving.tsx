"use client";
import { useExclusiveTransition } from "../../components/submission";
import { useState } from "react";
import { Landmark, Smartphone, ShieldCheck } from "lucide-react";
import type { ReceivingAccount } from "../../components/receiving";
import { mobilePattern, validBankNumber } from "../../lib/validation";
import { saveReceiving } from "./actions";

function AccountCard({
  method,
  account,
}: {
  method: string;
  account?: ReceivingAccount;
}) {
  const bank = method === "Bank Transfer";
  const [busy, start] = useExclusiveTransition();
  const [message, report] = useState("");
  return (
    <form
      className="box receiver"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const body = new FormData(form);
        if (bank && !validBankNumber(String(body.get("number"))))
          return report(
            "Enter a 6–24 digit account number or a valid Pakistani IBAN.",
          );
        if (
          String(body.get("title")).trim().length < 2 ||
          (bank && String(body.get("bank")).trim().length < 2)
        )
          return report("Use at least two characters for each name.");
        report("");
        start(async () => {
          try {
            const status = await saveReceiving(body);
            report(
              status === 200
                ? "Saved."
                : status === 403
                  ? "Please sign in to the panel again."
                  : status === 409
                    ? "This account changed. Reload before editing."
                    : status === 429
                      ? "Too many attempts. Try again in a minute."
                      : status === 400
                        ? "Check the title and account number or IBAN."
                        : "Unable to save. Check your admin session.",
            );
          } catch {
            report("Unable to save. Please try again.");
          }
        });
      }}
    >
      <input type="hidden" name="method" value={method} />
      <input type="hidden" name="version" value={account?.version ?? ""} />
      <div className="receiverTitle">
        {bank ? <Landmark /> : <Smartphone />}
        <h2>{bank ? "Bank Account" : method}</h2>
        <span className={account?.enabled ? "tag Active" : "tag"}>
          {account?.enabled ? "Active" : account ? "Hidden" : "Not set"}
        </span>
      </div>
      {bank && (
        <label>
          Bank name
          <input
            required
            minLength={2}
            maxLength={100}
            pattern=".*\S.*"
            name="bank"
            defaultValue={account?.bank}
            placeholder="Enter bank name"
          />
        </label>
      )}
      <label>
        Account title
        <input
          name="title"
          required
          minLength={2}
          maxLength={100}
          pattern=".*\S.*"
          defaultValue={account?.title}
          placeholder="Name on account"
        />
      </label>
      <label>
        {bank ? "Account number or Pakistani IBAN" : "Mobile number"}
        <input
          required
          name="number"
          type={bank ? "text" : "tel"}
          minLength={bank ? 6 : 11}
          maxLength={bank ? 48 : 18}
          pattern={
            bank
              ? "(?:[0-9 ]{6,48}|[Pp][Kk][A-Za-z0-9 ]{22,46})"
              : mobilePattern
          }
          title={
            bank
              ? "Enter an account number or Pakistani IBAN"
              : "Use 03XXXXXXXXX or +923XXXXXXXXX"
          }
          defaultValue={account?.number}
          placeholder={bank ? "Account number or PK…" : "03XX XXXXXXX"}
        />
      </label>
      <label className="toggle">
        Show at checkout
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={account?.enabled ?? false}
        />
      </label>

      <button className="primary" disabled={busy}>
        {busy ? "Saving…" : account ? "Save changes" : "Add account"}
      </button>
      {message && <span role="status">{message}</span>}
    </form>
  );
}
export function Receiving({ accounts }: { accounts?: ReceivingAccount[] }) {
  if (!accounts)
    return <p role="alert">Accounts unavailable. Reload to try again.</p>;
  return (
    <>
      <div className="receiverNote">
        <ShieldCheck />
        Only enabled accounts appear to signed-in customers. Never enter banking
        passwords, PINs or bank OTPs.
      </div>
      <div className="receivers">
        {["JazzCash", "Easypaisa", "Bank Transfer"].map((method) => {
          const account = accounts.find((a) => a.method === method);
          return <AccountCard key={method} account={account} method={method} />;
        })}
      </div>
    </>
  );
}
