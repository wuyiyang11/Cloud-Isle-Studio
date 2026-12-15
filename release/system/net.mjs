import {networkInterfaces} from 'node:os';
import {execFileSync} from 'node:child_process';
import {isIPv4} from 'node:net';
const toInt=s=>s.split('.').reduce((v,n)=>(v<<8)|Number(n),0);
const local=s=>isIPv4(s)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(s);
export function network(ip){
  const adapters=Object.values(networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal&&local(a.address));
  const nic=adapters.find(a=>a.address===ip);
  if(!nic)throw Error('这台电脑上没有可用的局域网地址，请先连接路由器。');
  const mask=toInt(nic.netmask);
  return remote=>isIPv4(remote)&&local(remote)&&((toInt(remote)^toInt(ip))&mask)===0
}
export function address(){
  const command="$ErrorActionPreference='Stop'; Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' | Where-Object {$_.NextHop -ne '0.0.0.0'} | Sort-Object -Property @{Expression={$_.RouteMetric+$_.InterfaceMetric}} | ForEach-Object { Get-NetIPAddress -AddressFamily IPv4 -InterfaceIndex $_.InterfaceIndex -AddressState Preferred -ErrorAction SilentlyContinue | Where-Object {-not $_.SkipAsSource} | Select-Object -ExpandProperty IPAddress }";
  const ips=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:15000}).trim().split(/\s+/);
  const ip=ips.find(local);
  if(!ip)throw Error('没有找到带默认网关的内网地址，请先连接家用路由器或热点。');
  network(ip);return ip;
}