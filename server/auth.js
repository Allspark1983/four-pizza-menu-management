import { Router } from 'express';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const derive=promisify(scrypt);
const hash=value=>createHash('sha256').update(value).digest('hex');
const cookieName='fourpizza_staff';
const lifetime=8*60*60*1000;
export function createStaffAuth(db,staffToken){
 const router=Router(), attempts=new Map();
 function session(req){
  const match=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='));
  if(!match)return null;
  const token=match.slice(cookieName.length+1);if(!/^[a-f0-9]{64}$/.test(token))return null;
  return db.prepare('SELECT u.username,s.token_hash FROM staff_sessions s JOIN staff_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').get(hash(token),Date.now());
 }
 function protect(req,res,next){
  const actual=Buffer.from(req.get('authorization')||''),expected=Buffer.from('Bearer '+staffToken);
  if(actual.length===expected.length && timingSafeEqual(actual,expected))return next();
  const user=session(req);if(!user)return res.status(401).json({error:'Please sign in to staff access.'});
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('X-FourPizza-Client')!=='staff')return res.status(403).json({error:'Staff request header required.'});
  req.staff=user;next();
 }
 router.get('/session',(req,res)=>{const user=session(req);if(!user)return res.status(401).json({error:'Please sign in.'});res.json({username:user.username});});
 router.post('/login',async(req,res)=>{
  if(req.get('X-FourPizza-Client')!=='staff')return res.status(403).json({error:'Staff request header required.'});
  const ip=req.ip,now=Date.now();
  for(const [key,value]of attempts)if(value.until<=now)attempts.delete(key);
  const entry=attempts.get(ip)||{count:0,until:now+15*60*1000};
  if(entry.count>=10)return res.status(429).json({error:'Too many login attempts. Wait 15 minutes.'});
  entry.count++;attempts.set(ip,entry);
  const username=typeof req.body?.username==='string'?req.body.username.trim().toLowerCase():'',password=req.body?.password;
  if(username.length>80||typeof password!=='string'||password.length>200)return res.status(401).json({error:'Incorrect username or password.'});
  const user=db.prepare('SELECT * FROM staff_users WHERE username=?').get(username);
  // Do the same password work for an unknown user to avoid a quick lookup signal.
  const derived=await derive(password,user?.salt||'unknown-user-placeholder-salt',64);
  const expected=Buffer.from(user?.password_hash||'00'.repeat(64),'hex');
  if(!user||derived.length!==expected.length||!timingSafeEqual(derived,expected))return res.status(401).json({error:'Incorrect username or password.'});
  attempts.delete(ip);
  db.prepare('DELETE FROM staff_sessions WHERE expires_at<=?').run(now);
  const old=session(req);if(old)db.prepare('DELETE FROM staff_sessions WHERE token_hash=?').run(old.token_hash);
  const token=randomBytes(32).toString('hex');
  db.prepare('INSERT INTO staff_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hash(token),user.id,now+lifetime);
  res.cookie(cookieName,token,{httpOnly:true,sameSite:'strict',secure:false,path:'/',maxAge:lifetime});
  res.json({username:user.username});
 });
 router.post('/logout',protect,(req,res)=>{
  const user=session(req);if(user)db.prepare('DELETE FROM staff_sessions WHERE token_hash=?').run(user.token_hash);
  res.clearCookie(cookieName,{httpOnly:true,sameSite:'strict',secure:false,path:'/'});res.status(204).end();
 });
 return {router,protect};
}
