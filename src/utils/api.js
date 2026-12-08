import axios from 'axios';
// Keep the same request key when retrying an identical submission.
const pending = new Map();
export async function submitOrder(customer, items, expectedTotalCents) {
 const body={customer,items:items.map(({pizza,quantity})=>({pizzaId:pizza.flavourId,size:pizza.size,quantity})).sort((a,b)=>a.pizzaId.localeCompare(b.pizzaId)||a.size-b.size),expectedTotalCents};
 const signature=JSON.stringify(body);
 if(!pending.has(signature))pending.set(signature,createRequestKey());
 const key=pending.get(signature);
 const {data}=await axios.post('/api/orders',body,{headers:{'Idempotency-Key':key},timeout:15000});
 if(!data?.id||!Array.isArray(data.items)||!Number.isInteger(data.total))throw Error('The server response could not be verified. Retry without changing the order.');
 // Retain completed request keys in this page session in case navigation is interrupted.
 return {...data,items:data.items.map(item=>({...item,id:item.pizzaId+'--'+item.size}))};
}

// REQUEST_KEY_COMPAT_V1
function createRequestKey() {
  const c = globalThis.crypto;
  if (typeof c?.randomUUID === 'function') return c.randomUUID();

  if (typeof c?.getRandomValues !== 'function') {
    throw new Error('Open http://localhost:5173 in a current browser and try again.');
  }

  return Array.from(
    c.getRandomValues(new Uint8Array(16)),
    b => b.toString(16).padStart(2, '0')
  ).join('');
}
