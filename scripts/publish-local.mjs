import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const target='outputs/Skyloom-LAN';
const dry=process.argv.includes('--check');
if(!dry&&fs.existsSync(target+'/存档/running.json')){
  throw Error('请先保存游戏并关闭联机，再执行本地发布。')
}
const fixed=['启动联机.cmd','关闭联机.cmd','联机说明.txt','生存指南.txt'];
const system=[
  'server.mjs','manage.mjs','net.mjs','worlds.mjs','qr.mjs','QR-LICENSE.txt',
  'index.html','favicon.svg','grid.mjs','rules.mjs','qrcode.cjs','node.exe','NODE-LICENSE.txt'
];
if(!dry){
  if(process.platform!=='win32'||process.arch!=='x64')throw Error('请在 Windows x64 上使用 x64 版 Node.js 打包。');
  const license=path.join(path.dirname(process.execPath),'LICENSE');
  if(!fs.existsSync(license))throw Error('缺少 Node.js 许可文件，请使用包含 LICENSE 的 Windows x64 版 Node.js。');
  fs.copyFileSync(license,'release/system/NODE-LICENSE.txt');
  fs.copyFileSync(process.execPath,'release/system/node.exe');
}
const files=[...fixed,...system.map(name=>'system/'+name)];
for(const file of files){
  const source=path.join('release',file),dest=path.join(target,file);
  if(!fs.statSync(source).isFile())throw Error('文件缺失 '+source);
  if(fs.existsSync(dest)&&fs.readFileSync(source).equals(fs.readFileSync(dest)))continue;
  if(dry)throw Error('发布目录与构建结果不同 '+file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(source,dest)
}
if(!dry){
  // Use the same allowlist for the ZIP, even when the host has a saved world.
  const zip=path.resolve(target+'.zip');
  const temp=zip+'.'+process.pid+'.tmp';
  const command=`
    $ErrorActionPreference='Stop'
    Add-Type -AssemblyName System.IO.Compression,System.IO.Compression.FileSystem
    $archive=[IO.Compression.ZipFile]::Open($env:SKY_ZIP,'Create',[Text.Encoding]::UTF8)
    try {
      foreach($file in $env:SKY_FILES.Split('|')){
        $source=[IO.Path]::Combine($env:SKY_TEMPLATE,$file)
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$source,$file)
      }
    } finally { $archive.Dispose() }
  `;
  try{
    execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{
      windowsHide:true,stdio:'inherit',cwd:root,
      env:{...process.env,SKY_TEMPLATE:path.resolve('release'),SKY_ZIP:temp,SKY_FILES:files.join('|')}
    });
    fs.renameSync(temp,zip);
  }finally{
    fs.rmSync(temp,{force:true});
  }
}
console.log(dry?'已核对发布文件':'已完成本地发布',files.length,path.resolve(target));
