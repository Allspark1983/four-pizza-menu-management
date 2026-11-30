import { useState } from 'react';
import { Link } from 'wouter';
// LO2/LO3: Controlled inputs in a reusable form; prices saved together.
export default function PizzaForm({ initialPizza, onSave }) {
 const [name,setName]=useState(initialPizza?.name ?? '');
 const [description,setDescription]=useState(initialPizza?.description ?? '');
 const [prices,setPrices]=useState(()=>Object.fromEntries([8,10,14].map(s=>[s,String(initialPizza?.prices?.[s] ?? '')])));
 const [errors,setErrors]=useState({});
 function submit(e){
  e.preventDefault();const next={};
  if(!name.trim())next.name='Enter a pizza name.';
  for(const size of [8,10,14]){
   const raw=prices[size].trim(), amount=Number(raw);
   if(!raw || !Number.isFinite(amount) || amount<=0 || amount>9999.99 || Math.abs(amount*100-Math.round(amount*100))>0.000001)
    next[size]='Enter S$0.01 to S$9,999.99, with at most two decimal places.';
  }
  setErrors(next);if(Object.keys(next).length)return;
  onSave({name:name.trim(),description:description.trim(),prices:Object.fromEntries([8,10,14].map(s=>[s,Number(prices[s])]))});
 }
 return <form className="panel p-4" onSubmit={submit} noValidate><div className="row g-4">
  <div className="col-12"><label className="form-label" htmlFor="pizza-name">Pizza name *</label><input id="pizza-name" className="form-control" maxLength={80} required value={name} onChange={e=>setName(e.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name?'name-error':undefined}/>{errors.name&&<p id="name-error" className="text-danger" role="alert">{errors.name}</p>}</div>
  <fieldset className="col-12"><legend className="h5">Size prices (S$)</legend><p className="small text-secondary">Update each size separately. All three prices are required.</p><div className="row g-3">{[8,10,14].map(size=><div className="col-md-4" key={size}><label className="form-label" htmlFor={'price-'+size}>{size}-inch price *</label><input id={'price-'+size} className="form-control" type="number" min="0.01" max="9999.99" step="0.01" required value={prices[size]} onChange={e=>setPrices(current=>({...current,[size]:e.target.value}))} aria-invalid={!!errors[size]} aria-describedby={errors[size]?'price-error-'+size:undefined}/>{errors[size]&&<p id={'price-error-'+size} className="text-danger small" role="alert">{errors[size]}</p>}</div>)}</div></fieldset>
  <div className="col-12"><label className="form-label" htmlFor="pizza-description">Description</label><textarea id="pizza-description" className="form-control" rows="3" maxLength={300} value={description} onChange={e=>setDescription(e.target.value)}/></div>
  <div className="col-12"><div className="preview"><small>LIVE PREVIEW</small><strong>{name.trim()||'Your pizza name'}</strong>{[8,10,14].map(size=><span key={size}>{size} inches / {prices[size]&&Number.isFinite(Number(prices[size]))?'S$'+Number(prices[size]).toFixed(2):'Enter a price'}</span>)}</div></div>
  <div className="col-12 d-flex gap-3"><button className="btn btn-primary" type="submit">{initialPizza?'Save changes':'Add pizza'}</button><Link href="/pizzas" className="btn btn-outline-secondary">Cancel</Link></div>
 </div></form>;
}
