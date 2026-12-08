import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export function transaction(db, action) {
 db.exec('BEGIN IMMEDIATE');
 try { const result=action();db.exec('COMMIT');return result; }
 catch(error){db.exec('ROLLBACK');throw error;}
}
export function openDatabase(filename=resolve(projectRoot,'data/fourpizza.sqlite'), seedPath=resolve(projectRoot,'public/json/pizzas.json')) {
 if(filename!==':memory:')mkdirSync(dirname(resolve(filename)),{recursive:true});
 const db=new DatabaseSync(filename);
 try {
  db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
  db.exec(readFileSync(resolve(projectRoot,'server/schema.sql'),'utf8'));
  if(!db.prepare("SELECT value FROM app_settings WHERE key='menu_seeded'").get()){
   const seed=JSON.parse(readFileSync(seedPath,'utf8').replace(/^\uFEFF/,''));
   if(!Array.isArray(seed)||!seed.length)throw Error('Seed menu must be a non-empty array.');
   transaction(db,()=>{
    const pizza=db.prepare('INSERT INTO pizzas(id,name,description) VALUES(?,?,?)');
    const price=db.prepare('INSERT INTO pizza_prices(pizza_id,size,price_cents) VALUES(?,?,?)');
    for(const p of seed){
     if(typeof p.id!=='string'||!p.id||typeof p.name!=='string'||!p.name.trim())throw Error('Invalid seed pizza.');
     pizza.run(p.id,p.name.trim(),p.description||'');
     for(const size of [8,10,14]){
      const amount=p.prices?.[size], cents=Math.round(amount*100);
      if(typeof amount!=='number'||!Number.isFinite(amount)||cents<1||cents>999999||Math.abs(amount*100-cents)>0.000001)throw Error('Missing or invalid prices for '+p.name);
      price.run(p.id,size,cents);
     }
    }
    db.prepare("INSERT INTO app_settings(key,value) VALUES('menu_seeded','1')").run();
   });
  }
  return db;
 } catch(error){db.close();throw error;}
}
export function readMenu(db){
 return db.prepare('SELECT id,name,description FROM pizzas WHERE active=1 ORDER BY rowid').all().map(p=>({...p,prices:Object.fromEntries(db.prepare('SELECT size,price_cents FROM pizza_prices WHERE pizza_id=? ORDER BY size').all(p.id).map(r=>[r.size,r.price_cents/100]))}));
}
export function readOrder(db,id){
 const o=db.prepare('SELECT * FROM orders WHERE id=?').get(id);if(!o)return null;
 return {id:o.id,reference:o.id,status:o.status,createdAt:o.created_at,customer:{name:o.customer_name,phone:o.phone,address:o.address,notes:o.notes,method:o.method},subtotal:o.subtotal_cents,delivery:o.delivery_cents,total:o.total_cents,items:db.prepare('SELECT pizza_id AS pizzaId,pizza_name AS name,size,quantity,unit_price_cents AS unitCents FROM order_items WHERE order_id=? ORDER BY id').all(id)};
}
