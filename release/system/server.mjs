import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync,unlinkSync,existsSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {network} from './net.mjs';
import {worlds} from './worlds.mjs';
import {invitePng} from './qr.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const ip=process.argv[2],port=Number(process.argv[3]||5188);
const local=network(ip),host=ip+':'+port,base='http://'+host;
const token=randomBytes(32).toString('hex');
const html=readFileSync('system/index.html'),gzip=gzipSync(html,{level:3}),icon=readFileSync('system/favicon.svg');
const status='存档/running.json';
mkdirSync('存档',{recursive:true});
let store,stopping=false;
function stop(){
 if(stopping)return;
 stopping=true;
 server.close(()=>{
   store?.close();
   try{if(JSON.parse(readFileSync(status,'utf8')).token===token)unlinkSync(status)}catch{}
   process.exit(0)
 });
 setTimeout(()=>server.closeAllConnections(),1200).unref()
}
const server=createServer({requestTimeout:12000,headersTimeout:9000},async(req,res)=>{
 const peer=req.socket.remoteAddress,owner=peer===ip;
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
 function send(data,type,status=200){res.writeHead(status,{'Content-Type':type,'Content-Length':data.length});res.end(data)}
 function json(value,status=200){send(Buffer.from(JSON.stringify(value)),'application/json; charset=utf-8',status)}
 const deny=()=>json({error:'仅限本局域网客户端访问'},403);
 try{
   if(!local(peer)||req.headers.host!==host)return deny();
   if(stopping)return json({error:'房间正在关闭'},503);
   const page=req.url.split('?')[0];
   if(req.method==='GET'||req.method==='HEAD'){
     if(page==='/'||page==='/index.html'){
       const zipped=/\bgzip\b/.test(req.headers['accept-encoding']||'');
       if(zipped)res.setHeader('Content-Encoding','gzip');
       res.setHeader('Vary','Accept-Encoding');
       return send(zipped?gzip:html,'text/html; charset=utf-8')
     }
     if(page==='/favicon.svg'||page==='/favicon.ico')return send(icon,'image/svg+xml');
     if(page==='/api/info'){
       if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==base))return deny();
       return json({game:'Skyloom LAN',home:owner?store.home:undefined,camp:owner?store.camp:undefined})
     }
     return json({},404)
   }
   if(req.method!=='POST'||page!=='/api/room')return json({},404);
   if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==base)||req.headers['content-type']?.split(';')[0].trim()!=='application/json')return deny();
   let len=0,buf=[];
   for await(const chunk of req){
     len+=chunk.length;
     if(len>8192)return json({error:'请求数据过大'},413);
     buf.push(chunk)
   }
   let body;
   try{body=JSON.parse(Buffer.concat(buf).toString('utf8'))}catch{return json({},400)}
   store.sync(body,owner,json)
 }catch(e){console.error(e);if(!res.headersSent)json({error:'房间保存失败，请检查主机磁盘空间。'},500)}
});
server.maxConnections=240;
server.on('error',err=>{console.error(err);process.exit(1)});
server.listen(port,ip,()=>{
 store=worlds('存档/world.sqlite');
 const url=base+'/?room='+store.home;
 writeFileSync('邀请好友.png',invitePng(url));
 const campURL=base+'/?room='+store.camp;
 writeFileSync('生存邀请.png',invitePng(campURL));
 writeFileSync('房间地址.txt','\ufeff云屿工坊 · 局域网版\r\n\r\n生存模式　'+campURL+'\r\n房间码　'+store.camp+'\r\n\r\n创造模式　'+url+'\r\n房间码　'+store.home+'\r\n\r\n仅分享给同一局域网内的朋友。若主机换了网络，请重新启动并发送新地址。\r\n');
 writeFileSync(status,JSON.stringify({ip,port,url,campURL,pid:process.pid,token}));
 // Administrative control stays on disk, even when the network adapter disconnects.
 setInterval(()=>{
   try{
     if(JSON.parse(readFileSync(status,'utf8')).token!==token)return stop();
     if(existsSync('存档/stop')&&readFileSync('存档/stop','utf8')===token){
       unlinkSync('存档/stop');stop()
     }
   }catch{}
 },600).unref();
 console.log(url)
});
process.on('SIGINT',stop);process.on('SIGTERM',stop);