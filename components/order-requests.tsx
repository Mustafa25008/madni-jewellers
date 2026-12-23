"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "./feedback";
import { orderRequest } from "../app/actions";
import { useExclusiveTransition } from "./submission";

export type OrderRequest = {
  id: string; kind: "Cancellation" | "Support" | "Return";
  state: "Pending" | "Approved" | "Rejected" | "Resolved" | "Returned";
  reason: string; response?: string;
};
type Summary = { orderNumber: string; _id: string; status: string; request?: OrderRequest; paid?: boolean; total?: number; refunded?: number };

const labels = {
  cancel: "Cancel Order", cancellation: "Request cancellation", support: "Contact support",
  return: "Request return", approve: "Approve", reject: "Reject", resolve: "Resolve",
  receive: "Mark returned",
};
type Operation = keyof typeof labels;

export function RequestDialog({ order, operation, staff, close }: {
  order: Summary; operation: Operation; staff: boolean; close: (saved: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, start] = useExclusiveTransition();
  const [error, setError] = useState("");
  function report(text:string){ setError(text); if(text) toast(text,true,dialog.current); }
  const title = staff && operation === "return" ? "Start return" : labels[operation];
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog className="orderRequestDialog" ref={dialog} aria-label={title}
      onCancel={e => { e.preventDefault(); if (!busy) close(false); }}>
      <form onSubmit={e => {
        e.preventDefault();
        const reason = String(new FormData(e.currentTarget).get("reason")).trim();
        if (reason.length < 3) return report("Enter at least three characters.");
        report("");
        start(async () => {
          const status = await orderRequest({
            id: order._id, previous: order.status, reason, operation,
            requestId: order.request?.id, kind: order.request?.kind,
          }).catch(() => 503);
          if (status === 200) close(true);
          else report(status === 409 ? "The order changed. Reload to check its status." : "Could not save. Please try again.");
        });
      }}>
        <h2>{title}</h2>
        <p>Order {order.orderNumber} · {order.status}</p>
        {operation === "cancel" && <p>This will cancel the order. Any refund is handled separately.</p>}
        <label>{operation === "support" ? "Message for the shop" : "Reason"}
          <textarea name="reason" maxLength={500} required minLength={3} rows={3} readOnly={busy} />
        </label>
        {staff && order.request?.state === "Pending" && <small>Your response will be visible to the customer.</small>}
        {error && <p role="alert">{error}</p>}
        <div><button data-action="secondary" type="button" disabled={busy} onClick={() => close(false)}>Cancel</button>
          <button data-action={operation==="cancel"||operation==="reject"?"destructive":"primary"} className="button primary" disabled={busy}>{busy ? "Saving…" : title}</button></div>
      </form>
    </dialog>
  );
}

export function OrderRequests({ order, staff = false, disabled = false, header = false, actionsOnly = false }: {
  order: Summary; staff?: boolean; disabled?: boolean; header?: boolean;
  actionsOnly?: boolean;
}) {
  const [operation, choose] = useState<Operation>();
  const { request, status } = order;
  const pending = request?.state === "Pending";
  const returning = request?.kind === "Return" && request.state === "Approved";
  const completed = request?.state === "Returned";
  const actions: Operation[] = [];
  if (header) {
    if (!pending && ["Pending","Processing"].includes(status)) actions.push("cancel");
  } else if (pending) {
    if (staff) request.kind === "Support" ? actions.push("resolve") : actions.push("approve", "reject");
  } else if (returning) {
    if (staff) actions.push("receive");
  } else if (!completed && status !== "Cancelled") {
    if (staff && ["Shipped", "Delivered"].includes(status)) actions.push("return");
    if (!staff && actionsOnly) {
      if (status === "Pending") actions.push("cancel");
      if (status === "Processing") actions.push("cancellation");
      if (status === "Shipped") actions.push("support");
      if (status === "Delivered") actions.push("return");
    }
  }
  const refund = !header && !actionsOnly && (status === "Cancelled" || completed) && order.paid && (order.refunded ?? 0) < (order.total ?? 0);
  if (!actions.length && (header || actionsOnly || (!request && !refund))) return null;
  return <div className={actionsOnly ? "customerOrderAction" : header ? "orderHeaderAction" : "requestSummary"}>
    {!header && !actionsOnly && request && <>
      <strong>{request.kind} · {request.state}</strong>
      <p>{request.reason}</p>
      {request.response && <p>Shop response · {request.response}</p>}
    </>}
    {refund && <p>Manual refund pending · Rs. {((order.total ?? 0) - (order.refunded ?? 0)).toLocaleString("en-US")}</p>}
    {actions.map(action => <button data-action={action==="cancel"||action==="reject"||action==="cancellation"?"danger":undefined} key={action} type="button" disabled={disabled}
      className={actionsOnly ? (action === "support" ? "sandBtn wide" : "button outline " + (action === "return" ? "" : "cancelOrder")) : action === "cancel" || action === "reject" ? "danger" : "primary"}
      onClick={() => { choose(action); }}>
      {staff && action === "return" ? "Start return" : labels[action]}
    </button>)}
    {operation && <RequestDialog operation={operation} order={order} staff={staff}
      close={ok => { choose(undefined); if(ok)toast(operation==="cancel"?"Order cancelled.":staff?"Order updated.":"Request submitted."); }} />}
  </div>;
}
