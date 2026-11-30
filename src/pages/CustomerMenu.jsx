import { useState } from 'react';
import { Link } from 'wouter';
import { money, unitCents } from '../utils/order';
export default function CustomerMenu({ pizzas }) {
  // LO2: Controlled search and filter inputs.
  const [search, setSearch] = useState('');
  const [size, setSize] = useState('all');
  const visible = pizzas.filter(p => p.name.toLowerCase().includes(search.trim().toLowerCase()) && (size === 'all' || p.size === Number(size)));
  return <><section className="page-heading"><div><p className="eyebrow">FIND YOUR NEXT FAVOURITE</p><h1>The pizza menu</h1><p>Made for little cravings and big gatherings.</p></div><span className="subtle-badge">Sample menu · SGD</span></section>
    <div className="panel p-3 mb-4 row g-3 mx-0"><div className="col-md-8"><label htmlFor="customer-search" className="form-label">Search pizzas</label><input id="customer-search" className="form-control" type="search" placeholder="Try mushroom or chicken" value={search} onChange={e => setSearch(e.target.value)} /></div><div className="col-md-4"><label htmlFor="customer-size" className="form-label">Pizza size</label><select id="customer-size" className="form-select" value={size} onChange={e => setSize(e.target.value)}><option value="all">All sizes</option>{[8,10,14].map(s => <option key={s} value={s}>{s} inches</option>)}</select></div></div>
    {visible.length ? <div className="row g-4">{visible.map(pizza => <div className="col-md-6 col-lg-4" key={pizza.id}><article className="panel pizza-card h-100"><div className="pizza-art" aria-hidden="true"><span>✦</span><div className="pizza-disc"/></div><div className="p-4"><div className="d-flex justify-content-between mb-3"><span className="size-tag">{pizza.size} INCHES</span><strong className="price">{money(unitCents(pizza))}</strong></div><h2>{pizza.name}</h2><p className="description text-secondary">{pizza.description || 'A Four Pizza favourite.'}</p><Link href={`/pizza/${pizza.id}`} className="btn btn-primary w-100" aria-label={`Choose ${pizza.name}`}>Choose pizza →</Link></div></article></div>)}</div> : <section className="panel p-5 text-center"><h2 className="h4">No pizzas found</h2><p>Try a different search or size.</p><button className="btn btn-outline-dark" onClick={() => {setSearch('');setSize('all');}}>Reset filters</button></section>}
  </>;
}
