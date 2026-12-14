import { useState, useEffect } from "react";
import { Upload, CheckCircle2 } from "lucide-react";
import { ProductImage } from "../../components/product-image";
import { staffAction } from "./actions";
import {
  Order,
  Item,
  money,
  date,
  payment,
  states,
  Tag,
  purityOf,
  weightOf,
} from "./shared";

export function Editor({
  item: p,
  page,
  rate,
}: {
  item?: Item;
  page: number;
  rate?: number;
}) {
  const [purity, setPurity] = useState(p ? purityOf(p) : "22K");
  const [weight, setWeight] = useState(
    p ? parseFloat(weightOf(p)) || "" : ("" as number | string),
  );
  const [charges, setCharges] = useState(p?.charges ?? 0);
  const [auto, setAuto] = useState(!!(rate && p?.autoPrice));
  const [images, setImages] = useState(
    p?.images?.length ? p.images : p?.imageUrl ? [p.imageUrl] : [],
  );
  const [preview, setPreview] = useState<string[]>([]);
  useEffect(
    () => () => preview.forEach((url) => URL.revokeObjectURL(url)),
    [preview],
  );
  const value =
    Math.round(
      ((((rate || 0) * parseInt(purity)) / 24) * Number(weight)) / 11.664,
    ) || 0;
  return (
    <form action={staffAction} id="editor" className="mjGrid">
      <input type="hidden" name="action" value="product" />
      <input type="hidden" name="id" value={p?._id ?? ""} />
      <input type="hidden" name="page" value={page} />
      <div>
        <section className="box">
          <h2>Basic information</h2>
          <label>
            Product name
            <input
              name="name"
              minLength={2}
              pattern=".*\S.*"
              defaultValue={p?.name}
              placeholder="e.g. Noor Bridal Necklace Set"
              required
              maxLength={120}
            />
          </label>
          <div className="pair">
            <label>
              Category
              <input
                list="categories"
                name="category"
                minLength={2}
                pattern=".*\S.*"
                defaultValue={p?.category}
                placeholder="Necklaces"
                required
                maxLength={60}
              />
            </label>
            <datalist id="categories">
              {[
                "Rings",
                "Necklaces",
                "Earrings",
                "Bangles",
                "Sets",
                "Bridal",
                "Chains",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </datalist>
            <label>
              SKU
              <input
                name="sku"
                defaultValue={p?.sku}
                placeholder="MJ-NK-0142"
                maxLength={60}
              />
            </label>
          </div>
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
          <details>
            <summary>Product URL</summary>
            <input
              aria-label="URL slug"
              name="slug"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              readOnly={!!p}
              defaultValue={p?.slug}
              placeholder="Generated from name"
              maxLength={100}
            />
          </details>
        </section>
        <section className="box">
          <h2>Jewellery details</h2>
          <div className="pair">
            <label>
              Gold purity (karat)
              <select
                name="purity"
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
            </label>
            <label>
              Weight (grams)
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
              Stone / gem
              <input
                name="stone"
                defaultValue={p?.stone}
                placeholder="Diamond, Ruby, None"
                maxLength={80}
              />
            </label>
          </div>
          <div className="pair">
            <label>
              Material
              <input
                name="material"
                key={purity + weight}
                defaultValue={
                  p &&
                  purity === purityOf(p) &&
                  String(weight) === String(parseFloat(weightOf(p)) || "")
                    ? p.material
                    : [
                        purity === "—" ? "" : purity + " Gold",
                        weight ? weight + " g" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")
                }
                maxLength={120}
              />
            </label>
            <label>
              Making charges (PKR)
              <input
                type="number"
                name="charges"
                max="1000000000"
                min="0"
                value={charges}
                onChange={(e) => setCharges(+e.target.value)}
              />
            </label>
          </div>
        </section>
        <section className="box">
          <h2>Pricing & inventory</h2>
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
            <div className="rate">
              Gold value {money(value)}
              <strong>Selling price {money(value + charges)}</strong>
            </div>
          ) : (
            <label>
              Selling price (PKR)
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
          <div className="pair">
            <label>
              Stock quantity
              <input
                type="number"
                min="0"
                name="stock"
                max="1000000000"
                placeholder="Untracked"
                defaultValue={p?.stock ?? ""}
              />
            </label>
            <label>
              Low-stock alert at
              <input
                type="number"
                min="0"
                name="threshold"
                max="1000000000"
                defaultValue={p?.threshold ?? 3}
              />
            </label>
          </div>
        </section>
      </div>
      <div>
        <section className="box">
          <h2>Product images</h2>
          <p>Add up to 6 images</p>
          <label className="drop">
            <Upload />
            Drag & drop or click to upload<p>JPEG, PNG or WebP · 2 MB each</p>
            <input
              type="file"
              name="image"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (
                  files.length + images.length > 6 ||
                  files.some((f) => f.size > 2000000)
                ) {
                  e.target.value = "";
                  setPreview([]);
                  alert("Choose up to six images in total, each under 2 MB.");
                  return;
                }
                setPreview(files.map((f) => URL.createObjectURL(f)));
              }}
            />
          </label>
          <div className="thumbs">
            {images.map((url, i) => (
              <button
                type="button"
                key={i}
                title="Remove image"
                onClick={() => setImages(images.filter((_, n) => i !== n))}
              >
                <input type="hidden" name="existing" value={url} />
                <ProductImage
                  product={{ name: "Product", slug: "", imageUrl: url }}
                />
                ×
              </button>
            ))}
            {preview.map((url) => (
              <img alt="Upload preview" key={url} src={url} />
            ))}
          </div>
        </section>
        <section className="box">
          <h2>Visibility</h2>
          <p>
            {p?.published ? "Active" : "Draft"} · Use the buttons above to save.
          </p>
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
          {p?.demo && (
            <label>
              Replace sample listing with my merchandise and photo
              <input name="replaceDemo" type="checkbox" />
            </label>
          )}
        </section>
      </div>
    </form>
  );
}
export function OrderDetail({
  order: o,
  tab,
  page,
  products,
}: {
  order: Order;
  tab: string;
  page: number;
  products: Item[];
}) {
  const [pay, setPay] = useState(payment(o));
  return (
    <>
      <div className="chips">
        <Tag value={o.status} />
        <Tag value={payment(o)} />
      </div>
      <form action={staffAction} className="mjGrid" id="order">
        <input type="hidden" name="action" value="order" />
        <input type="hidden" name="tab" value={tab} />
        <input type="hidden" name="page" value={page} />
        <input type="hidden" name="id" value={o._id} />
        <input type="hidden" name="proofAt" value={o.proofAt ?? ""} />
        <div>
          <section className="box">
            <h2>Items ({o.items.length})</h2>
            {o.items.map((p) => (
              <div className="line" key={p.slug}>
                <ProductImage
                  product={products.find((x) => x.slug === p.slug) ?? p}
                />
                <div>
                  {p.name}
                  <p>{p.slug}</p>
                </div>
                Qty {p.quantity ?? 1}{" "}
                <strong>{money((p.price ?? 0) * (p.quantity ?? 1))}</strong>
              </div>
            ))}
            <hr />
            <div className="line">
              Subtotal <span />
              {money(o.total)}
            </div>
            <div className="line">
              Total <span />
              <h2>{money(o.total)}</h2>
            </div>
          </section>
          <section className="box internal">
            <h2>Order history</h2>
            {[
              { event: "Order placed", at: o.createdAt },
              ...(o.history ?? []),
            ].map((h, i) => (
              <div key={i} className="line">
                <CheckCircle2 />
                <div>
                  {h.event}
                  <p>
                    {date(h.at)} ·{" "}
                    {new Date(h.at).toLocaleTimeString("en-GB", {
                      timeZone: "Asia/Karachi",
                    })}{" "}
                    PKT
                  </p>
                </div>
              </div>
            ))}
          </section>
        </div>
        <div>
          <section className="box internal">
            <h2>Payment verification</h2>
            <div className="line">
              Method
              <span />
              <strong>{o.method || "COD"}</strong>
            </div>
            {o.proofAt && (
              <a href={"/api/proofs/" + o._id} target="_blank" rel="noreferrer">
                <small>Payment receipt · Open full size</small>
                <img
                  alt="Payment receipt"
                  className="payment-proof"
                  src={"/api/proofs/" + o._id}
                />
              </a>
            )}
            <div className="line">
              Amount due
              <span />
              <strong>
                {money(o.paid || pay === "Verified" ? 0 : o.total)}
              </strong>
            </div>
            <Tag value={pay} />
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
                  o.paid || (!!o.method && o.method !== "COD" && !o.proofAt)
                }
              >
                Verify Payment
              </button>
              <button
                type="button"
                className="danger"
                onClick={() => setPay("Rejected")}
                disabled={o.paid || !o.proofAt}
              >
                Reject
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
              <select name="status" defaultValue={o.status}>
                {states.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Courier tracking number
              <input
                name="tracking"
                defaultValue={o.tracking}
                maxLength={100}
                placeholder="Add when shipped"
              />
            </label>
            <label>
              Internal note
              <textarea
                name="note"
                rows={3}
                maxLength={1000}
                defaultValue={o.note}
                placeholder="Visible to staff only..."
              />
            </label>
            <button className="sand">Save Changes</button>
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
            <form className="refundForm" action={staffAction}>
              <input type="hidden" name="action" value="refund" />
              <input type="hidden" name="page" value={page} />
              <input type="hidden" name="id" value={o._id} />
              <input type="hidden" name="previous" value={o.refunded ?? 0} />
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
              <button className="primary">Record refund</button>
            </form>
          )}
        </section>
      )}
    </>
  );
}
