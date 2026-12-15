import {solid,valid,key} from './world.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function raycast(w,origin,dir){
 let x=Math.floor(origin.x),y=Math.floor(origin.y),z=Math.floor(origin.z);
 const i=Math.sign(dir.x),j=Math.sign(dir.y),k=Math.sign(dir.z);
 const u=Math.abs(1/dir.x),v=Math.abs(1/dir.y),r=Math.abs(1/dir.z);
 let X=i?Math.abs((x+(i>0)-origin.x)*u):Infinity,Y=j?Math.abs((y+(j>0)-origin.y)*v):Infinity,Z=k?Math.abs((z+(k>0)-origin.z)*r):Infinity;
 let a=0,b=0,c=0,d=0;
 while(d<=7){
   const type=w.get(x,y,z);
   if(type && (type!==13||Math.floor(origin.y)>y&&b===1))return {x,y,z,a,b,c,type};
   if(X<Y&&X<Z){x+=i;d=X;X+=u;a=-i;b=0;c=0}
   else if(Y<Z){y+=j;d=Y;Y+=v;b=-j;a=0;c=0}
   else{z+=k;d=Z;Z+=r;c=-k;a=0;b=0}
 }
}
export function overlaps(x,y,z,X,Y,Z){
 return x+.29>X&&x-.29<X+1&&z+.29>Z&&z-.29<Z+1&&y+1.78>Y&&y<Y+1
}
export function collides(w,x,y,z){
 if(y>83)return true;
 for(let i=Math.floor(x-.29);i<=Math.floor(x+.29);i++)
 for(let j=Math.floor(y);j<=Math.floor(y+1.78);j++)
 for(let k=Math.floor(z-.29);k<=Math.floor(z+.29);k++)
 if(solid(w.get(i,j,k)))return true;
 return false
}
export function targetEdit(w,p,hit,block,avatars){
 if(!hit)return null;
 let {x,y,z,a,b,c}=hit;
 if(block){x+=a;y+=b;z+=c;
   if(!valid(x,y,z)||solid(w.get(x,y,z))||overlaps(p.x,p.y,p.z,x,y,z))return null;
   for(let peer of avatars.values()){
      const t=peer.to;if(overlaps(t.x,t.y,t.z,x,y,z))return null;
   }
 }
 return [key(x,y,z),block];
}
