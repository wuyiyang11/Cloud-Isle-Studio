// The original 12x12 chunks keep their v1 cell addresses. Outside that square
// coordinates are canonical signed decimal tuples, including on the wire.
export const SIDE=48, HEIGHT=80, SECTOR=5*SIDE;
export const core=(x,z)=>x>=-96&&x<96&&z>=-96&&z<96;
export const valid=(x,y,z)=>Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&Number.isInteger(y)&&y>=0&&y<HEIGHT;
export const key=(x,y,z)=>core(x,z)?(y*192+z+96)*192+x+96:x+':'+y+':'+z;
export const coords=k=>typeof k==='string'&&k.includes(':')?k.split(':').map(Number):[k%192-96,Math.floor(k/36864),Math.floor(k/192)%192-96];
export function isKey(k){
  if(typeof k==='number')return Number.isInteger(k)&&k>=0&&k<192*192*HEIGHT;
  if(typeof k!=='string'||k.length>40||!/^(-?\d+):(\d+):(-?\d+)$/.test(k))return false;
  const [x,y,z]=coords(k);
  return valid(x,y,z)&&key(x,y,z)===k
}
export const sector=(x,z)=>Math.floor(x/SECTOR)+','+Math.floor(z/SECTOR);
export function sectors(x,z){
  const cx=Math.floor(x/SECTOR),cz=Math.floor(z/SECTOR),ids=[];
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)ids.push((cx+i)+','+(cz+j));
  return ids
}
export function rand(a,b=0,c=0){
  let x=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,1274126177)|0;
  x=Math.imul(x^(x>>>13),1274126177);
  return ((x^(x>>>16))>>>0)/4294967296;
}
