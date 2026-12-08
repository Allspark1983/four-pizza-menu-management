import { openDatabase } from './db.js';
import { randomUUID, randomBytes, scryptSync } from 'node:crypto';
let input='';for await(const chunk of process.stdin){input+=chunk;if(input.length>8192)throw Error('Input too large.');}
let db;
try{
 const {username,password}=JSON.parse(Buffer.from(input.trim(),'base64').toString('utf8'));
 const name=typeof username==='string'?username.trim().toLowerCase():'';
 if(!/^[a-z0-9._-]{3,40}$/.test(name))throw Error('Username must be 3-40 letters, numbers, dots, underscores or hyphens.');
 if(typeof password!=='string'||password.length<12||password.length>200)throw Error('Password must contain 12-200 characters.');
 db=openDatabase();
 if(db.prepare('SELECT id FROM staff_users LIMIT 1').get())throw Error('A staff account already exists. Existing password was not changed.');
 const salt=randomBytes(16).toString('hex'),derived=scryptSync(password,salt,64).toString('hex');
 db.prepare('INSERT INTO staff_users(id,username,salt,password_hash) VALUES(?,?,?,?)').run(randomUUID(),name,salt,derived);
 console.log('SUCCESS: Staff account created: '+name);
 console.log('SUCCESS: Only a salted password hash was saved. Password was not printed.');
}catch(error){console.error('ERROR: '+error.message);process.exitCode=1;}finally{if(db)db.close();}
