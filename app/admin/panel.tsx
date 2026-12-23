"use client";
import {Avatar} from "./avatar";
import { AdminNavigation, Brand } from "./navigation";
import {ChatBadge} from "../../components/chat-badge";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  Users,
  Landmark, Tags,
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
import { Data, numberOf, date, statusOptions } from "./shared";
import dynamic from "next/dynamic";
import { OrderRequests } from "../../components/order-requests";
import { Skeleton } from "../../components/loading";

const loading = () => <Skeleton />;
const Dashboard = dynamic(() => import("./overview").then(m => m.Dashboard), { loading });
const Profile=dynamic(()=>import("../../components/profile").then(m=>m.Profile),{loading});
const Chat=dynamic(()=>import("../../components/chat").then(m=>m.Chat),{loading});
const Lists = dynamic(() => import("./lists").then(m => m.Lists), { loading });
const Receiving = dynamic(() => import("./receiving").then(m => m.Receiving), { loading });
const Categories = dynamic(()=>import("./categories").then(m=>m.Categories),{loading});
const Team = dynamic(() => import("./team").then(m => m.Team), { loading });
const Editor = dynamic(() => import("./details").then(m => m.Editor), { loading });
const OrderDetail = dynamic(() => import("./details").then(m => m.OrderDetail), { loading });

export { Brand } from "./navigation";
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
  ["categories","Categories",Tags,""],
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
    "",
  ],
  ["staff", "Staff", Users, "Shop team and panel access."],
  [
    "receiving",
    "Receiving Accounts",
    Landmark,
    "Manage where customers send payments for their orders.",
  ],
  ["profile","My profile",User,""],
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
  const [orderDirty,setOrderDirty] = useState(false);
  const [preparing, setPreparing] = useState(false);
  function submit(e: FormEvent<HTMLDivElement>) {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute("data-panel-save")) return;
    e.preventDefault();
    if (saving || preparing || (form.id==="order" && !orderDirty)) return;
    const button = (e.nativeEvent as SubmitEvent).submitter;
    const body = new FormData(form, button);
    setOperation(String(body.get("action")));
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
  const notificationsControl = (<>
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
  </>);
  const navigation = (
      <aside className="admin-rail">
        <Link href="/" title="View store">
          <Brand />
        </Link>
        <small>ADMIN PANEL</small>
        <nav aria-label="Admin navigation">
          {sections.filter(([key])=>key!=="profile" && (data.staff?.role==="admin" ||
            !["categories","customers","staff","receiving"].includes(key))).map(([key, title, Icon]) => (
            <Link
              prefetch={false}
              key={key}
              aria-current={tab === key ? "page" : undefined}
              href={"/admin?tab=" + key}
            >
              <Icon />
              {title}{key==="inquiries"&&<ChatBadge/>}
            </Link>
          ))}
        </nav>
        <form action={logout} className="profile">
          <input type="hidden" name="area" value="admin" />
          <Link className="panelProfileLink" href="/admin?tab=profile" title="My profile" aria-current={tab==="profile"?"page":undefined}>
          <Avatar src={data.staff?.avatar?"/api/avatar?v="+data.staff.avatar:undefined} fallback={name.slice(0,1).toUpperCase()}/>
          <div>
            {name}
            <span>
              {data.staff?.role === "admin" ? "Owner / Admin" : "Staff"}
            </span>
          </div>
          </Link>
          <SubmitButton disabled={saving || listBusy} waiting="…" aria-label="Sign out" title="Sign out">
            <LogOut />
          </SubmitButton>
        </form>
      </aside>
  );
  return (
    <div className="management" onSubmitCapture={submit}>
      <AdminNavigation alerts={notificationsControl} dismiss={() => setAlerts(false)}>{navigation}</AdminNavigation>
      <main id="main-content" className="workspace">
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
                {saving ? <button data-action="secondary" disabled>Cancel</button> : <Link data-action="secondary" className="btn" href={link}>Cancel</Link>}
                <button className="primary" form="editor" disabled={saving || preparing} aria-busy={saving || preparing}>
                  {preparing ? "Preparing photos…" : saving ? item ? "Updating…" : "Saving…" : item ? "Save changes" : "Save product"}
                </button>
              </>
            ) : tab==="categories" ? (
              <button className="primary" onClick={()=>setAdding(true)}><Plus/> Add Category</button>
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
                <button data-action="secondary" onClick={() => window.print()}>Print Invoice</button>
                {!order.paid && <OrderRequests order={order} staff header disabled={saving} />}
                {(order.status !== "Cancelled" || statusOptions(order).length > 1) && (
                  <button disabled={saving || !orderDirty} form="order" className="primary">
                    {saving && orderDirty ? "Saving…" : "Save changes"}
                  </button>
                )}
              </>
            ) : (
              ["orders", "payments", "customers"].includes(tab) && (
                <button data-action="secondary" form="export">Export CSV</button>
              )
            )}
            <div className="desktopAlerts">{notificationsControl}</div>
          </div>
        </div>
        {params.error && (
          <p role="alert">
            {params.error === "409" && tab === "orders" ? "Order changed. Reload before trying again." : params.error === "409" && tab === "payments"
              ? "Refund not saved. Check the remaining amount and transaction reference."
              : params.error === "409"
                ? "Product changed or code unavailable. Reload before trying again."
                : "Unable to save. Check your fields and try again."}
          </p>
        )}
        {params.saved === "cleanup" ? (
          <p role="alert">Product saved. Some photos could not be deleted from Cloudinary. Cleanup will retry automatically.</p>
        ) : null}
        {editing ? (
          <Editor categories={data.categories?.map(c=>c.name)??[]} saving={saving} requestId={requestId} onPreparing={setPreparing} item={item} page={page} rate={data.rate} />
        ) : order ? (
          <OrderDetail key={[order._id,order.proofAt,order.rejected,order.rejectionReason,order.paid].join(":")} pending={pending}
            dirty={orderDirty} setDirty={setOrderDirty}
            order={order}
            tab={tab}
            page={page}
            products={data.products}
          />
        ) : tab==="categories" ? <Categories rows={data.categories??[]} adding={adding} close={()=>setAdding(false)}/> : tab==="profile" && data.profile ? <Profile user={data.profile} panel/> : tab==="inquiries"?(<Chat staff rate={data.rate?.value} customer={/^[a-f0-9]{64}$/.test(params.thread)?params.thread:""}/>): tab === "staff" ? (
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
          <Lists transition={listTransition} data={data} tab={tab} page={page} />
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
