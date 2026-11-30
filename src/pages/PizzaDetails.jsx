import { useState } from 'react';
import { Link } from 'wouter';
import { money, unitCents } from '../utils/order';
export default function PizzaDetails({ pizza, onAdd }) {
  const [quantity, setQuantity] = useState('1');
  if (!pizza) return <section className="panel p-5"><h1>Pizza not found</h1><p>This pizza is no longer on the menu.</p><Link href="/">Browse pizzas</Link></section>;
  function submit(event) { event.preventDefault(); onAdd(pizza.id, Number(quantity)); }
  return <><Link href="/" className="breadcrumb-link">← Back to the menu</Link><section className="panel pizza-detail"><div className="detail-art" aria-hidden="true"><div className="pizza-disc"/></div><div className="p-4 p-md-5"><p className="eyebrow">FRESH FROM THE MENU</p><h1>{pizza.name}</h1><p className="text-secondary">{pizza.description}</p><span className="size-tag">{pizza.size} INCHES · {({8:4,10:6,14:8})[pizza.size]} SLICES</span><p className="price my-4">{money(unitCents(pizza))}</p><form onSubmit={submit}><label htmlFor="quantity" className="form-label">Quantity</label><select id="quantity" className="form-select mb-3" value={quantity} onChange={e => setQuantity(e.target.value)}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select><button type="submit" className="btn btn-primary w-100">Add to cart · {money(unitCents(pizza) * Number(quantity))}</button></form><div className="d-flex flex-wrap gap-3 mt-3"><Link href="/" className="btn btn-outline-dark">Continue choosing pizzas</Link><Link href="/cart" className="btn btn-outline-dark">Review cart</Link></div><p className="small text-secondary mt-3">Up to 10 of each pizza per demonstration order.</p></div></section></>;
}
