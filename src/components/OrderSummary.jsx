import { money, unitCents, subtotalCents, deliveryCents } from '../utils/order';
// LO3: Reuse the same totals display in the cart and checkout.
export default function OrderSummary({ items, method = 'collection' }) {
  const subtotal = subtotalCents(items);
  const delivery = deliveryCents(method, items);
  return <section className="panel p-4 order-summary" aria-label="Order summary">
    <h2 className="h4 mb-4">Your order</h2>
    {items.map(({ pizza, quantity }) => <div className="summary-item" key={pizza.id}><span><strong>{pizza.name}</strong><small>{pizza.size} inches · Qty {quantity}</small></span><b>{money(unitCents(pizza) * quantity)}</b></div>)}
    <dl className="totals"><div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div><div><dt>{method === 'delivery' ? 'Demo delivery fee' : 'Self-collection'}</dt><dd>{money(delivery)}</dd></div><div className="grand-total"><dt>Total</dt><dd>{money(subtotal + delivery)}</dd></div></dl>
    <p className="small text-secondary mb-0">Sample prices. No payment is collected.</p>
  </section>;
}
