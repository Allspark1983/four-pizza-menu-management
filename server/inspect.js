import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectRoot } from './db.js';
const filename=resolve(projectRoot,'data/fourpizza.sqlite');
if(!existsSync(filename)){console.error('ERROR: Database not created yet. Run npm run server first.');process.exit(1);}
const db=new DatabaseSync(filename,{readOnly:true});
console.log('DATABASE: '+filename);
console.table(db.prepare('SELECT p.id,p.name,pp.size,pp.price_cents/100.0 AS price FROM pizzas p JOIN pizza_prices pp ON pp.pizza_id=p.id WHERE p.active=1 ORDER BY p.rowid,pp.size').all());
console.log('Orders saved: '+db.prepare('SELECT count(*) AS count FROM orders').get().count);
console.table(db.prepare('SELECT id AS reference,status,method,total_cents/100.0 AS total,created_at AS created FROM orders ORDER BY created_at DESC LIMIT 10').all());
console.log('SUCCESS: Database inspection complete. Customer contact details omitted.');db.close();
