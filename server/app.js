import { createStaffAuth } from './auth.js';
// STAFF_ORDERS_V1
import express from 'express';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { transaction, readMenu, readOrder } from './db.js';
class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
const fail=(status,message)=>{throw new HttpError(status,message);};
function text(value,label,max,required=true){if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim()))fail(400,'Invalid '+label+'.');return value.trim();}
export function createApp(db,staffToken){
 if(typeof staffToken!=='string'||staffToken.length<32)throw Error('STAFF_API_TOKEN must contain at least 32 characters.');
 const app=express();app.disable('x-powered-by');
 app.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
 // Local API: reject cross-origin browser writes; no permissive CORS.
 app.use((req,res,next)=>{
  const origin=req.get('origin');
  if(origin && !['http://localhost:5173','http://127.0.0.1:5173','http://localhost:3001','http://127.0.0.1:3001'].includes(origin))return res.status(403).json({error:'Origin not allowed.'});
  next();
 });
 app.use(express.json({limit:'32kb'}));
 const {router:authRouter,protect}=createStaffAuth(db,staffToken);
 app.use('/api/staff',authRouter);
 app.get('/api/health',(req,res)=>res.json({ok:true,database:'connected',mode:'local-development'}));
 app.get('/api/pizzas',(req,res)=>res.json(readMenu(db)));
 function validatePizza(body){
  if(!body||typeof body!=='object')fail(400,'Invalid pizza.');
  const name=text(body.name,'pizza name',80),description=text(body.description??'','description',300,false),prices={};
  for(const size of [8,10,14]){
   const amount=body.prices?.[size],cents=Math.round(amount*100);
   if(typeof amount!=='number'||!Number.isFinite(amount)||cents<1||cents>999999||Math.abs(amount*100-cents)>0.000001)fail(400,'Invalid '+size+' inch price.');
   prices[size]=cents;
  }
  return {name,description,prices};
 }
 function writePrices(id,prices){for(const size of [8,10,14])db.prepare('INSERT INTO pizza_prices(pizza_id,size,price_cents) VALUES(?,?,?) ON CONFLICT(pizza_id,size) DO UPDATE SET price_cents=excluded.price_cents').run(id,size,prices[size]);}
 app.post('/api/pizzas',protect,(req,res)=>{
  const p=validatePizza(req.body),id=randomUUID();
  transaction(db,()=>{db.prepare('INSERT INTO pizzas(id,name,description) VALUES(?,?,?)').run(id,p.name,p.description);writePrices(id,p.prices);});
  res.status(201).json(readMenu(db).find(p=>p.id===id));
 });
 app.put('/api/pizzas/:id',protect,(req,res)=>{
  if(!db.prepare('SELECT id FROM pizzas WHERE id=? AND active=1').get(req.params.id))fail(404,'Pizza not found.');
  const p=validatePizza(req.body);
  transaction(db,()=>{db.prepare('UPDATE pizzas SET name=?,description=? WHERE id=?').run(p.name,p.description,req.params.id);writePrices(req.params.id,p.prices);});
  res.json(readMenu(db).find(p=>p.id===req.params.id));
 });
 app.delete('/api/pizzas/:id',protect,(req,res)=>{
  const result=db.prepare('UPDATE pizzas SET active=0 WHERE id=? AND active=1').run(req.params.id);if(!result.changes)fail(404,'Pizza not found.');res.status(204).end();
 });
 app.post('/api/orders',(req,res)=>{
  const body=req.body;if(!body||typeof body!=='object')fail(400,'Invalid order.');
  const key=req.get('idempotency-key');if(!key||!/^[a-zA-Z0-9_-]{16,100}$/.test(key))fail(400,'Provide an Idempotency-Key of 16 to 100 letters, numbers, underscores or hyphens.');
  const c=body.customer||{},method=c.method;
  if(!['delivery','collection'].includes(method))fail(400,'Invalid fulfilment method.');
  const customer={name:text(c.name,'customer name',80),phone:text(c.phone,'phone',22),method,address:method==='delivery'?text(c.address,'address',300):'',notes:text(c.notes??'','notes',300,false)};
  const digits=customer.phone.replace(/\D/g,'');if(!/^\+?[0-9 ()-]{8,22}$/.test(customer.phone)||digits.length<8||digits.length>15)fail(400,'Invalid phone number.');
  if(!Array.isArray(body.items)||body.items.length<1||body.items.length>100)fail(400,'Choose between 1 and 100 order lines.');
  const seen=new Set();
  const items=body.items.map(item=>{
   if(!item||typeof item.pizzaId!=='string'||![8,10,14].includes(item.size)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>10)fail(400,'Invalid order item.');
   const signature=JSON.stringify([item.pizzaId,item.size]);if(seen.has(signature))fail(400,'Combine duplicate pizza sizes into one line.');seen.add(signature);
   return {pizzaId:item.pizzaId,size:item.size,quantity:item.quantity};
  }).sort((a,b)=>a.pizzaId.localeCompare(b.pizzaId)||a.size-b.size);
  // Ignore customer-supplied prices and totals; only database prices count.
  const hash=createHash('sha256').update(JSON.stringify({customer,items})).digest('hex');
  let replay=false;
  const order=transaction(db,()=>{
   const previous=db.prepare('SELECT id,request_hash FROM orders WHERE request_key=?').get(key);
   if(previous){if(previous.request_hash!==hash)fail(409,'This request key was used for a different order.');replay=true;return readOrder(db,previous.id);}
   const priced=items.map(item=>{
    const p=db.prepare('SELECT p.name,pp.price_cents FROM pizzas p JOIN pizza_prices pp ON pp.pizza_id=p.id WHERE p.id=? AND p.active=1 AND pp.size=?').get(item.pizzaId,item.size);
    if(!p)fail(409,'A selected pizza is no longer available. Refresh the menu.');
    return {...item,name:p.name,unitCents:p.price_cents};
   });
   const subtotal=priced.reduce((sum,i)=>sum+i.unitCents*i.quantity,0),delivery=method==='delivery'?500:0,id='FP-'+randomUUID();
   if(body.expectedTotalCents!==undefined && (!Number.isInteger(body.expectedTotalCents)||body.expectedTotalCents!==subtotal+delivery))fail(409,'Menu prices changed. Return to the menu and refresh, then review your selection before submitting.');
   db.prepare('INSERT INTO orders(id,request_key,request_hash,customer_name,phone,address,notes,method,subtotal_cents,delivery_cents,total_cents) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,key,hash,customer.name,customer.phone,customer.address,customer.notes,method,subtotal,delivery,subtotal+delivery);
   const insert=db.prepare('INSERT INTO order_items(order_id,pizza_id,pizza_name,size,quantity,unit_price_cents) VALUES(?,?,?,?,?,?)');
   for(const item of priced)insert.run(id,item.pizzaId,item.name,item.size,item.quantity,item.unitCents);
   return readOrder(db,id);
  });
  res.status(replay?200:201).json(order);
 });
 app.get('/api/orders',protect,(req,res)=>{
  res.json(db.prepare('SELECT id FROM orders ORDER BY created_at DESC,rowid DESC LIMIT 200').all().map(o=>readOrder(db,o.id)));
 });
 app.get('/api/orders/:id',protect,(req,res)=>{const order=readOrder(db,req.params.id);if(!order)fail(404,'Order not found.');res.json(order);});
 app.patch('/api/orders/:id/status',protect,(req,res)=>{
  const order=readOrder(db,req.params.id);if(!order)fail(404,'Order not found.');
  const transitions={pending:['accepted','rejected'],accepted:['preparing'],preparing:['ready'],ready:order.customer.method==='delivery'?['out_for_delivery']:['completed'],out_for_delivery:['completed'],completed:[],rejected:[]};
  const next=req.body?.status;if(!transitions[order.status].includes(next))fail(409,'Invalid status transition.');
  db.prepare('UPDATE orders SET status=? WHERE id=?').run(next,order.id);res.json(readOrder(db,order.id));
 });
 app.use((req,res)=>res.status(404).json({error:'API route not found.'}));
 app.use((error,req,res,next)=>{
  const status=error instanceof HttpError?error.status:error.type==='entity.parse.failed'?400:error.type==='entity.too.large'?413:500;
  if(status===500)console.error('API error:',error.message);
  res.status(status).json({error:status===500?'Server error. Order was not confirmed.':status===400&&!(error instanceof HttpError)?'Invalid JSON.':status===413?'Request too large.':error.message});
 });
 return app;
}
