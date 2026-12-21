import { Profile } from "./profile";
import Link from "next/link";
import { Check, CheckCircle, FileWarning, ArrowRight, ExternalLink } from "lucide-react";
import type { Product } from "../lib/catalog";
import type { Shopper } from "../lib/shopper";
import { money } from "../lib/bag";
import { Summary, Steps } from "./store-summary";
import { Invoice, OrderRefresh, Reorder } from "./reorder";
import { ProductImage } from "./product-image";
import { OrderRequests, type OrderRequest } from "./order-requests";
import { OrderConfirmation } from "./checkout-fields";

export type StoreOrder = {
  orderNumber: string;
  _id: string;
  createdAt: string;
  items: Product[];
  total: number;
  status: string;
  method?: string;
  proofAt?: string;
  rejected?: boolean;
  rejectionReason?: string;
  paid: boolean;
  paidAt?: string;
  refunded?: number;
  request?: OrderRequest;
  tracking?: string;
  recipient?: string;
  address?: string;
  phone?: string;
  delivery?: string;
  receivingVersion?: string;
  progress?: { event: string; at: string }[];
};
const date = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
function payment(o: StoreOrder) {
  return o.paid
    ? "Paid · Verified"
    : o.status === "Cancelled"
      ? "Cancelled"
      : o.rejected
        ? "Proof rejected"
        : o.proofAt
          ? "Pending verification"
          : o.method && o.method !== "COD"
            ? "Awaiting payment"
            : "Pay on delivery";
}
export function ProofNotice({order, compact=false}:{order:StoreOrder;compact?:boolean}) {
  if (!order.rejected || order.paid) return null;
  const canUpload = order.status !== "Cancelled" && order.method && order.method !== "COD";
  return <div className="proofNotice">
    <FileWarning aria-hidden="true" size={22}/>
    <div>
      <strong>Payment proof rejected</strong>
      <p>{order.rejectionReason || "We couldn’t verify this receipt. Contact the shop if you need help."}</p>
      {!compact && order.proofAt && <a href={"/api/proofs/"+order._id} target="_blank" rel="noreferrer">
        View rejected receipt <ExternalLink size={15} aria-hidden="true"/>
      </a>}
      {compact && canUpload && <Link href={"/orders?order="+order.orderNumber+"#replace-proof"}>
        Review receipt <ArrowRight size={16} aria-hidden="true"/>
      </Link>}
    </div>
  </div>;
}

