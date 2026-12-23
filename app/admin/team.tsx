"use client";
import type { useExclusiveTransition } from "../../components/submission";
import { useEffect, useRef, useState } from "react";
import {

  ChevronDown,
  RotateCcw,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import {
  PasswordInput,

} from "../../components/password-input";
import { toast as notify } from "../../components/feedback";
import { changeTeam } from "./actions";
import { staffLoginHint, staffLoginPattern, namePattern } from "../../lib/validation";
import { Table, date } from "./shared";
import { Avatar } from "./avatar";

type Person = {
  _id: string;
  name: string;
  email: string;
  disabled?: boolean;
  hasAvatar?: boolean;
  mfaActive?: boolean;
  resetPending?: boolean;
  createdAt: string;
};
export type TeamData = { members: Person[]; admin: boolean };

export function Team({
  data,
  adding,
  onClose,
  transition,
}: {
  transition: ReturnType<typeof useExclusiveTransition>;
  data?: TeamData;
  adding: boolean;
  onClose: () => void;
}) {
  const [busy, start] = transition;
  const [changing, setChanging] = useState("");
  const [query, search] = useState("");
  const [selected, select] = useState<Person>();
  const [remove, deleting] = useState(false);
  const [error, setError] = useState("");
  function report(text:string){ setError(text); if(text) notify(text,true,dialog.current); }
  const setStatusError = (message:string) => notify(message,true);
  const [reset, resetting]=useState(false);
  const [key, setKey]=useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const open = adding || !!selected;
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  if (!data) return <p role="alert">Staff list unavailable. Please reload.</p>;
  const rows = data.members.filter((p) =>
    (p.name + " " + p.email).toLowerCase().includes(query.trim().toLowerCase()),
  );
  function close() {
    dialog.current?.close();
    select(undefined);
    deleting(false);
    resetting(false);
    setKey("");
    report("");
    onClose();
  }
  function changeStatus(person: Person, disabled: boolean) {
    if (busy) return;
    setChanging(person._id);
    const body = new FormData();
    body.set("id", person._id);
    body.set("operation", disabled ? "disable" : "enable");
    setStatusError("");
    start(async () => {
      try {
        const result = await changeTeam(body);
        if (result.status === 200) {
          notify(person.name + (disabled ? " disabled and signed out." : " activated."));
          return;
        }
      } catch {
        // The server may have applied the update before the connection failed.
      }
      setStatusError("Could not confirm the status change. Reload the staff list to check.");
    });
  }
  function submit(form: HTMLFormElement) {
    if (busy) return;
    setChanging("");
    const body = new FormData(form);
    const pass = String(body.get("password") ?? "");
    if (pass && !pass.trim())
      return report("Password cannot contain only spaces.");
    const operation = String(body.get("operation"));
    report("");
    start(async () => {
      try {
        const result = await changeTeam(body);
        if(operation==="resetMfa"){
          if(!result.resetKey)return report(result.status===429?"Too many attempts. Wait a minute.":"Use a fresh admin authenticator code. If you just logged in, wait for the next code.");
          setKey(result.resetKey);
          notify("Staff MFA reset.",false,dialog.current);
          return;
        }
        if (result.status !== 200 && result.status !== 201) {
          return report(
            result.status === 409
              ? "This username or email is already registered."
              : result.status === 400
                ? "Check the name, username or email, and password."
                : result.status === 404
                  ? "This account no longer exists."
                  : "Could not save. Check your admin session.",
          );
        }
        if (operation === "create") search("");
        close();
        notify(
          operation === "create"
            ? "Staff account created."
            : operation === "delete"
              ? "Staff account deleted."
              : "Staff account updated.",
        );
      } catch {
        report("Connection failed. Refresh before trying again.");
      }
    });
  }
  return (
    <>
      <div className="filters">
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search staff"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search by name, username or email…"
          />
        </label>
      </div>
      <div className="teamList">
        <Table
          columns={[
            "Name",
            "Username or email",
            "MFA",
            "Joined",
            "Status",
            ...(data.admin ? ["Actions"] : []),
          ]}
        >
          {rows.map((p) => (
            <tr key={p._id}>
              <td>
                <div className="line">
                  <Avatar className="avatar" fallback={p.name.slice(0, 1).toUpperCase()}
                    src={data.admin && p.hasAvatar ? "/api/avatar?staff=" + p._id : undefined}/>
                  {p.name}
                </div>
              </td>
              <td>{p.email}</td>
              <td data-title="MFA">
                <div className="tools">
                  <span className={p.mfaActive?"tag Active":p.resetPending?"tag gold":"tag"}>{p.mfaActive?"Active":p.resetPending?"Reset pending":"Not set up"}</span>
                  {data.admin && (p.mfaActive||p.resetPending) && <button type="button" className="square" disabled={busy} title={p.resetPending?"Issue new setup key":"Reset MFA"} aria-label={"Reset MFA for "+p.name} onClick={()=>{select(p);resetting(true)}}><RotateCcw/></button>}
                </div>
              </td>
              <td data-title="Joined">{date(p.createdAt)}</td>
              <td data-title="Status">
                {data.admin ? (
                  <span className={"tableStatus tag " + (p.disabled ? "Disabled" : "Active")}>
                  <select
                    aria-label={"Status for " + p.name}
                    disabled={busy}
                    aria-busy={busy && changing === p._id}
                    value={p.disabled ? "disabled" : "active"}
                    onChange={(e) => changeStatus(p, e.target.value === "disabled")}
                  >
                    <option value="active">Active</option>
                    <option value="disabled">Disabled</option>
                  </select>
                  <ChevronDown size={15} aria-hidden="true" />
                  </span>
                ) : (
                  <span className={p.disabled ? "tag" : "tag Active"}>
                    {p.disabled ? "Disabled" : "Active"}
                  </span>
                )}
              </td>
              {data.admin && (
                <td data-title="Actions">
                  <div className="tools">
                    <button
                      className="square"
                      disabled={busy}
                      title="Edit staff"
                      aria-label={"Edit " + p.name}
                      onClick={() => select(p)}
                    >
                      <Pencil />
                    </button>
                    <button
                      className="square danger"
                      disabled={busy}
                      title="Delete staff"
                      aria-label={"Delete " + p.name}
                      onClick={() => {
                        select(p);
                        deleting(true);
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </Table>
      </div>
      {!rows.length && (
        <section className="box">
          {query ? "No matching staff members." : "No staff members yet."}
        </section>
      )}
      <p>
        {rows.length} of {data.members.length} staff members

      </p>
      {data.admin && open && (
        <dialog
          className="staffDialog"
          ref={dialog}
          aria-labelledby="staff-title"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) close();
          }}
        >
          <div className="mjHead">
            <h2 id="staff-title">
              {reset ? key ? "MFA reset" : "Reset MFA?" : remove
                ? "Delete staff account?"
                : selected
                  ? "Edit staff"
                  : "Add staff"}
            </h2>
          </div>
          {reset && selected ? key ? <div className="resetKey">
            <p>Share this one-time key privately with <strong>{selected.name}</strong> after confirming their identity. It expires in 30 minutes and cannot be viewed again after closing.</p>
            <code>{key}</code>
            <p>On the login page, open “Admin reset your MFA?” and enter the key with the usual username and password. Leave the authenticator code blank for the first step.</p>
            <div className="tools"><button data-action="secondary" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(key);notify("Key copied.",false,dialog.current)}catch{report("Select and copy the key manually.")}}}>Copy key</button><button className="primary" onClick={close}>Done</button></div>
            <p role="status">{error}</p>
          </div> : <form onSubmit={e=>{e.preventDefault();submit(e.currentTarget)}}>
            <input type="hidden" name="id" value={selected._id}/>
            <input type="hidden" name="operation" value="resetMfa"/>
            <p>Reset MFA for <strong>{selected.name} ({selected.email})</strong>? This signs them out, invalidates the old authenticator and any previous setup key, and keeps their password unchanged.</p>
            <label>Your admin authenticator code<input name="code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="Fresh 6-digit code"/></label>
            {error&&<p role="alert">{error}</p>}
            <div className="tools"><button data-action="secondary" type="button" disabled={busy} onClick={close}>Cancel</button><button className="danger" disabled={busy}>{busy?"Resetting…":"Reset MFA"}</button></div>
          </form> :
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(e.currentTarget);
            }}
          >
            <input
              type="hidden"
              name="operation"
              value={remove ? "delete" : selected ? "update" : "create"}
            />
            <input type="hidden" name="id" value={selected?._id ?? ""} />
            {remove ? (
              <p>
                Delete{" "}
                <strong>
                  {selected?.name} ({selected?.email})
                </strong>
                ? This ends their access immediately and cannot be undone.
              </p>
            ) : (
              <>
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={100}
                    pattern={namePattern}
                    autoComplete="off"
                    defaultValue={selected?.name}
                    title="Use letters, spaces, dots, hyphens or apostrophes"
                  />
                </label>
                <label>
                  Username or email
                  <input
                    name="email"
                    type="text"
                    required
                    maxLength={254}
                    pattern={staffLoginPattern} title={staffLoginHint} autoCapitalize="none" spellCheck={false}
                    autoComplete="off"
                    placeholder="e.g. ali.shop or ali@example.com" defaultValue={selected?.email}
                  />
                </label>
                <label>
                  {selected ? "New password (optional)" : "Password"}
                  <PasswordInput
                    name="password"
                    minLength={8}
                    maxLength={128}
                    required={!selected}
                    autoComplete="new-password"
                    placeholder={
                      selected
                        ? "Leave blank to keep current password"
                        : "At least 8 characters"
                    }
                  />
                </label>
                <p>
                  {selected
                    ? "Saving signs this member out. Their authenticator stays linked."
                    : "This account has panel access immediately. Share the login privately. Staff set up their authenticator on first sign-in."}
                </p>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="tools">
              <button data-action="secondary" type="button" disabled={busy} onClick={close}>
                Cancel
              </button>
              <button disabled={busy} className={remove ? "danger" : "primary"}>
                {busy
                  ? remove ? "Deleting…" : selected ? "Updating…" : "Creating…"
                  : remove
                    ? "Delete account"
                    : selected
                      ? "Save changes"
                      : "Create account"}
              </button>
            </div>
          </form>}
        </dialog>
      )}
    </>
  );
}


