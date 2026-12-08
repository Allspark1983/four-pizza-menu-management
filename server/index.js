import { openDatabase, projectRoot } from './db.js';
import { createApp } from './app.js';
import { resolve } from 'node:path';
const db=openDatabase();
let server;
try {
 const app=createApp(db,process.env.STAFF_API_TOKEN);
 server=app.listen(3001,'127.0.0.1',()=>{
  console.log('SUCCESS: Four Pizza API at http://127.0.0.1:3001');
  console.log('DATABASE: '+resolve(projectRoot,'data/fourpizza.sqlite'));
  console.log('Local development only. Orders are saved locally; no payment or actual shop notification.');
 });
 server.on('error',error=>{console.error('ERROR: '+error.message);db.close();process.exitCode=1;});
} catch(error){db.close();console.error('ERROR: '+error.message);process.exitCode=1;}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(server)server.close(()=>{db.close();process.exit(0);});});
