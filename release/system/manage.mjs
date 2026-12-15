import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {isIPv4} from 'node:net';
import {address,network} from './net.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const command=process.argv[2],port=5188;
const status='存档/running.json';
function current(){
 try{
   const data=JSON.parse(readFileSync(status,'utf8'));
   if(!isIPv4(data.ip)||data.port!==port||!/^[a-f0-9]{64}$/.test(data.token))return;
   return data
 }catch{}
}
async function alive(s){
 if(!s)return false;
 try{
   network(s.ip);
   const r=await fetch('http://'+s.ip+':'+port+'/api/info',{signal:AbortSignal.timeout(1300),redirect:'error'});
   const info=await r.json();
   return typeof info.camp==='string'&&/^[A-Z2-9]{8}$/.test(info.camp)&&s.campURL==='http://'+s.ip+':'+port+'/?room='+info.camp&&info.game==='Skyloom LAN'&&typeof info.home==='string'&&s.url==='http://'+s.ip+':'+port+'/?room='+info.home&&/^[A-Z2-9]{8}$/.test(info.home)
 }catch{return false}
}
async function stop(s){
 writeFileSync('存档/stop',s.token);
 for(let i=0;i<60&&current()?.token===s.token;i++)await wait(80);
 if(current()?.token===s.token)throw Error('服务尚未退出。请稍等，再检查房间状态。');
 console.log('房间已关闭，世界保存在「存档」目录。')
}
const ps=(script,args={})=>execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';"+script],{encoding:'utf8',windowsHide:true,timeout:14000,stdio:'ignore',env:{...process.env,...args}});
async function run(){
 let s=current();
 const up=await alive(s);
 if(command==='stop'){
   if(!s){console.log('当前没有正在运行的房间。');return}
   if(!up){try{process.kill(s.pid,0)}catch{console.log('当前房间已关闭。');return}}
   await stop(s);return
 }
 console.log('云屿工坊  /  正在检查局域网…');
 const ip=address();
 if(!up||s.ip!==ip){
   if(up)await stop(s);
   else if(s&&s.ip!==ip){
     writeFileSync('存档/stop',s.token);
     for(let i=0;i<15&&current()?.token===s.token;i++)await wait(100)
   }
   mkdirSync('存档',{recursive:true});
   const oldToken=s?.token;
   ps("Start-Process -FilePath $env:SKY_NODE -ArgumentList @('--no-warnings','system/server.mjs',$env:SKY_IP,'5188') -WorkingDirectory $env:SKY_DIR -WindowStyle Hidden -RedirectStandardError '存档/server.log' -RedirectStandardOutput '存档/console.log'",{SKY_NODE:process.execPath,SKY_IP:ip,SKY_DIR:process.cwd()});
   for(let i=0;i<80;i++){
     await wait(125);s=current();
     if(s?.token&&s.token!==oldToken&&s.ip===ip&&await alive(s))break;
     if(existsSync('存档/server.log')&&readFileSync('存档/server.log','utf8').trim().length>10)break;
   }
   if(!s||s.ip!==ip||!(await alive(s)))throw Error('启动失败，请检查端口 5188 是否被占用，或查看「存档/server.log」。')
 }
 console.log('房间已开放。请把对应链接或二维码发给好友。\n\n生存  '+s.campURL+'\n创造  '+s.url+'\n');
 if(command!=='serve')ps('Start-Process -FilePath $env:SKY_URL',{SKY_URL:s.campURL});
}
run().catch(e=>{console.error(e.message);process.exitCode=1});