function Badge({ o }: { o: StoreOrder }) {
  return (
    <span className={"orderBadge " + o.status}>
      {o.status === "Pending" && !o.paid ? payment(o) : o.status}
    </span>
  );
}
export function Orders({
  user,
  orders,
  view,
  filter,
}: {
  user: Shopper | null;
  orders: StoreOrder[];
  view?: string;
  filter?: string;
}) {
  const rows = orders.filter((o) =>
    filter === "Active"
      ? !["Delivered", "Cancelled"].includes(o.status)
      : ["Delivered", "Cancelled"].includes(filter || "")
        ? o.status === filter
        : true,
  );
  return (
    <section className="storePage container">
      {view!=="profile" && <OrderRefresh/>}
      <div className="crumb">
        <Link href="/">Home</Link> › My Account › {view==="profile"?"Profile":"My Orders"}
      </div>
      <div className="accountContent">
        {view === "profile" ? (user ? <Profile user={user}/> : <p>Profile unavailable. Please try again.</p>) : (
          <div>
            <h1>My Orders</h1>
            <div className="pills">
              {["All", "Active", "Delivered", "Cancelled"].map((f) => (
                <Link
                  aria-current={(filter || "All") === f ? "page" : undefined}
                  key={f}
                  href={"/orders?filter=" + f}
                >
                  {f}
                </Link>
              ))}
            </div>
            {!rows.length && (
              <p>
                No orders here yet. <Link href="/catalog">Shop jewellery</Link>
              </p>
            )}
            {rows.map((o) => (
              <article key={o._id} className="panel orderCard">
                <div className="row">
                  <div>
                    <strong>Order {o.orderNumber}</strong>
                    <p>Placed on {date(o.createdAt)}</p>
                  </div>
                  <Badge o={o} />
                </div>
                <div className="row">
                  <div className="thumbs">
                    {o.items.slice(0, 3).map((item, i) => (
                      <ProductImage key={i} product={item} width={128} />
                    ))}
                    {o.items.length > 3 && "+" + (o.items.length - 3)}
                  </div>
                  <div>
                    Total
                    <br />
                    <strong>{money(o.total)}</strong>
                  </div>
                  <div className="actions">
                    <Link className="button outline" href={"/orders?order=" + o.orderNumber}>
                      View Details
                    </Link>
                    {o.status !== "Cancelled" && !o.items.some(p=>/^custom-[a-f0-9]{24}$/.test(p.slug)) && <Reorder items={o.items} />}
                  </div>
                </div>
                <ProofNotice order={o} compact/>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function OrderView({
  o,
  placed,
  user,
  children,
}: {
  o: StoreOrder;
  placed: boolean;
  user: Shopper | null;
  children: React.ReactNode;
}) {
  const person = o.recipient || user?.name;
  const address = (
    <div className="panel">
      <h2>{o.delivery === "Pickup" ? "Showroom pickup" : "Delivery address"}</h2>
      {person}
      <p>
        {o.address}
        <br />
        {o.phone}
      </p>
    </div>
  );
  const pay = (
    <div className="panel">
      <h2>Payment</h2>
      <b>{o.method || "COD"}</b>
      <p>{payment(o)}</p>
      {!!o.refunded && <p>Refunded · {money(o.refunded)}</p>}
    </div>
  );
  const link = "/orders?order=" + o.orderNumber;
  if (placed)
    return (
      <section className="container storePage confirmation">
        <OrderConfirmation slugs={o.items.map((i) => i.slug)} />
        <Steps complete />
        <CheckCircle className="successMark" />
        <h1>Thank you{person ? ", " + person.split(" ")[0] : ""}!</h1>
        <p>
          Your order {o.orderNumber} was placed on {date(o.createdAt)}.
        </p>
        {!o.rejected && !o.paid && o.method && o.method !== "COD" && (
          <p className="guestNote">{payment(o)} · The shop will verify your transfer.</p>
        )}
        <div className="trio">
          {address}
          {pay}
          <div className="panel">
            <h2>Delivery method</h2>
            {o.delivery === "Pickup" ? "Showroom pickup" : "Insured home delivery"}
            <p>Track updates in My Orders.</p>
          </div>
        </div>
        <Summary items={o.items} total={o.total} />
        {children}
        <div className="actions">
          <Link className="button" href={link}>
            Track My Order
          </Link>
          <Link className="button outline" href="/catalog">
            Continue Shopping
          </Link>
        </div>
      </section>
    );
  const stages = ["Pending", "Processing", "Shipped", "Delivered"];
  const transfer = !!o.method && o.method !== "COD";
  const held = transfer && !o.paid;
  const progress = [
    { label: "Order placed", at: o.createdAt, done: true },
    ...(!transfer
      ? []
      : [{ label: o.paid ? "Payment verified" : "Payment review", at: o.paidAt, done: o.paid }]),
    ...stages
      .slice(1)
      .map((label, i) => ({
        label,
        done: !held && stages.indexOf(o.status) > i,
        at: held || stages.indexOf(o.status) <= i ? undefined : o.progress?.findLast(e => e.event === label)?.at,
      })),
  ];
  return (
    <section className="container storePage orderView">
      <OrderRefresh/>
      <div className="crumb">
        <Link href="/">Home</Link> › <Link href="/orders">My Orders</Link> › {o.orderNumber}
      </div>
      <div className="row">
        <h1>
          Order {o.orderNumber} <Badge o={o} />
        </h1>
        <div className="orderTools">
          <Invoice />
          {o.status !== "Shipped" && <OrderRequests order={o} actionsOnly />}
        </div>
      </div>
      <section className="panel track">
        <h2>Order progress</h2>
        {o.status === "Cancelled" ? (
          <p>Cancelled · Placed on {date(o.createdAt)}</p>
        ) : (
          <ol>
            {progress.map((s) => (
              <li key={s.label} className={s.done ? "done" : s.label==="Payment review" ? "reviewStep" : ""}>
                <b>{s.done ? <Check /> : s.label==="Payment review" && o.rejected ? "!" : null}</b>
                {s.label}
                <p>{s.label==="Payment review" ? o.rejected ? "Receipt rejected" : o.proofAt ? "Under review" : "Awaiting receipt" :
                  s.at ? date(s.at) : s.done ? "Complete" : "Pending"}</p>
              </li>
            ))}
          </ol>
        )}
        {held && !["Pending","Cancelled"].includes(o.status) &&
          <p>Recorded order status: {o.status}. Payment verification is still outstanding.</p>}
        {o.tracking && <p>Courier tracking number · {o.tracking}</p>}
      </section>
      <OrderRequests order={o} />
      <div className="split">
        <div className="stack">
          <Summary items={o.items} total={o.total} title="Items" />
          {children}
        </div>
        <div className="stack">
          {address}
          {pay}
          <div className="panel help">
            <h2>Need help?</h2>
            <Link className="sandBtn wide" href={"/contact?order=" + o.orderNumber}>
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
