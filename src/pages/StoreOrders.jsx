import { useEffect, useState } from 'react';
import { staffApi } from '../utils/staffApi';
import { money } from '../utils/order';
const labels={pending:'Pending',accepted:'Accepted',preparing:'Preparing',ready:'Ready',out_for_delivery:'Out for delivery',completed:'Completed',rejected:'Rejected'};
function nextStatus(order){return ({pending:'accepted',accepted:'preparing',preparing:'ready',ready:order.customer.method==='delivery'?'out_for_delivery':'completed',out_for_delivery:'completed'})[order.status];}
const actions={accepted:'Accept order',preparing:'Start preparing',ready:'Mark ready',out_for_delivery:'Out for delivery',completed:'Complete order'};
export default function StoreOrders(){
 const [orders,setOrders]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [tick,setTick]=useState(0),[updated,setUpdated]=useState(null),[view,setView]=useState('active');
 const [busy,setBusy]=useState(''),[reject,setReject]=useState(null),[notice,setNotice]=useState('');
 useEffect(()=>{
  const controller=new AbortController();let timer;
  async function load(){try{const {data}=await staffApi.get('/api/orders',{signal:controller.signal});if(!controller.signal.aborted){setOrders(data);setUpdated(new Date());setError('');}}catch(e){if(!controller.signal.aborted)setError(e.response?.data?.error||'Could not refresh orders. Check the backend connection.');}finally{if(!controller.signal.aborted){setLoading(false);timer=setTimeout(load,5000);}}}
  load();return()=>{controller.abort();clearTimeout(timer);};
 },[tick]);
 async function update(order,status){if(busy)return;setBusy(order.id);setNotice('');try{const {data}=await staffApi.patch('/api/orders/'+encodeURIComponent(order.id)+'/status',{status});setOrders(current=>current.map(o=>o.id===data.id?data:o));setReject(null);setNotice('Order updated to '+labels[data.status]+'.');setTick(t=>t+1);}catch(e){setError(e.response?.data?.error||'Update failed. Refresh orders to verify the status before retrying.');}finally{setBusy('');}}
 const active=orders.filter(o=>!['completed','rejected'].includes(o.status));
 const visible=(view==='active'?active:orders).slice().sort((a,b)=>(a.status==='pending'?0:1)-(b.status==='pending'?0:1)||b.createdAt.localeCompare(a.createdAt));
 return <><section className="page-heading"><div><p className="eyebrow">YOUR LOCAL STORE DESK</p><h1>Incoming orders</h1><p>{active.length} active / {orders.filter(o=>o.status==='pending').length} awaiting acceptance</p></div><button className="btn btn-outline-dark" onClick={()=>setTick(t=>t+1)} disabled={!!busy}>Refresh orders</button></section>
 <p className="small text-secondary">Checks every 5 seconds while this page is open. {updated?'Last updated: '+updated.toLocaleTimeString():'Connecting...'} Local test orders only. No payment has been collected.</p>
 <div className="d-flex flex-wrap gap-2 mb-4"><button className={'btn '+(view==='active'?'btn-primary':'btn-outline-dark')} onClick={()=>setView('active')}>Active orders</button><button className={'btn '+(view==='all'?'btn-primary':'btn-outline-dark')} onClick={()=>setView('all')}>Latest 200 orders</button></div>
 {error&&<p className="alert alert-danger" role="alert">{error}</p>}{notice&&<p role="status" className="alert alert-success">{notice}</p>}
 {loading?<p role="status">Loading orders...</p>:!visible.length?<section className="panel p-5"><h2 className="h4">No {view==='active'?'active ':''}orders yet</h2><p>Customer orders will appear here after they are saved.</p></section>:<div className="store-orders">{visible.map(order=><article className="panel p-4" key={order.id} aria-label={'Order '+order.id}>
 <div className="d-flex justify-content-between align-items-start gap-3"><div className="min-width-0"><h2 className="h5 text-break">{order.reference}</h2><p className="small text-secondary">{new Date(order.createdAt).toLocaleString()}</p></div><span className={'order-status status-'+order.status}>{labels[order.status]}</span></div>
 <div className="store-order-grid"><div><h3 className="h6">Customer</h3><p><strong>{order.customer.name}</strong><br/>{order.customer.phone}</p><p><strong>{order.customer.method==='delivery'?'Delivery':'Self-collection'}</strong>{order.customer.address&&<><br/>{order.customer.address}</>}</p>{order.customer.notes&&<p><strong>Notes: </strong>{order.customer.notes}</p>}</div><div><h3 className="h6">Items</h3>{order.items.map(item=><div className="summary-item" key={item.pizzaId+'--'+item.size}><span>{item.name}<small>{item.size} inches / Qty {item.quantity}</small></span><strong>{money(item.unitCents*item.quantity)}</strong></div>)}<p className="d-flex justify-content-between mt-3"><span>Delivery fee</span><strong>{money(order.delivery)}</strong></p><p className="d-flex justify-content-between"><strong>Total</strong><strong>{money(order.total)}</strong></p></div></div>
 {nextStatus(order)&&<div className="d-flex flex-wrap gap-2 mt-3"><button className="btn btn-primary" disabled={!!busy||!!error} onClick={()=>update(order,nextStatus(order))}>{busy===order.id?'Updating...':actions[nextStatus(order)]}</button>{order.status==='pending'&&<button className="btn btn-outline-danger" disabled={!!busy||!!error} onClick={()=>setReject(order.id)}>Reject order</button>}</div>}
 {reject===order.id&&<div className="alert alert-warning mt-3" role="alert"><p>Reject this order? This cannot be undone here.</p><button className="btn btn-danger me-2" disabled={!!busy} onClick={()=>update(order,'rejected')}>Confirm rejection</button><button className="btn btn-outline-dark" disabled={!!busy} onClick={()=>setReject(null)}>Keep order</button></div>}
 </article>)}</div>}</>;
}
