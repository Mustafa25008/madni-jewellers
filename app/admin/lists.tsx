import {Avatar} from "./avatar";
import Link from "next/link";
import { useExclusiveTransition } from "../../components/submission";
import { useState, useRef, useEffect, startTransition } from "react";
import { Eye, Pencil, Search, Trash2, ChevronDown, X } from "lucide-react";
import { ProductImage } from "../../components/product-image";
import {
  Data,
  day,
  date,
  money,
  numberOf,
  payment,
  awaitingTransfer,
  statusOptions,
  states,
  Metrics,
  Table,
  Tag,
  statusOf,
  purityOf,
  weightOf,
} from "./shared";
import { RequestDialog } from "../../components/order-requests";
import { toast as notify } from "../../components/feedback";
import { changeOrderStatus, changeProduct } from "./actions";
import dynamic from "next/dynamic";
const ProductView = dynamic(() => import("./product-view").then(m => m.ProductView), { loading: () => <p role="status">Loading product…</p> });

function OrderStatus({ order, label, notify, report }: {
  order: Data["orders"][number]; label: string;
  notify: (message: string) => void; report: (message: string) => void;
}) {
  const { _id:id, status:value } = order;
  const held = awaitingTransfer(order);
  const choices = statusOptions(order,true);
  const [busy, start] = useExclusiveTransition();
  const [cancel, setCancel] = useState(false);
  const [next, setNext] = useState(value);
  const shown = busy ? next : value;
  function change(status: string) {
    if (busy || status === value) return;
    if (status === "Cancelled") return setCancel(true);
    setNext(status);
    report("");
    start(async () => {
      const code = await changeOrderStatus(id, value, status).catch(() => 503);
      if (code === 200) notify(label + " updated to " + status + ".");
      else report(label + (code === 409 ? " changed. Check the latest status." : " could not be updated. Please try again."));
    });
  }
  return (
    <>
    <span className={"orderStatus tag " + shown} title={held ? "Verify payment in order details first" : undefined}>
      <select aria-label={"Order status for " + label + (held ? " — awaiting payment verification" : "")} disabled={busy || choices.length < 2} aria-busy={busy}
        value={shown} onChange={event => change(event.target.value)}>
        {choices.map(state => <option key={state}>{state}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={15} />
      {busy && <small role="status">Updating…</small>}
    </span>
    {cancel && <RequestDialog staff operation="cancel" order={{_id:id,orderNumber:label,status:value}} close={ok => {
      setCancel(false);
      if (ok) notify(label + " cancelled.");
    }} />}
    </>
  );
}

export function Lists({
  data: d,
  page,
  tab,
  transition,
}: {
  transition: ReturnType<typeof useExclusiveTransition>;
  data: Data;
  page: number;
  tab: string;
}) {
  const [query, search] = useState(""),
    [filter, select] = useState("All"),
    [options, set] = useState<Record<string, string>>({}),
    [requestedIndex, jump] = useState(0);
  const [customer, view] = useState<Data["customers"][number]>();
  const [product, inspect] = useState<Data["products"][number]>();
  const products = tab === "products",
    customers = tab === "customers",
    payments = tab === "payments",
    orders = tab === "orders";

  const [target, setTarget] = useState<Data["products"][number]>();
  const [error, setError] = useState("");
  const [busy, start] = transition;
  const locks = useRef(new Set<string>());
  const [changing, setChanging] = useState(new Map<string, boolean>());
  // The action can resolve before Next commits the refreshed product list.
  // Keep the confirmed value only for the snapshot that submitted it.
  const [confirmed, setConfirmed] = useState(new Map<string, {
    snapshot: Data["products"][number]; published: boolean;
  }>());
  const setStatusError = (message:string) => notify(message,true);
  const dialog = useRef<HTMLDialogElement>(null);
  const customerDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (customer) customerDialog.current?.showModal();
  }, [customer]);
  useEffect(() => {
    if (target) dialog.current?.showModal();
  }, [target]);

  async function updateStatus(id: string, active: boolean) {
    const item = d.products.find(p => p._id === id);
    if (!item || locks.current.has(id) || changing.has(id) || busy) return;
    locks.current.add(id);
    setChanging(previous => new Map(previous).set(id, active));
    setStatusError("");
    try {
      const status = await changeProduct(id, active ? "activate" : "disable", item.updatedAt);
      if (status === 200) {
        setConfirmed(previous => new Map(previous).set(id, { snapshot: item, published: active }));
        notify(item.name + (active ? " activated." : " disabled."));
      }
      else setStatusError(item.name + ": " + (status === 409
        ? "Product changed. Reload the list before trying again."
        : "Could not update status. Please try again."));
    } catch {
      setStatusError(item.name + ": Could not confirm the change. Reload the list to check.");
    } finally {
      locks.current.delete(id);
      // Release the optimistic value in the same render as the refreshed server rows.
      startTransition(() => setChanging(previous => {
        const next = new Map(previous);
        next.delete(id);
        return next;
      }));
    }
  }

  function deleteProduct(item: Data["products"][number]) {
    if (busy || locks.current.has(item._id)) return;
    setError("");
    start(async () => {
      const status = await changeProduct(item._id, "delete", item.updatedAt).catch(() => 503);
      if (status !== 200 && status !== 202) {
        const text=status === 409 ? "Product changed. Reload the list before trying again."
          : "Could not confirm the change. Reload the list to check.";
        setError(text);
        notify(text,true,dialog.current);
        return;
      }
      setTarget(undefined);
      if (status === 202) notify("Product deleted. Photo cleanup will retry automatically.", true);
      else notify(item.name + " deleted.");
    });
  }
  const link = "/admin?tab=" + tab + "&page=" + page;
  const people = d.customers.slice();
  if (options.Sort === "Oldest") people.reverse();
  if (options.Sort === "Total spent") people.sort((a, b) => b.spent - a.spent);
  const headers = products
    ? [
        "Product",
        "SKU",
        "Category",
        "Purity",
        "Weight",
        "Price",
        "Status",
        "Actions",
      ]
    : customers
      ? [
          "Customer",
          "Email",
          "Phone",
          "Orders",
          "Total spent",
          "Joined",
          "Status",
          "View",
        ]
      : payments
        ? ["Order", "Customer", "Method", "Amount", "Date", "Status", "Actions"]
        : [
            "Order",
            "Customer",
            "Date",
            "Items",
            "Total",
            "Payment",
            "Status",
            "View",
          ];
  const rows = products
    ? d.products.map(item => {
        const saved = confirmed.get(item._id);
        return saved?.snapshot === item ? { ...item, published: saved.published } : item;
      }).map((p) => ({
        cells: [
          p.name,
          p.sku || "—",
          p.category || "—",
          purityOf(p),
          weightOf(p),
          money(p.price),
          changing.has(p._id) ? (changing.get(p._id) ? "Active" : "Disabled") : statusOf(p),
        ],
        key: p._id,
        icon: <ProductImage product={p} width={128} />,
        actions: (
          <>
            <button
              type="button"
              className="square"
              disabled={changing.has(p._id)}
              title="View product"
              aria-label={"View " + p.name}
              aria-haspopup="dialog"
              onClick={() => inspect(p)}
            >
              <Eye />
            </button>
            <Link
              className="square"
              aria-label={"Edit " + p.name}
              aria-disabled={changing.has(p._id)}
              tabIndex={changing.has(p._id) ? -1 : undefined}
              onClick={e => { if (changing.has(p._id)) e.preventDefault(); }}
              prefetch={false}
              href={link + "&edit=" + p._id}
            >
              <Pencil />
            </Link>
            <button type="button" className="square danger" title="Delete product"
              aria-label={"Delete " + p.name} aria-haspopup="dialog" disabled={changing.has(p._id)}
              onClick={() => { setError(""); setTarget(p); }}>
              <Trash2 />
            </button>
          </>
        ),
      }))
    : customers
      ? people.map((c) => ({
          cells: [
            c.name,
            c.email,
            c.phone || "—",
            String(c.orders),
            money(c.spent),
            date(c.createdAt),
            "Active",
          ],
          key: c.email,
          icon: (
            <Avatar className="avatar" src={c.photoId?"/api/avatar?customer="+c.photoId:undefined}
              fallback={c.name.split(" ").map(s=>s[0]).join("").slice(0,2)}/>
          ),
          actions: (
            <button
              className="square"
              aria-label={"View " + c.name}
              type="button"
              aria-haspopup="dialog"
              onClick={() => view(c)}
            >
              <Eye />
            </button>
          ),
        }))
      : d.orders.map((o) => ({
          cells: payments
            ? [
                numberOf(o),
                o.customer?.name || "—",
                o.method||"COD",
                money(o.total),
                date(o.createdAt),
                payment(o),
              ]
            : [
                numberOf(o),
                o.customer?.name || "—",
                date(o.createdAt),
                String(o.items.length),
                money(o.total),
                payment(o),
                o.status,
              ],
          key: o._id,
          icon: null,
          actions: (
            <Link
              className="square"
              aria-label={"View " + numberOf(o)}
              prefetch={false}
              href={link + "&order=" + o._id}
            >
              <Eye />
            </Link>
          ),
        }));
  const tabs = orders
    ? states
    : payments
      ? ["Pending verification", "Awaiting proof", "COD", "Verified", "Partial refund", "Refunded", "Rejected", "Cancelled"]
      : [];
  const filtered = rows.filter(
    (r, i) =>
      (filter === "All" || r.cells.at(-1) === filter) &&
      r.cells
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      Object.entries(options).every(
        ([k, v]) =>
          v === "All" ||
          k === "Sort" ||
          (k === "Date"
            ? Date.now() - Date.parse(d.orders[i].createdAt) <=
              parseInt(v) * 86400000
            : r.cells[headers.indexOf(k)] === v),
      ),
  );
  const index = Math.min(requestedIndex, Math.max(0, Math.ceil(filtered.length / 8) - 1));
  function csv() {
    const blob = new Blob(
      [
        [headers.slice(0, -1), ...filtered.map((r) => r.cells)]
          .map((row) =>
            row
              .map(
                (v) =>
                  '"' +
                  (/^[\s]*[+@=-]/.test(v) ? "'" : "") +
                  v.replaceAll('"', '""') +
                  '"',
              )
              .join(","),
          )
          .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = tab + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const sum = (list: Data["orders"]) =>
    money(list.reduce((n, o) => n + o.total, 0));
  const pending = d.orders.filter((o) => payment(o) === "Pending verification");

  return (
    <>
      <form
        id="export"
        onSubmit={(e) => {
          e.preventDefault();
          csv();
        }}
      />
      {payments && (
        <Metrics
          rows={[
            [
              "Net sales this month", money(d.sales.filter(s=>s._id.startsWith(day(Date.now()).slice(0,7))).reduce((n,s)=>n+s.total,0)), "After recorded refunds",
            ],
            [
              "Awaiting verification",
              pending.length + " payments",
              sum(pending) + " pending",
            ],
            [
              "Verified",
              d.orders.filter((o) => o.paid).length,
              "Payments received",
            ],
            [
              "Refunded",
              money(d.orders.reduce((n,o)=>n+(o.refunded??0),0)),
              "Recorded in this batch",
            ],
          ]}
        />
      )}
      {!!tabs.length && (
        <div className="chips">
          {["All", ...tabs].map((t) => (
            <button
              key={t}
              aria-pressed={filter === t}
              onClick={() => {
                select(t);
                jump(0);
              }}
            >
              {t}　
              {t === "All"
                ? rows.length
                : rows.filter((r) => r.cells.at(-1) === t).length}
            </button>
          ))}
        </div>
      )}
      <div className={orders ? "filters orderFilters" : products ? "filters productFilters" : "filters"}>
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              jump(0);
            }}
            placeholder={
              products
                ? "Search by name or SKU..."
                : customers
                  ? "Search by name, email or phone..."
                  : "Search by order number or customer..."
            }
          />
        </label>
        {(products
          ? ["Category", "Purity", "Status"]
          : customers
            ? ["Sort"]
            : orders
              ? ["Payment", "Date"]
              : []
        ).map((k) => (
          <label key={k}>
            <span>{k}</span>
            <select
              value={options[k]}
              onChange={(e) => {
                set({ ...options, [k]: e.target.value });
                jump(0);
              }}
            >
              {(k === "Sort"
                ? ["Newest", "Oldest", "Total spent"]
                : k === "Date"
                  ? ["All", "7 days", "30 days"]
                  : [
                      "All",
                      ...new Set(rows.map((r) => r.cells[headers.indexOf(k)])),
                    ]
              ).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {customer && (
        <dialog className="staffDialog customerDetails" ref={customerDialog}
          aria-labelledby="customerName" onClose={() => view(undefined)}>
          <div className="customerIdentity">
            <Avatar className="avatar" src={customer.photoId?"/api/avatar?customer="+customer.photoId:undefined}
              fallback={customer.name.split(" ").map(s=>s[0]).join("").slice(0,2)}/>
            <h2 id="customerName">{customer.name}</h2>
            <button type="button" className="square" aria-label="Close customer details"
              onClick={() => customerDialog.current?.close()}><X/></button>
          </div>
          <dl>
            <dt>Email</dt><dd>{customer.email}</dd>
            <dt>Phone</dt><dd>{customer.phone || "—"}</dd>
            <dt>Joined</dt><dd>{date(customer.createdAt)}</dd>
            <dt>Orders</dt><dd>{customer.orders}</dd>
            <dt>Total paid</dt><dd>{money(customer.spent)}</dd>
          </dl>
        </dialog>
      )}
      {error && !target && <p role="alert">{error}</p>}
      {target && (
        <dialog className="staffDialog" ref={dialog} aria-labelledby="deleteProductTitle"
          onCancel={e => { e.preventDefault(); if (!busy) setTarget(undefined); }}>
          <div className="mjHead">
            <h2 id="deleteProductTitle">Delete product?</h2>
          </div>
          <form onSubmit={e => { e.preventDefault(); deleteProduct(target); }}>
            <p>Delete <strong>{target.name} {target.sku && "(" + target.sku + ")"}</strong> and its unshared photos permanently? This cannot be undone.</p>
            {error && <p role="alert">{error}</p>}
            <div className="tools">
              <button type="button" disabled={busy} onClick={() => setTarget(undefined)}>Cancel</button>
              <button className="danger" disabled={busy}>{busy ? "Deleting…" : "Delete product"}</button>
            </div>
          </form>
        </dialog>
      )}
      {products && product && (
        <ProductView product={product} editHref={link + "&edit=" + product._id}
          onClose={() => inspect(undefined)} onSaved={() => notify("Product settings updated.")} />
      )}
      <Table columns={headers}>
        {filtered.slice(index * 8, index * 8 + 8).map((r) => (
          <tr key={r.key}>
            {r.cells.map((v, i) => (
              <td key={i} data-label={headers[i]}>
                {i === 0 ? (
                  <div className="line">
                    {r.icon}
                    <div>{v}
                      {(orders || payments) && d.orders.find(o=>o._id===r.key)?.request && (
                        <p>{d.orders.find(o=>o._id===r.key)?.request?.kind} · {d.orders.find(o=>o._id===r.key)?.request?.state}</p>
                      )}
                    </div>
                  </div>
                ) : products && headers[i] === "Status" ? (
                  <span className="productStatus">
                    <select className="staffStatus" disabled={changing.has(r.key)} aria-label={"Status for " + r.cells[0]}
                      value={v} aria-busy={changing.has(r.key)} data-disabled={v === "Disabled"}
                      onChange={e => void updateStatus(r.key, e.target.value === "Active")}>
                      <option>Active</option>
                      <option>Disabled</option>
                    </select>
                    <ChevronDown size={16} aria-hidden="true" />
                    {changing.has(r.key) && <small className="statusSaving">Updating…</small>}
                  </span>
                ) : orders && headers[i] === "Status" ? (
                  <OrderStatus order={d.orders.find(o=>o._id===r.key)!} label={r.cells[0]} notify={notify} report={setStatusError} />
                ) : ["Status", "Payment"].includes(headers[i]) ? (
                  <Tag value={v} />
                ) : (
                  v
                )}
              </td>
            ))}
            <td className="recordActions">
              <div className="tools">{r.actions}</div>
            </td>
          </tr>
        ))}
      </Table>
      <div className="pager">
        {filtered.length
          ? "Showing " +
            (index * 8 + 1) +
            "–" +
            Math.min(index * 8 + 8, filtered.length) +
            " of " +
            filtered.length +
            " " +
            tab
          : "No matching " + tab}
        <div>
          {filtered.length > 8 && Array.from({ length: Math.ceil(filtered.length / 8) }, (_, i) => (
            <button key={i} aria-pressed={i === index} onClick={() => jump(i)}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
