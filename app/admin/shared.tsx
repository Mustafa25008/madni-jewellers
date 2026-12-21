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
  products: Item[];
  orders: Order[];
  customers: (Contact & {
    phone?: string;
    orders: number;
    spent: number;
    createdAt: string;
  })[];
  inquiries: { message: string; customer?: Contact }[];
  counts: Record<string, number>;
  limit: number;
  staff?: { name: string; role: "admin" | "staff" };
  team?: import("./team").TeamData;
  pending: number;
  unpaid: number;
  cancelled: number;
  today: number;
  outstanding: { count: number; amount: number };

  sales: { _id: string; total: number }[];
  rate?: { value: number; updatedAt: string };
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
export const day = (value: string | number) =>
  new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
export const numberOf = (o: Order) => o.orderNumber;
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
      <div className="mjTable">
        <table>
          <thead>
            <tr>
              {columns.map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}
