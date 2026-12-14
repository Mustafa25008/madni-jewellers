import Link from "next/link";
import { useState } from "react";
import { Eye, Pencil, Search, Trash2 } from "lucide-react";
import { ProductImage } from "../../components/product-image";
import {
  Data,
  day,
  date,
  money,
  numberOf,
  payment,
  states,
  Metrics,
  Table,
  Tag,
  statusOf,
  purityOf,
  weightOf,
} from "./shared";
import { staffAction } from "./actions";

export function Lists({
  data: d,
  page,
  tab,
}: {
  data: Data;
  page: number;
  tab: string;
}) {
  const [query, search] = useState(""),
    [filter, select] = useState("All"),
    [options, set] = useState<Record<string, string>>({}),
    [index, jump] = useState(0);
  const [customer, view] = useState<Data["customers"][number]>();
  const products = tab === "products",
    customers = tab === "customers",
    payments = tab === "payments",
    orders = tab === "orders";
  const link = "/admin?tab=" + tab + "&page=" + page;
  const people = d.customers.slice();
  if (options.Sort === "Oldest") people.reverse();
  if (options.Sort === "Total spent") people.sort((a, b) => b.spent - a.spent);
  const headers = products
    ? [
        "Product",
        "Category",
        "Purity",
        "Weight",
        "Price",
        "Stock",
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
    ? d.products.map((p) => ({
        cells: [
          p.name,
          p.category || "—",
          purityOf(p),
          weightOf(p),
          money(p.price),
          p.stock == null ? "—" : p.stock + " pcs",
          statusOf(p),
        ],
        key: p._id,
        extra: p.sku || p.slug,
        icon: <ProductImage product={p} />,
        actions: (
          <>
            <Link
              className="square"
              aria-label={"Edit " + p.name}
              href={link + "&edit=" + p._id}
            >
              <Pencil />
            </Link>
            {p.published && (
              <form
                action={staffAction}
                onSubmit={(e) => {
                  if (!confirm("Move this product to drafts?"))
                    e.preventDefault();
                }}
              >
                <input type="hidden" name="action" value="archive" />
                <input type="hidden" name="id" value={p._id} />
                <input type="hidden" name="page" value={page} />
                <button
                  className="square danger"
                  title="Move to drafts"
                  aria-label="Move to drafts"
                >
                  <Trash2 />
                </button>
              </form>
            )}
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
          extra: "",
          icon: (
            <b className="avatar">
              {c.name
                .split(" ")
                .map((s) => s[0])
                .join("")
                .slice(0, 2)}
            </b>
          ),
          actions: (
            <button
              className="square"
              aria-label={"View " + c.name}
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
          extra: "",
          icon: null,
          actions: (
            <Link
              className="square"
              aria-label={"View " + numberOf(o)}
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
      [...r.cells, r.extra]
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
  if (tab === "inquiries")
    return (
      <>
        {!d.inquiries.length && (
          <section className="box">No inquiries yet.</section>
        )}
        {d.inquiries.map((q, i) => (
          <section key={i} className="box">
            <h2>{q.customer?.name}</h2>
            {q.customer?.email}
            <p>{q.message}</p>
          </section>
        ))}
      </>
    );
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
      <div className="filters">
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
            {k}:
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
        <section className="box">
          <button className="view" onClick={() => view(undefined)}>
            Close
          </button>
          <h2>{customer.name}</h2>
          <p>
            {customer.email} · {customer.phone}
          </p>
          {customer.orders} orders · {money(customer.spent)} paid
        </section>
      )}
      <Table columns={headers}>
        {filtered.slice(index * 8, index * 8 + 8).map((r) => (
          <tr key={r.key}>
            {r.cells.map((v, i) => (
              <td key={i}>
                {i === 0 ? (
                  <div className="line">
                    {r.icon}
                    <div>
                      {v}
                      {r.extra && <p>{r.extra}</p>}
                    </div>
                  </div>
                ) : ["Status", "Payment"].includes(headers[i]) ? (
                  <Tag value={v} />
                ) : (
                  v
                )}
              </td>
            ))}
            <td>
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
          {Array.from({ length: Math.ceil(filtered.length / 8) }, (_, i) => (
            <button key={i} aria-pressed={i === index} onClick={() => jump(i)}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

