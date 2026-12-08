import { useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import OrderSummary from '../components/OrderSummary';
export default function Checkout({ items, onPlace }) {
 const [customer,setCustomer]=useState({name:'',phone:'',address:'',method:'delivery',notes:''});
 const [errors,setErrors]=useState({});
 const [busy,setBusy]=useState(false);
 const [failure,setFailure]=useState('');
 const [uncertain,setUncertain]=useState(false);
 const submitting=useRef(false);
 const [,navigate]=useLocation();
 function change(e){const {name,value}=e.target;setCustomer(current=>({...current,[name]:value}));setErrors(current=>({...current,[name]:undefined}));}
 async function submit(e){
  e.preventDefault();if(submitting.current)return;
  const next={};
  if(!customer.name.trim())next.name='Enter your name.';
  if(!/^\+?[0-9 ()-]{8,22}$/.test(customer.phone.trim())||customer.phone.replace(/\D/g,'').length<8||customer.phone.replace(/\D/g,'').length>15)next.phone='Enter a valid phone number (8 to 15 digits).';
  if(customer.method==='delivery'&&!customer.address.trim())next.address='Enter a delivery address.';
  setErrors(next);if(Object.keys(next).length)return;
  submitting.current=true;setBusy(true);setFailure('');
  try {
   const saved=await onPlace({...customer,name:customer.name.trim(),phone:customer.phone.trim(),address:customer.method==='delivery'?customer.address.trim():'',notes:customer.notes.trim()});
   if(saved)navigate('/confirmation');else setFailure('Your cart is empty. Add a pizza first.');
  }catch(error){
   const status=error.response?.status;
   if(!status||status>=500){setUncertain(true);setFailure('Diagnostic: '+(error.code || 'NO_CODE')+' / '+error.message+' / HTTP '+(status || 'none')+'. We could not verify the response. Keep this page open and retry the same order; retrying will not create a duplicate. Do not place a new order in another tab.');}
   else {setUncertain(false);setFailure(error.response?.data?.error||'The order could not be saved. Check your details and retry.');}
  }finally{submitting.current=false;setBusy(false);}
 }
 if(!items.length)return <section className="panel p-5"><h1>Your cart is empty</h1><p>Choose a pizza before checking out.</p><Link href="/">Browse pizzas</Link></section>;
 return <><p className="eyebrow">ONE LAST STEP</p><h1>Checkout</h1><p className="text-secondary mb-4">Local test checkout. Your order is saved on this laptop, not sent to the actual shop. No payment is collected.</p>
 <div className="checkout-grid"><form className="panel p-4" onSubmit={submit} noValidate aria-busy={busy}>
 {failure&&<div role="alert" className="alert alert-danger">{failure}</div>}
 <fieldset disabled={busy||uncertain}><legend className="h4 mb-4">Your details</legend>
 {['name','phone'].map(field=><div className="mb-3" key={field}><label htmlFor={'checkout-'+field} className="form-label">{field==='name'?'Full name':'Phone number'} *</label><input id={'checkout-'+field} name={field} type={field==='phone'?'tel':'text'} autoComplete={field==='phone'?'tel':'name'} className="form-control" maxLength={field==='phone'?22:80} value={customer[field]} onChange={change} required aria-invalid={!!errors[field]} aria-describedby={errors[field]?field+'-error':undefined}/>{errors[field]&&<p id={field+'-error'} role="alert" className="text-danger small mt-1">{errors[field]}</p>}</div>)}
 <fieldset className="my-4"><legend className="h5">How would you like your order?</legend>{[['delivery','Delivery / S$5.00 test fee'],['collection','Self-collection / Free']].map(([value,label])=><label className="fulfilment-choice" key={value}><input type="radio" name="method" value={value} checked={customer.method===value} onChange={change}/>{label}</label>)}</fieldset>
 {customer.method==='delivery'&&<div className="mb-3"><label htmlFor="checkout-address" className="form-label">Delivery address *</label><textarea id="checkout-address" name="address" autoComplete="street-address" className="form-control" rows="3" maxLength={300} value={customer.address} onChange={change} required aria-invalid={!!errors.address} aria-describedby={errors.address?'address-error':undefined}/>{errors.address&&<p id="address-error" role="alert" className="text-danger small mt-1">{errors.address}</p>}</div>}
 <div className="mb-4"><label htmlFor="checkout-notes" className="form-label">Order notes (optional)</label><textarea id="checkout-notes" name="notes" className="form-control" maxLength={300} rows="2" value={customer.notes} onChange={change}/></div>
 </fieldset>
 <p className="small text-secondary">Use sample contact details. Saved orders remain in the local database after a refresh or restart.</p>
 <button className="btn btn-primary w-100" type="submit" disabled={busy}>{busy?'Saving your order...':uncertain?'Retry same order':'Confirm test order'}</button>
 {!busy&&!uncertain&&<Link href="/cart" className="d-block text-center mt-3">Back to cart</Link>}
 </form><OrderSummary items={items} method={customer.method}/></div></>;
}
