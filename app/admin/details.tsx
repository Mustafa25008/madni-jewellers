import { useState } from "react";
import { ChevronDown, Check, X } from "lucide-react";
import { ProductPhotos } from "./product-photos";
import { OrderedPiece } from "./ordered-piece";
import { OrderRequests } from "../../components/order-requests";
import { staffAction } from "./actions";
import {
  Order,
  Item,
  money,
  date,
  payment,
  states,
  purityOf,
  weightOf,
} from "./shared";

const categories = ["Rings", "Necklaces", "Earrings", "Bangles", "Sets", "Bridal", "Chains"];

export function Editor({
  saving, requestId, onPreparing,
  item: p,
  page,
  rate,
}: {
  saving: boolean;
  requestId: string;
  onPreparing: (value: boolean) => void;
  item?: Item;
  page: number;
  rate?: number;
}) {
  const [category, setCategory] = useState(
    p?.category && !categories.includes(p.category) ? "custom" : p?.category ?? "",
  );
  const [purity, setPurity] = useState(p ? purityOf(p) : "22K");
  const [weight, setWeight] = useState(
    p ? parseFloat(weightOf(p)) || "" : ("" as number | string),
  );
  const [charges, setCharges] = useState(String(p?.charges || ""));
  const [stone, setStone] = useState(p?.stone ?? "");
  const [stonePrice, setStonePrice] = useState(String(p?.stonePrice || ""));
  const hasStone = Boolean(stone.trim());
  const extras = Number(charges) + (hasStone ? Number(stonePrice) : 0);
  const [auto, setAuto] = useState(!!rate && (!p || !!p.autoPrice));
  const value =
    Math.round(
      ((((rate || 0) * parseInt(purity)) / 24) * Number(weight)) / 11.664,
    ) || 0;
  return (
    <form data-panel-save inert={saving} aria-busy={saving} action={staffAction} id="editor" className="mjGrid">
      {!p && <input type="hidden" name="requestId" value={requestId} />}
      <input type="hidden" name="action" value="product" />
      <input type="hidden" name="id" value={p?._id ?? ""} />
      <input type="hidden" name="page" value={page} />
      <div>
        <section className="box">
          <h2>Basic information</h2>
          <div className="pair productBasics">
            <label>
              <span>Product name <span className="requiredMark" aria-hidden="true">*</span></span>
              <input
                name="name"
                minLength={2}
                pattern="\s*\S.*\S\s*"
                defaultValue={p?.name}
                placeholder="e.g. Noor Bridal Necklace Set"
                required
                maxLength={120}
              />
            </label>
            <label>
              <span>Category <span className="requiredMark" aria-hidden="true">*</span></span>
              <span className="editorSelect">
                <select
                  name={category === "custom" ? undefined : "category"}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  <option value="" disabled>Select category</option>
                  {categories.map((c) => <option key={c}>{c}</option>)}
                  <option value="custom">Other (custom)</option>
                </select>
                <ChevronDown aria-hidden="true" size={16} />
              </span>
            </label>
          </div>
          {category === "custom" && (
            <label>
              <span>Custom category <span className="requiredMark" aria-hidden="true">*</span></span>
              <input
                name="category"
                minLength={2}
                pattern="\s*\S.*\S\s*"
                defaultValue={p?.category && !categories.includes(p.category) ? p.category : ""}
                required
                maxLength={60}
              />
            </label>
          )}
          <label>
            Description
            <textarea
              rows={5}
              name="description"
              placeholder="Describe the design, craftsmanship and what is included..."
              defaultValue={p?.description}
              maxLength={4000}
            />
          </label>
        </section>
        <section className="box">
          <h2>Jewellery details</h2>
          <div className="pair">
            <label>
              <span>Gold purity (karat) {auto && <span className="requiredMark" aria-hidden="true">*</span>}</span>
              <span className="editorSelect">
                <select
                  name="purity"
                  required={auto}
                  value={purity}
                  onChange={(e) => {
                    setPurity(e.target.value);
                    if (e.target.value === "—") setAuto(false);
                  }}
                >
                  {["—", "24K", "22K", "21K", "18K"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" size={16} />
              </span>
            </label>
            <label>
              <span>Weight (grams) {auto && <span className="requiredMark" aria-hidden="true">*</span>}</span>
              <input
                name="weight"
                max="100000"
                type="number"
                step="any"
                min="0.001"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                required={auto}
              />
            </label>
            <label>
              Making charges (PKR)
              <input
                type="number"
                name="charges"
                max="1000000000"
                min="0"
                placeholder="0"
                value={charges}
                onChange={(e) => setCharges(e.target.value.replace(/^0+(?=\d)/, ""))}
              />
            </label>
          </div>
          <div className="pair">
            <label>
              Stone / gem
              <input
                name="stone"
                value={stone}
                onChange={(e) => {
                  setStone(e.target.value);
                  if (!e.target.value.trim()) setStonePrice("");
                }}
                placeholder="Diamond, Ruby"
                maxLength={80}
              />
            </label>
            <label>
              Stone price (PKR)
              <input
                type="number"
                name="stonePrice"
                disabled={!hasStone}
                max="1000000000"
                min="0"
                placeholder="0"
                value={stonePrice}
                onChange={(e) => setStonePrice(e.target.value.replace(/^0+(?=\d)/, ""))}
              />
            </label>
          </div>
        </section>
        <section className="box">
          <h2>Pricing</h2>
          <label className="toggle">
            Auto-calculate price from gold rate
            <input
              type="checkbox"
              name="autoPrice"
              checked={auto}
              disabled={!rate || purity === "—"}
              onChange={(e) => setAuto(e.target.checked)}
            />
          </label>
          {rate && purity === "—" ? (
            <p>Choose a gold purity to enable automatic pricing.</p>
          ) : null}
          {!rate && (
            <p>
              Set the gold rate on the dashboard to enable automatic pricing.
            </p>
          )}
          {auto ? (
            <div className="priceSummary" aria-live="polite">
              <div><span>Gold value ({weight || 0} g @ {purity})</span><b>{money(value)}</b></div>
              <div><span>Making charges</span><b>{money(Number(charges))}</b></div>
              {hasStone && <div><span>Stone / gem</span><b>{money(Number(stonePrice))}</b></div>}
              <div><strong>Selling price</strong><strong>{money(value + extras)}</strong></div>
            </div>
          ) : (
            <label>
              <span>Selling price (PKR) <span className="requiredMark" aria-hidden="true">*</span></span>
              <input
                type="number"
                name="price"
                max="1000000000000"
                min="1"
                required
                defaultValue={p?.price}
              />
            </label>
          )}
        </section>
      </div>
      <div>
        {p?.updatedAt && <input type="hidden" name="revision" value={p.updatedAt} />}
        <ProductPhotos onPreparing={onPreparing} item={p} />
        <section className="box">
          <h2>Visibility</h2>
          <label>
            Status
            <span className="editorSelect">
              <select name="published" defaultValue={p && !p.published ? "off" : "on"}>
                <option value="on">Active</option>
                <option value="off">Disabled</option>
              </select>
              <ChevronDown aria-hidden="true" size={16} />
            </span>
          </label>
          <label className="toggle">
            Featured on home page
            <input
              type="checkbox"
              name="featured"
              defaultChecked={p?.featured}
            />
          </label>
          <label className="toggle">
            Show as new arrival
            <input type="checkbox" name="arrival" defaultChecked={p?.arrival} />
          </label>
          <label className="toggle">
            Allow Cash on Delivery
            <input type="checkbox" name="allowCod" defaultChecked={p?.allowCod} />
          </label>
        </section>
      </div>
    </form>
  );
}
function OrderHistory({ order }: { order: Order }) {
  const upcoming = order.request && ["Pending","Approved","Returned"].includes(order.request.state) ? [] : states.slice(states.indexOf(order.status) + 1, -1);
  const timeline: NonNullable<Order["history"]> = [...(order.history ?? [])];
  if (!timeline.some(entry => entry.event === "Order placed"))
    timeline.unshift({ event: "Order placed", at: order.createdAt });
  const format = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
    hour12: true, timeZone: "Asia/Karachi",
  });
  return (
    <section className="box internal">
      <h2>Order history</h2>
      <ol className="orderTimeline">
        {timeline.map(({ event, at, actorName, role, reason }, index) => (
          <li key={index}>
            <span><Check aria-hidden="true" /></span>
            <div><strong>{event}</strong>
              {actorName && <small>{actorName} · {role}</small>}
              {reason && <p>{reason}</p>}
              <time dateTime={at}>{format.format(new Date(at)).replace(/(am|pm)$/, m => m.toUpperCase())}</time></div>
          </li>
        ))}
        {payment(order) === "Pending verification" && (
          <li className="needsReview">
            <span><Check aria-hidden="true" /></span>
            <div>Awaiting payment verification<small>Action required</small></div>
          </li>
        )}
        {upcoming.length > 0 && order.status !== "Cancelled" && (
          <li className="upcoming"><span /><div>{upcoming.join(" → ")}<small>Pending</small></div></li>
        )}
      </ol>
    </section>
  );
}

