import { shopper } from "../../../lib/shopper";
import { Cart } from "../../../components/cart";
export default async function CartPage() {
  return <Cart signedIn={!!(await shopper())} />;
}
