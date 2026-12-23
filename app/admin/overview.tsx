import { useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import {
  Data,
  day,
  money,
  numberOf,
  payment,
  Metrics,
  Table,
  Tag,
} from "./shared";
import { staffAction } from "./actions";

export function Dashboard({ data: d, days, saving }: { data: Data; days: number; saving: boolean }) {
  const [edit, setEdit] = useState(false);
  const now = Date.now();
  const bars = Array.from({ length: days }, (_, i) => {
    const t = now - (days - i - 1) * 86400000;
    return {
      label: new Date(t).toLocaleDateString("en-GB", {
        timeZone: "Asia/Karachi",
        ...(days === 7 ? { weekday: "short" } : { day: "numeric" }),
      }),
      amount: d.sales.find((s) => s._id === day(t))?.total ?? 0,
    };
  });
  const max = Math.max(1, ...bars.map((b) => b.amount));
  return (
    <>
      <Metrics
        rows={[
          ["Today’s sales", money(bars.at(-1)?.amount), "Verified payments"],
          [
            "New orders",
            d.today,
            d.pending + " need processing",
          ],
          [
            "Pending payments",
            d.outstanding.count,
            money(d.outstanding.amount) + " to verify",
          ],
          ["Cancelled orders", d.cancelled, "All time"],
        ]}
      />
      <div className="mjGrid dashboardGrid">
        <div className="salesColumn">
        <section className="box">
          <h2>Sales overview</h2>
          <p>Revenue for the last {days} days (PKR)</p>
          <div className="bars" data-days={days}>
            {bars.map((b, i) => (
              <div key={i} title={money(b.amount)}>
                {days === 7 && <span>{money(b.amount)}</span>}
                <div
                  style={{
                    height: Math.max(1, (135 * b.amount) / max),
                    background: b.amount === max ? "var(--green)" : "#dac18b",
                  }}
                />
                <div className="barDate">
                  {days < 20 || i % 3 === 0 ? b.label : null}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="box">
          <Link className="view" href="/admin?tab=orders">
            View all
          </Link>
          <h2>Recent orders</h2>
          <p>Latest customer orders</p>
          <Table columns={["Order", "Customer", "Total", "Payment", "Status"]}>
            {d.orders.slice(0, 5).map((o) => (
              <tr key={o._id}>
                <td data-label="Order">
                  <Link href={"/admin?tab=orders&order=" + o._id}>
                    {numberOf(o)}
                  </Link>
                </td>
                <td data-label="Customer">{o.customer?.name}</td>
                <td data-label="Total">{money(o.total)}</td>
                <td data-label="Payment">
                  <Tag value={payment(o)} />
                </td>
                <td data-label="Status">
                  <Tag value={o.status} />
                </td>
              </tr>
            ))}
          </Table>
          {!d.orders.length && <p>No orders yet.</p>}
        </section>
        </div>
        <section className="box">
          <h2>Today’s gold rate</h2>
          <p>
            Per tola ·{" "}
            {d.rate
              ? "Updated " +
                new Date(d.rate.updatedAt).toLocaleString("en-GB", {
                  timeZone: "Asia/Karachi",
                })
              : "Set your shop rate"}
          </p>
          {[24, 22, 21, 18].map((k) => (
            <div className="rate" key={k}>
              {k}K Gold{" "}
              <strong>
                {d.rate ? money(Math.round((d.rate.value * k) / 24)) : "—"}
              </strong>
            </div>
          ))}
          {!edit && <button disabled={saving} className="goldBtn" onClick={() => setEdit(true)}>
            <Pencil /> Update Gold Rate
          </button>}
          {edit && (
            <form data-panel-save inert={saving} className="goldRateForm" action={staffAction}>
              <input type="hidden" name="action" value="rate" />
              <label>
                24K gold per tola (PKR)
                <input
                  type="number"
                  name="rate"
                  defaultValue={d.rate?.value}
                  min="1"
                  max="1000000000"
                  required
                />
              </label>
              <div className="tools">
                <button data-action="secondary" type="button" disabled={saving} onClick={()=>setEdit(false)}>Cancel</button>
                <button disabled={saving} className="primary">{saving ? "Saving…" : "Save rate"}</button>
              </div>
            </form>
          )}
          <p>Saving recalculates prices for all products with automatic pricing.</p>
        </section>
      </div>
    </>
  );
}