export function OrderDetail({
  pending,
  order: o,
  tab,
  page,
  products,
}: {
  pending: string;
  order: Order;
  tab: string;
  page: number;
  products: Item[];
}) {
  const [pay, setPay] = useState(payment(o));
  const subtotal = o.items.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0);
  const delivery = o.total - subtotal;
  return (
    <>
      <div className="chips orderBadges">
        <span className={"tag " + o.status}>Order: {o.status}</span>
        <span className={"tag " + payment(o)}>Payment: {payment(o)}</span>
      </div>
      <OrderRequests key={o._id + o.status + o.request?.state} order={o} staff disabled={!!pending} />
      <form data-panel-save inert={!!pending} action={staffAction} className="mjGrid" id="order">
        <input type="hidden" name="previous" value={o.status} />
        <input type="hidden" name="action" value="order" />
        <input type="hidden" name="tab" value={tab} />
        <input type="hidden" name="page" value={page} />
        <input type="hidden" name="id" value={o._id} />
        <input type="hidden" name="proofAt" value={o.proofAt ?? ""} />
        <div>
          <section className="box orderItems">
            <h2>Items ({o.items.length})</h2>
            {o.items.map((item, index) => (
              <OrderedPiece key={index} item={item} current={products.find(p => p.slug === item.slug)} />
            ))}
            <dl className="orderAmounts">
              <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
              <div><dt>Delivery</dt><dd>{delivery ? money(delivery) : "Free"}</dd></div>
              <div><dt>Total</dt><dd>{money(o.total)}</dd></div>
            </dl>
          </section>
          <OrderHistory order={o} />
        </div>
        <div>
          <section className="box internal paymentVerification">
            <h2>Payment verification</h2>
            <dl>
              <div><dt>Method</dt><dd>{o.method || "COD"}</dd></div>
              <div><dt>Amount due</dt><dd>{money(o.paid || pay === "Verified" ? 0 : o.total)}</dd></div>
            </dl>
            {o.proofAt && (
              <a href={"/api/proofs/" + o._id} target="_blank" rel="noreferrer"
                aria-label="Open payment receipt in a new tab">
                <img alt="Payment receipt" className="payment-proof" src={"/api/proofs/" + o._id} />
              </a>
            )}
            <input
              type="hidden"
              name="paid"
              value={o.paid || pay === "Verified" ? "on" : "off"}
            />
            <input
              type="hidden"
              name="rejected"
              value={pay === "Rejected" ? "on" : "off"}
            />
            <div className="pair">
              <button
                type="button"
                className="primary"
                onClick={() => setPay("Verified")}
                disabled={
                  o.paid || (o.status === "Cancelled" && (!o.proofAt || o.rejected)) || (!!o.method && o.method !== "COD" && !o.proofAt)
                }
              >
                <Check aria-hidden="true" /> Verify Payment
              </button>
              <button
                type="button"
                className="danger"
                onClick={() => setPay("Rejected")}
                disabled={o.paid || !o.proofAt || (o.status === "Cancelled" && o.rejected)}
              >
                <X aria-hidden="true" /> Reject
              </button>
            </div>
            {pay !== payment(o) && (
              <p>Save changes to confirm payment status.</p>
            )}
          </section>
          <section className="box internal">
            <h2>Update order</h2>
            <label>
              Order status
              <span className="editorSelect">
                <select key={o.status} name="status" defaultValue={o.status}>
                  {states.filter(s => s === o.status || (s !== "Cancelled" && states.indexOf(s) > states.indexOf(o.status)
                    && !["Pending","Approved","Returned"].includes(o.request?.state ?? "")))
                    .map(s => <option key={s}>{s}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </label>
            <label>
              Courier tracking number
              <input
                name="tracking" readOnly={o.status === "Cancelled"}
                defaultValue={o.tracking}
                maxLength={100}
                placeholder="Add when shipped"
              />
            </label>
            <label>
              Reason for change{pay === "Rejected" && !o.rejected ? " *" : " (optional)"}
              <input name="reason" maxLength={500} minLength={3} required={pay === "Rejected" && !o.rejected}
                placeholder="Recorded in order history" />
            </label>
            <label>
              Internal note
              <textarea
                name="note" readOnly={o.status === "Cancelled"}
                rows={3}
                maxLength={1000}
                defaultValue={o.note}
                placeholder="Visible to staff only..."
              />
            </label>
            <button disabled={!!pending || (o.status === "Cancelled" && pay === payment(o))} className="sand">{pending === "order" ? "Updating…" : "Save Changes"}</button>
          </section>
          <section className="box">
            <h2>Customer & delivery</h2>
            <p>
              {o.customer?.name}
              <br />
              {o.customer?.email}
              <br />
              {o.phone}
            </p>
            <hr />
            <p>{o.address}</p>
          </section>
        </div>
      </form>
      {o.paid && (
        <section className="box internal">
          <h2>Manual refunds</h2>
          {o.refunds?.map((r) => (
            <p key={r.reference}>
              {date(r.at)} · {money(r.amount)} · {r.reference}
            </p>
          ))}
          <p>
            Refunded {money(o.refunded ?? 0)} · Remaining{" "}
            {money(o.total - (o.refunded ?? 0))}
          </p>
          {(o.refunded ?? 0) < o.total && (
            <form data-panel-save inert={!!pending} className="refundForm" action={staffAction}>
              <input type="hidden" name="action" value="refund" />
              <input type="hidden" name="page" value={page} />
              <input type="hidden" name="id" value={o._id} />
              <input type="hidden" name="previous" value={o.refunded ?? 0} />
              <label>
                Refund reason (optional)
                <input name="reason" maxLength={500} />
              </label>
              <label>
                Refund amount (PKR)
                <input
                  type="number"
                  name="amount"
                  min="1"
                  max={o.total - (o.refunded ?? 0)}
                  required
                />
              </label>
              <label>
                Transaction reference
                <input
                  name="reference"
                  pattern="[A-Za-z0-9][A-Za-z0-9.\/_\-]{2,79}"
                  minLength={3}
                  maxLength={80}
                  required
                />
              </label>
              <label className="toggle">
                I already returned this amount to the customer. This entry
                cannot be undone.
                <input type="checkbox" name="confirmed" required />
              </label>
              <button disabled={!!pending} className="primary">{pending === "refund" ? "Recording…" : "Record refund"}</button>
            </form>
          )}
        </section>
      )}
    </>
  );
}
