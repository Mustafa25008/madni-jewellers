import { ProductImage } from "./product-image";
import { money } from "../lib/bag";
import type { Product } from "../lib/catalog";
import { Check } from "lucide-react";

export function Steps({ complete = false }: { complete?: boolean }) {
  return (
    <div className="steps">
      <span>
        <b>
          <Check />
        </b>
        Cart
      </span>
      <i />
      <span>
        <b>{complete ? <Check /> : 2}</b>Shipping &amp; Payment
      </span>
      <i />
      <span className={complete ? "" : "future"}>
        <b>3</b>Confirmation
      </span>
    </div>
  );
}
export function Totals({ total }: { total: number }) {
  return (
    <div className="totals">
      <div>
        Subtotal <b>{money(total)}</b>
      </div>
      <div>
        Delivery <b>Free</b>
      </div>
      <div>
        Total <strong>{money(total)}</strong>
      </div>
    </div>
  );
}
export function Summary({
  items,
  total,
  title = "Order summary",
  children,
}: {
  items: Product[];
  total: number;
  title?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="panel summary">
      <h2>{title}</h2>
      {items.map((item, i) => (
        <div className="summaryItem" key={i}>
          <ProductImage product={item} width={128} />
          <div>
            {item.name}
            <p>
              {item.material} · Qty {item.quantity ?? 1}
            </p>
          </div>
          <b>{money((item.price ?? 0) * (item.quantity ?? 1))}</b>
        </div>
      ))}
      <Totals total={total} />
      {children}
    </section>
  );
}
