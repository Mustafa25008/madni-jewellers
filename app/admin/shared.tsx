import type { Product } from "../../lib/catalog";
import { Banknote, Package, CreditCard, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export type Item = Product & {
  _id: string;
  createdAt?: string;
  updatedAt?: string;
  sku?: string;
  weight?: number;
  charges?: number;
  purity?: string;
  stone?: string;
  stonePrice?: number;
  autoPrice?: boolean;
  featured?: boolean;
  arrival?: boolean;
  published: boolean;
  images?: string[];
};
type Contact = { name: string; email: string };
export type Order = {
  orderNumber: string;
  _id: string;
  customer?: Contact;
  total: number;
  paid: boolean;
  refunded?: number;
  refunds?: { amount: number; reference: string; at: string }[];
  method?: string;
  proofAt?: string;
  rejected?: boolean;
  rejectionReason?: string;
  createdAt: string;
  paidAt?: string;
  status: string;
  phone: string;
  address: string;
  tracking?: string;
  note?: string;
  request?: import("../../components/order-requests").OrderRequest;
  items: (Product & Partial<Pick<Item, "sku" | "purity" | "weight" | "stone" | "stonePrice" | "charges">> & {
    kind?: "Standard" | "Custom";
    design?: { size?: string; dimensions?: string; colour?: string; engraving?: string;
      instructions?: string; included?: string[]; references?: string[] };
  })[];
  history?: { at: string; event: string; actorName?: string; role?: string; reason?: string }[];
};
export type Data = {
  receiving?: import("../../components/receiving").ReceivingAccount[];
  categories?: {id:string;name:string;imageUrl?:string;fallbackUrl?:string;count:number;revision:number}[];
  products: Item[];
  orders: Order[];
  customers: (Contact & {
    photoId?: string;
    phone?: string;
    orders: number;
    spent: number;
    createdAt: string;
  })[];
  inquiries: (import("../../components/inquiries").InquiryRow & { customer?: Contact })[];
  counts: Record<string, number>;
  limit: number;
  profile?: import("../../lib/shopper").Shopper;
  staff?: { avatar?:string; name: string; role: "admin" | "staff" };
  team?: import("./team").TeamData;
  pending: number;
  unpaid: number;
  cancelled: number;
  today: number;
  reportTime?:number;
  outstanding: { count: number; amount: number };

  sales: { _id: string; total: number }[];
  rate?: import("../../lib/gold").GoldRates & { updatedAt: string };
};
export const money = (value?: number) =>
  value == null ? "—" : "Rs. " + value.toLocaleString("en-US");
export const date = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
const karachiDate=new Intl.DateTimeFormat("en-CA",{
  timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"
});
export function day(value:string|number){
  const parts=Object.fromEntries(karachiDate.formatToParts(new Date(value)).map(p=>[p.type,p.value]));
  return [parts.year,parts.month,parts.day].join("-");
}
export const numberOf = (o: Order) => o.orderNumber;
export const awaitingTransfer = (o?: Order) => !!o?.method && o.method !== "COD" && !o.paid && o.status !== "Cancelled";
export const payment = (o: Order) =>
  o.refunded
    ? o.refunded === o.total
      ? "Refunded"
      : "Partial refund"
    : o.paid
      ? "Verified"
      : o.rejected
        ? "Rejected"
        : o.status === "Cancelled"
          ? "Cancelled"
          : !o.method || o.method === "COD"
            ? "COD"
            : o.proofAt
              ? "Pending verification"
              : "Awaiting proof";
export const states = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];
export function refundLocked(o: Order) {
  return (o.refunded ?? 0) > 0 && (o.status === "Cancelled" || (o.refunded ?? 0) >= o.total);
}
export function statusOptions(o: Order, inline = false) {
  const approvedCancellation = o.status === "Cancelled" && o.request?.kind === "Cancellation" &&
    o.request.state === "Approved";
  if (awaitingTransfer(o) || refundLocked(o) ||
      (!approvedCancellation && ["Pending","Approved","Returned"].includes(o.request?.state ?? "")))
    return [o.status];
  if (o.paid) return states.filter(s => s !== "Pending" || o.status === s);
  return states.filter(s => s === o.status || (s === "Cancelled"
    ? inline && ["Pending","Processing"].includes(o.status)
    : states.indexOf(s) > states.indexOf(o.status)));
}
export const statusOf = (p: Item) => p.published ? "Active" : "Disabled";
export const purityOf = (p: Item) =>
  p.purity || p.material?.match(/\d{2}K/i)?.[0] || "—";
export const weightOf = (p: Item) =>
  p.weight ? p.weight + " g" : p.material?.match(/[\d.]+\s*g/i)?.[0] || "—";
export function Tag({ value }: { value: string }) {
  return <span className={"tag " + value}>{value}</span>;
}
export function Metrics({ rows }: { rows: [string, ReactNode, string][] }) {
  return (
    <div className="mjMetrics">
      {rows.map(([title, val, hint], i) => {
        const Icon = [Banknote, Package, CreditCard, TriangleAlert][i];
        return (
          <section className="box" key={title}>
            <div>
              <Icon />
              {title}
            </div>
            <strong>{val}</strong>
            <span>{hint}</span>
          </section>
        );
      })}
    </div>
  );
}
export function Table({
  columns,
  children,
}: {
  columns: string[];
  children: ReactNode;
}) {
  return (
    <div className="adminRecords">
      <div className="mjTable" role="region" aria-label={columns.join(", ")} tabIndex={0}>
        <table>
          <thead>
            <tr>
              {columns.map((x) => (
                <th key={x} scope="col">{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}
