import {world,transact,starter} from './rules.mjs';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes} from 'node:crypto';
import {isKey,coords,sector,sectors} from './grid.mjs';
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function worlds(filename){
 const db=new DatabaseSync(filename);
 db.exec(`
 PRAGMA busy_timeout=2000;
 PRAGMA journal_mode=WAL;
 PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,born INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS cells(
   rev INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT NOT NULL,region TEXT NOT NULL,
   pos TEXT NOT NULL,block INTEGER NOT NULL,UNIQUE(room,pos));
 CREATE INDEX IF NOT EXISTS nearby ON cells(room,region,rev);`);
 if(!db.prepare("PRAGMA table_info(rooms)").all().some(c=>c.name==='mode'))db.exec("ALTER TABLE rooms ADD COLUMN mode TEXT NOT NULL DEFAULT 'creative'");
 db.exec("CREATE TABLE IF NOT EXISTS packs(room TEXT,actor TEXT,version INTEGER,items TEXT,lastId TEXT,result TEXT,PRIMARY KEY(room,actor))");
 const add=db.prepare('INSERT OR IGNORE INTO rooms(code,born,mode) VALUES(?,?,?)');
 const account=db.prepare("SELECT * FROM packs WHERE room=? AND actor=?");
 const record=db.prepare("INSERT OR REPLACE INTO packs VALUES (?,?,?,?,?,?)");
 const block=db.prepare('SELECT block FROM cells WHERE room=? AND pos=?');
 const terrain=world();
 function create(mode='creative'){
   while(true){
     const code=Array.from(randomBytes(8),n=>alphabet[n%32]).join('');
     if(add.run(code,Date.now(),mode).changes)return code
   }
 }
 const home=db.prepare('SELECT code FROM rooms ORDER BY rowid LIMIT 1').get()?.code??create();
 const camp=db.prepare("SELECT code FROM rooms WHERE mode='survival' ORDER BY rowid LIMIT 1").get()?.code??create('survival');
 const lookup=db.prepare('SELECT born,mode FROM rooms WHERE code=?');
 const save=db.prepare('INSERT OR REPLACE INTO cells(room,region,pos,block) VALUES(?,?,?,?)');
 const core=db.prepare("SELECT rev,pos,block FROM cells WHERE room=? AND region='home' AND rev>? ORDER BY rev LIMIT 2048");
 const far=db.prepare('SELECT rev,pos,block FROM cells WHERE room=? AND region IN (?,?,?,?,?,?,?,?,?) AND rev>? ORDER BY rev LIMIT 2048');
 const live=new Map();
 function present(code,now){
   const players=live.get(code)||new Map();
   for(const [id,p] of players)if(now-p.seen>8500)players.delete(id);
   if(players.size===0)live.delete(code);
   return players
 }
 const sweep=setInterval(()=>{for(const code of live.keys())present(code,Date.now())},15000).unref();
 function sync(body,host,reply){
   const fail=(err='房间数据格式不正确',status=400)=>reply({error:err},status);
   if(!body||typeof body!=='object'||Array.isArray(body))return fail();
   const {code,action,uid,since=0,beyond=0,ops=[],state}=body;
   if(action==='describe'&&typeof code==='string'&&/^[A-Z2-9]{8}$/.test(code)){
     const r=lookup.get(code);
     return r?reply({mode:r.mode}):fail('房间不存在',404)
   }
   if(action==='create')return host?reply({code:create(body.mode==='survival'?'survival':'creative')}):fail('请让房主在主机上创建房间',403);
   if(typeof code!=='string'||!/^[A-Z2-9]{8}$/.test(code)||typeof uid!=='string'||!/^[0-9a-f]{24}$/.test(uid))return fail('房间码格式不正确');
   if(action==='leave'){live.get(code)?.delete(uid);return reply({ok:true})}
   if(action!==undefined||![since,beyond].every(n=>Number.isSafeInteger(n)&&n>=0))return fail();
   if(!Array.isArray(ops)||ops.length>36||ops.some(o=>!Array.isArray(o)||o.length!==2||!isKey(o[0])||!Number.isInteger(o[1])||o[1]<0||o[1]>24))return fail('无效的建造数据');
   if(!Array.isArray(state)||state.length!==6||typeof state[0]!=='string'||state[0].length>28||!state[0].trim()||state.slice(1).some((t,i)=>!Number.isFinite(t)||Math.abs(t)>(i===0||i===2?Number.MAX_SAFE_INTEGER:500)))return fail();
   const room=lookup.get(code);
   if(!room)return fail('找不到这个房间，请向房主确认房间码。',404);
   const now=Date.now(),players=present(code,now);
   if(!players.has(uid)&&players.size>=24)return fail('房间已满，请稍后再试。',409);
   let pack,result;
   if(room.mode==='survival'){
     const {actor,cmd}=body;
     if(ops.length||typeof actor!=='string'||!/^[a-f0-9]{40}$/.test(actor))return fail('生存房间需要新版客户端，请刷新页面。',403);
     if(cmd&&(!Number.isSafeInteger(cmd.version)||typeof cmd.id!=='string'||!/^[a-f0-9]{24}$/.test(cmd.id)))return fail();
     if(!players.has(uid)||cmd||body.enter){
       const row=account.get(code,actor);
       pack={bag:row?JSON.parse(row.items):starter(),version:row?.version??0};
       if(cmd){
         if(row?.lastId===cmd.id)result=JSON.parse(row.result);
         else if(cmd.version!==pack.version)result={error:'背包已更新，请再试一次'};
         else{
           const read=(k,x,y,z)=>block.get(code,String(k))?.block??terrain.get(x,y,z);
           const others=[...players].filter(([id])=>id!==uid).map(([,p])=>p.state.slice(1,4));
           const {bag,...receipt}=transact(pack.bag,cmd,read,state.slice(1,4),others);
           result=receipt;
           if(terrain.tiles.size>16)terrain.prune(state[1],state[3],64);
           if(!result.error){
             db.exec('BEGIN IMMEDIATE');
             try{
               if(result.op){
                 const [k,b]=result.op,[x,,z]=coords(k);
                 save.run(code,typeof k==='number'?'home':sector(x,z),String(k),b);
                 terrain.prune(x,z,64)
               }
               pack={bag,version:pack.version+1};
               record.run(code,actor,pack.version,JSON.stringify(bag),cmd.id,JSON.stringify(result));
               db.exec('COMMIT')
             }catch(e){db.exec('ROLLBACK');throw e}
           }
         }
       }
     }
   }else if(body.cmd)return fail();
   else if(ops.length){
     db.exec('BEGIN IMMEDIATE');
     try{
       for(const [p,b] of ops){
         let area='home';
         if(typeof p==='string'){const [x,,z]=coords(p);area=sector(x,z)}
         save.run(code,area,String(p),b)
       }
       db.exec('COMMIT')
     }catch(e){db.exec('ROLLBACK');throw e}
   }
   players.set(uid,{state,seen:now});live.set(code,players);
   const people=[];
   for(const [id,p] of players)if(id!==uid)people.push([id,...p.state]);
   const center=core.all(code,since),remote=body.beyond===undefined?[]:far.all(code,...sectors(state[1],state[3]),beyond);
   reply({born:room.born,mode:room.mode,pack,result,now,people,ops:[...center.map(r=>[Number(r.pos),r.block]),...remote.map(r=>[r.pos,r.block])],rev:center.at(-1)?.rev??since,beyond:remote.at(-1)?.rev??beyond,more:center.length===2048||remote.length===2048})
 }
 return {home,camp,sync,close(){clearInterval(sweep);db.close()}}
}