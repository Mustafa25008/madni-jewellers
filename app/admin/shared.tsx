import type { Product } from "../../lib/catalog";
import { Banknote, Package, CreditCard, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export type Item = Product & {
  _id: string;
  sku?: string;
  stock?: number;
  threshold?: number;
  weight?: number;
  charges?: number;
  purity?: string;
  stone?: string;
  autoPrice?: boolean;
  featured?: boolean;
  arrival?: boolean;
  published: boolean;
  images?: string[];
};
type Contact = { name: string; email: string };
export type Order = {
  _id: string;
  customer?: Contact;
  total: number;
  paid: boolean;
  refunded?: number;
  refunds?: { amount: number; reference: string; at: string }[];
  method?: string;
  proofAt?: string;
  rejected?: boolean;
  createdAt: string;
  paidAt?: string;
  status: string;
  phone: string;
  address: string;
  tracking?: string;
  note?: string;
  items: Product[];
  history?: { at: string; event: string }[];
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
export const numberOf = (o: Order) => "MJ-" + o._id.slice(-8).toUpperCase();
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
export const statusOf = (p: Item) =>
  !p.published
    ? "Draft"
    : p.stock === 0
      ? "Out of stock"
      : p.stock != null && p.stock <= (p.threshold ?? 3)
        ? "Low stock"
        : "Active";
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
  );
}

