import { useEffect, useState } from 'react';
import { staffApi } from '../utils/staffApi';
export default function StaffAccess({required,children}){
 const [user,setUser]=useState(null),[checking,setChecking]=useState(true);
 const [username,setUsername]=useState(''),[password,setPassword]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  if(!required)return;
  const controller=new AbortController();setChecking(true);
  staffApi.get('/api/staff/session',{signal:controller.signal}).then(({data})=>{if(!controller.signal.aborted)setUser(data);}).catch(e=>{if(!controller.signal.aborted){setUser(null);if(e.response?.status!==401)setError('Cannot reach staff access. Check the backend is running.');}}).finally(()=>{if(!controller.signal.aborted)setChecking(false);});
  const expire=()=>{setUser(null);setPassword('');};window.addEventListener('fourpizza:staff-expired',expire);
  return()=>{controller.abort();window.removeEventListener('fourpizza:staff-expired',expire);};
 },[required]);
 async function login(e){e.preventDefault();if(busy)return;setBusy(true);setError('');try{const {data}=await staffApi.post('/api/staff/login',{username,password});setUser(data);setPassword('');}catch(e){setError(e.response?.data?.error||'Cannot sign in. Check the backend is running.');}finally{setBusy(false);}}
 async function logout(){setBusy(true);setError('');try{await staffApi.post('/api/staff/logout');setUser(null);setPassword('');}catch(e){setError('Could not sign out. Please retry.');}finally{setBusy(false);}}
 if(!required)return children;
 if(checking)return <p role="status">Checking staff access...</p>;
 if(!user)return <section className="panel p-4 staff-login"><p className="eyebrow">FOUR PIZZA TEAM</p><h1>Staff sign in</h1><p>Use the local staff account you created in the terminal.</p>{error&&<p role="alert" className="alert alert-danger">{error}</p>}<form onSubmit={login}><label htmlFor="staff-user" className="form-label">Username</label><input id="staff-user" className="form-control mb-3" autoComplete="username" required maxLength={40} value={username} onChange={e=>setUsername(e.target.value)} disabled={busy}/><label htmlFor="staff-password" className="form-label">Password</label><input id="staff-password" type="password" className="form-control mb-4" autoComplete="current-password" required maxLength={200} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/><button className="btn btn-primary" disabled={busy}>{busy?'Signing in...':'Sign in'}</button></form></section>;
 return <><div className="staff-session-bar"><span>Signed in as <strong>{user.username}</strong></span><button className="btn btn-outline-dark btn-sm" onClick={logout} disabled={busy}>Sign out</button></div>{error&&<p role="alert" className="alert alert-danger">{error}</p>}{children}</>;
}
