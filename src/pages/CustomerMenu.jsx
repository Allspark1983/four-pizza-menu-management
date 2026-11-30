import { useState } from 'react';
import { Link } from 'wouter';
import { money, unitCents, subtotalCents } from '../utils/order';

function OrderCard({ pizza, inCart, onAdd }) {
  const [quantity, setQuantity] = useState('1');
  const [added, setAdded] = useState(false);
  const available = 10 - inCart;
  const selected = Math.min(Number(quantity), Math.max(1, available));
  function submit(event) {
    event.preventDefault();
    if (!available) return;
    onAdd(pizza.id, selected);
    setAdded(true);
  }
  return <article className="panel pizza-card h-100"><div className="pizza-art" aria-hidden="true"><span>✦</span><div className="pizza-disc"/></div><div className="p-4"><div className="d-flex justify-content-between mb-3"><span className="size-tag">{pizza.size} INCHES</span><strong className="price">{money(unitCents(pizza))}</strong></div><h2>{pizza.name}</h2><p className="description text-secondary">{pizza.description || 'A Four Pizza favourite.'}</p><form onSubmit={submit}><label htmlFor={`add-${pizza.id}`} className="form-label">Quantity for {pizza.name}</label><div className="d-flex gap-2"><select id={`add-${pizza.id}`} className="form-select order-card-quantity" value={selected} disabled={!available} onChange={e=>{setQuantity(e.target.value);setAdded(false);}}>{Array.from({length:Math.max(1,available)},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select><button className="btn btn-primary flex-grow-1" type="submit" disabled={!available} aria-label={`Add ${pizza.name} to cart`}>{available ? `Add · ${money(unitCents(pizza)*selected)}` : 'Maximum added'}</button></div></form><p className="small mt-2 mb-0" role="status">{inCart ? `${inCart} in your order${added ? ' · Added ✓' : ''}` : 'Choose up to 10 per pizza.'}</p></div></article>;
}

export default function CustomerMenu({ pizzas, items, onAdd, onQuantity, onRemove }) {
  // LO2: Controlled search and filter inputs; LO4: cart state lives in App.
  const [search, setSearch] = useState('');
  const [size, setSize] = useState('all');
  const visible = pizzas.filter(p => p.name.toLowerCase().includes(search.trim().toLowerCase()) && (size === 'all' || p.size === Number(size)));
  const count = items.reduce((sum,item)=>sum+item.quantity,0);
  return <><section className="page-heading"><div><p className="eyebrow">FIND YOUR NEXT FAVOURITE</p><h1>The pizza menu</h1><p>Choose your pizzas here, then check your order alongside the menu.</p></div><a href="#your-order" className="btn btn-outline-dark">Your order ({count})</a></section>
    <div className="ordering-layout"><div><div className="panel p-3 mb-4 row g-3 mx-0"><div className="col-md-8"><label htmlFor="customer-search" className="form-label">Search pizzas</label><input id="customer-search" className="form-control" type="search" placeholder="Try mushroom or chicken" value={search} onChange={e => setSearch(e.target.value)} /></div><div className="col-md-4"><label htmlFor="customer-size" className="form-label">Pizza size</label><select id="customer-size" className="form-select" value={size} onChange={e => setSize(e.target.value)}><option value="all">All sizes</option>{[8,10,14].map(s => <option key={s} value={s}>{s} inches</option>)}</select></div></div>
    {visible.length ? <div className="row g-4">{visible.map(pizza => <div className="col-md-6" key={pizza.id}><OrderCard pizza={pizza} inCart={items.find(item=>item.pizza.id===pizza.id)?.quantity || 0} onAdd={onAdd}/></div>)}</div> : <section className="panel p-5 text-center"><h2 className="h4">No pizzas found</h2><p>Try a different search or size.</p><button className="btn btn-outline-dark" onClick={() => {setSearch('');setSize('all');}}>Reset filters</button></section>}</div>
    <aside id="your-order" className="panel p-4 ordering-cart" aria-label="Your order"><h2 className="h4">Your order <span className="small">({count})</span></h2>{items.length ? <>{items.map(({pizza,quantity})=><div className="ordering-cart-line" key={pizza.id}><div className="d-flex justify-content-between gap-2"><strong>{pizza.name}</strong><strong>{money(unitCents(pizza)*quantity)}</strong></div><p className="small text-secondary mb-2">{pizza.size} inches</p><div className="d-flex align-items-center gap-3"><label className="visually-hidden" htmlFor={`order-${pizza.id}`}>Order quantity for {pizza.name}</label><select id={`order-${pizza.id}`} className="form-select order-card-quantity" value={quantity} onChange={e=>onQuantity(pizza.id,Number(e.target.value))}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select><button className="text-btn remove-item" onClick={()=>onRemove(pizza.id)} aria-label={`Remove ${pizza.name}`}>Remove</button></div></div>)}<div className="d-flex justify-content-between mt-4 mb-3"><strong>Subtotal</strong><strong>{money(subtotalCents(items))}</strong></div><Link href="/checkout" className="btn btn-primary w-100">Continue to checkout →</Link></> : <p className="text-secondary mt-3">Your order is empty. Add a pizza from the menu to get started.</p>}<p className="small text-secondary mt-3 mb-0">Sample prices · SGD. Delivery adds S$5.00; collection is free. No payment is collected.</p></aside></div>
    {count>0 && <a href="#your-order" className="mobile-order-bar"><span>Review order · {count} {count===1?'pizza':'pizzas'}</span><strong>{money(subtotalCents(items))} ↓</strong></a>}
  </>;
}
