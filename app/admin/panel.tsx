"use client";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  Users,
  Landmark,
  LayoutDashboard,
  Gem,
  Package,
  CreditCard,
  User,
  LogOut,
  Plus,
  MessageSquare,
} from "lucide-react";
import { useExclusiveTransition, SubmitButton } from "../../components/submission";
import { notifications, staffAction } from "./actions";
import { useState, type FormEvent } from "react";
import { logout } from "../actions";
import { Data, numberOf, date } from "./shared";
import dynamic from "next/dynamic";
import { Skeleton } from "../../components/loading";

const loading = () => <Skeleton />;
const Dashboard = dynamic(() => import("./overview").then(m => m.Dashboard), { loading });
const Lists = dynamic(() => import("./lists").then(m => m.Lists), { loading });
const Receiving = dynamic(() => import("./receiving").then(m => m.Receiving), { loading });
const Team = dynamic(() => import("./team").then(m => m.Team), { loading });
const Editor = dynamic(() => import("./details").then(m => m.Editor), { loading });
const OrderDetail = dynamic(() => import("./details").then(m => m.OrderDetail), { loading });

export function Brand() {
  return (
    <div className="mjBrand">
      <Gem />
      <div>
        MADNI<span>JEWELLER</span>
      </div>
    </div>
  );
}
const sections = [
  [
    "dashboard",
    "Dashboard",
    LayoutDashboard,
    "Welcome back — here’s what’s happening at Madni Jeweller today.",
  ],
  [
    "products",
    "Products",
    Gem,
    "Manage your jewellery catalogue and pricing.",
  ],
  [
    "orders",
    "Orders",
    Package,
    "Review, process and track every customer order.",
  ],
  [
    "payments",
    "Payments",
    CreditCard,
    "Track incoming payments and verify customer payments.",
  ],
  [
    "customers",
    "Customers",
    User,
    "People who have registered and ordered from Madni Jeweller.",
  ],
  [
    "inquiries",
    "Inquiries",
    MessageSquare,
    "Review customer messages and custom design requests.",
  ],
  ["staff", "Staff", Users, "Shop team and panel access."],
  [
    "receiving",
    "Receiving Accounts",
    Landmark,
    "Manage where customers send payments for their orders.",
  ],
] as const;
export function Panel({
  data,
  params,
  requestId,
  page,
}: {
  data: Data;
  requestId: string;
  params: Record<string, string>;
  page: number;
}) {
  const [tab, label, , description] =
    sections.find(([key]) => key === params.tab) ?? sections[0];
  const listTransition = useExclusiveTransition();
  const [listBusy] = listTransition;
  const [saving, startSave] = useExclusiveTransition();
  const [operation, setOperation] = useState("");
  const [preparing, setPreparing] = useState(false);
  function submit(e: FormEvent<HTMLDivElement>) {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute("data-panel-save")) return;
    e.preventDefault();
    if (saving || preparing) return;
    const button = (e.nativeEvent as SubmitEvent).submitter;
    const body = new FormData(form, button);
    setOperation(String(body.get("override") || body.get("action")));
    startSave(async () => { await staffAction(body); });
  }
  const pending = saving ? operation : "";
  const [adding, setAdding] = useState(false);
  const [notices, setNotices] = useState<Awaited<ReturnType<typeof notifications>>>();
  const [reading, read] = useExclusiveTransition();
  const [alerts, setAlerts] = useState(false);
  const [days, setDays] = useState(7);
  const item = data.products.find((p) => p._id === params.edit);
  const editing = tab === "products" && (!!item || params.add === "1");
  const order = ["orders", "payments"].includes(tab)
    ? data.orders.find((o) => o._id === params.order)
    : undefined;
  const name = data.staff?.name || "Madni";
  const link = "/admin?tab=" + tab + "&page=" + page;
  const count = data.counts[tab === "payments" ? "orders" : tab];
  return (
    <div className="management" onSubmitCapture={submit}>
      <aside className="admin-rail">
        <Link href="/" title="View store">
          <Brand />
        </Link>
        <small>ADMIN PANEL</small>
        <nav aria-label="Admin navigation">
          {sections.map(([key, title, Icon]) => (
            <Link
              prefetch={false}
              key={key}
              aria-current={tab === key ? "page" : undefined}
              href={"/admin?tab=" + key}
            >
              <Icon />
              {title}
            </Link>
          ))}
        </nav>
        <form action={logout} className="profile">
          <input type="hidden" name="area" value="admin" />
          <b>MJ</b>
          <div>
            {name}
            <span>
              {data.staff?.role === "admin" ? "Owner / Admin" : "Staff"}
            </span>
          </div>
          <SubmitButton disabled={saving || listBusy} waiting="…" aria-label="Sign out" title="Sign out">
            <LogOut />
          </SubmitButton>
        </form>
      </aside>
      <main id="main-content" className="workspace">
        {order && (
          <Link href={link}>
            {label}　›　{numberOf(order)}
          </Link>
        )}
        <div className="mjHead">
          <div>
            <h1>
              {order
                ? "Order " + numberOf(order)
                : editing
                  ? item
                    ? "Edit Product"
                    : "Add New Product"
                  : label}
            </h1>
            <p>
              {order
                ? "Placed on " +
                  date(order.createdAt) +
                  " by " +
                  (order.customer?.name ?? "Customer")
                : editing
                  ? "Fill in the details below to " +
                    (item
                      ? "update this piece."
                      : "add a piece to your catalogue.")
                  : description}
            </p>
          </div>
          <div className="tools">
            {tab === "dashboard" && (
              <div className="reportPeriod">
              <select
                aria-label="Reporting period"
                value={days}
                onChange={(e) => setDays(+e.target.value)}
              >
                {[7, 14, 30].map((n) => (
                  <option value={n} key={n}>
                    Last {n} days
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
              </div>
            )}
            {editing ? (
              <>
                {saving ? <button disabled>Cancel</button> : <Link className="btn" href={link}>Cancel</Link>}
                <button className="primary" form="editor" disabled={saving || preparing} aria-busy={saving || preparing}>
                  {preparing ? "Preparing photos…" : saving ? item ? "Updating…" : "Saving…" : item ? "Save changes" : "Save product"}
                </button>
              </>
            ) : tab === "staff" && data.team?.admin ? (
              <button disabled={listBusy} className="primary" onClick={() => setAdding(true)}>
                <Plus /> Add Staff
              </button>
            ) : tab === "products" ? (
              <Link className="btn primary" aria-disabled={listBusy} tabIndex={listBusy ? -1 : undefined}
                onClick={e => { if (listBusy) e.preventDefault(); }} href={link + "&add=1"}>
                <Plus /> Add Product
              </Link>
            ) : order ? (
              <>
                <button onClick={() => window.print()}>Print Invoice</button>
                {order.status !== "Cancelled" && (
                  <button
                    className="danger"
                    disabled={saving}
                    form="order"
                    name="override"
                    value="Cancelled"
                    onClick={(e) => {
                      if (!confirm("Cancel this order?")) e.preventDefault();
                    }}
                  >
                    {pending === "Cancelled" ? "Cancelling…" : "Cancel Order"}
                  </button>
                )}
                {order.status === "Pending" && (
                  <button
                    disabled={saving}
                    form="order"
                    name="override"
                    value="Processing"
                    className="primary"
                  >
                    {pending === "Processing" ? "Updating…" : "Mark as Processing"}
                  </button>
                )}
              </>
            ) : (
              ["orders", "payments", "customers"].includes(tab) && (
                <button form="export">Export CSV</button>
              )
            )}
            <button
              aria-label="Notifications"
              className="round"
              aria-expanded={alerts}
              onClick={() => {
                setAlerts(!alerts);
                if (!alerts) read(async () => setNotices(await notifications().catch(() => null)));
              }}
            >
              <Bell />
            </button>
            {alerts && (
              <div className="box notices">
                {reading ? "Loading…" : !notices ? "Notifications unavailable." : <>
                <Link href="/admin?tab=orders">
                  {notices.pending} pending orders
                </Link>
                <Link href="/admin?tab=payments">
                  {notices.unpaid} awaiting payment
                </Link>
                <Link href="/admin?tab=inquiries">
                  {notices.inquiries} inquiries
                </Link>
                </>}
              </div>
            )}
          </div>
        </div>
        {params.error && (
          <p role="alert">
            {params.error === "409" && tab === "payments"
              ? "Refund not saved. Check the remaining amount and transaction reference."
              : params.error === "409"
                ? "Product changed or code unavailable. Reload before trying again."
                : "Unable to save. Check your fields and try again."}
          </p>
        )}
        {params.saved === "cleanup" ? (
          <p role="alert">Product saved. Some photos could not be deleted from Cloudinary. Save this product again to retry.</p>
        ) : tab !== "products" && params.saved && <p role="status">Changes saved.</p>}
        {editing ? (
          <Editor saving={saving} requestId={requestId} onPreparing={setPreparing} item={item} page={page} rate={data.rate?.value} />
        ) : order ? (
          <OrderDetail pending={pending}
            order={order}
            tab={tab}
            page={page}
            products={data.products}
          />
        ) : tab === "staff" ? (
          <Team transition={listTransition}
            data={data.team}
            adding={adding}
            onClose={() => setAdding(false)}
          />
        ) : tab === "receiving" ? (
          <Receiving accounts={data.receiving} />
        ) : tab === "dashboard" ? (
          <Dashboard saving={saving} data={data} days={days} />
        ) : (
          <Lists transition={listTransition} saved={params.saved} data={data} tab={tab} page={page} />
        )}
        {!editing && !order && count > data.limit && (
          <div className="tools">
            {page > 1 && (
              <Link href={"/admin?tab=" + tab + "&page=" + (page - 1)}>
                Previous batch
              </Link>
            )}
            Batch {page} of {Math.ceil(count / data.limit)}
            {count > page * data.limit && (
              <Link href={"/admin?tab=" + tab + "&page=" + (page + 1)}>
                Next batch
              </Link>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
