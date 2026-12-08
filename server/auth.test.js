import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {scryptSync} from 'node:crypto';
import {once} from 'node:events';
import {openDatabase} from './db.js';
import {createApp} from './app.js';
test('staff login, session protection, expiry and logout',async()=>{
 const temp=mkdtempSync(join(tmpdir(),'fp-staff-test-')),filename=join(temp,'test.sqlite'),token='local-test-token-'.repeat(4);
 const db=openDatabase(filename);let server;
 try{
  const salt='test-salt-for-automated-tests';
  db.prepare('INSERT INTO staff_users(id,username,salt,password_hash) VALUES(?,?,?,?)').run('test-user','optimus',salt,scryptSync('test-password-only',salt,64).toString('hex'));
  server=createApp(db,token).listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
  async function request(route,method='GET',body,cookie='',header=true){return fetch(base+route,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{}),...(header?{'X-FourPizza-Client':'staff'}:{})},body:body?JSON.stringify(body):undefined});}
  assert.equal((await request('/api/staff/session')).status,401);
  assert.equal((await request('/api/orders')).status,401);
  assert.equal((await request('/api/staff/login','POST',{username:'optimus',password:'wrong'})).status,401);
  assert.equal((await request('/api/staff/login','POST',{username:'optimus',password:'test-password-only'},'',false)).status,403);
  let response=await request('/api/staff/login','POST',{username:'optimus',password:'test-password-only'});assert.equal(response.status,200);
  assert.match(response.headers.get('set-cookie'),/HttpOnly/);assert.match(response.headers.get('set-cookie'),/SameSite=Strict/);
  let cookie=response.headers.get('set-cookie').split(';')[0];
  assert.equal((await request('/api/staff/session','GET',undefined,cookie)).status,200);
  assert.equal((await request('/api/orders','GET',undefined,cookie)).status,200);
  assert.equal((await request('/api/pizzas','POST',{name:'Session pizza',description:'Test',prices:{8:10,10:15,14:20}},cookie,false)).status,403);
  assert.equal((await request('/api/pizzas','POST',{name:'Session pizza',description:'Test',prices:{8:10,10:15,14:20}},cookie)).status,201);
  assert.equal((await request('/api/staff/logout','POST',{},cookie)).status,204);
  assert.equal((await request('/api/orders','GET',undefined,cookie)).status,401);
  response=await request('/api/staff/login','POST',{username:'optimus',password:'test-password-only'});cookie=response.headers.get('set-cookie').split(';')[0];
  db.prepare('UPDATE staff_sessions SET expires_at=0').run();assert.equal((await request('/api/orders','GET',undefined,cookie)).status,401);
  console.log('SUCCESS: Password login, protected orders, CSRF header, HttpOnly cookie, logout and session expiry passed.');
 }finally{if(server)await new Promise(r=>server.close(r));db.close();rmSync(temp,{recursive:true,force:true});}
});
