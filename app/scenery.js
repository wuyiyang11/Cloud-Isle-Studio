import * as T from 'three';
import {rand,gems} from './world.js';
const V=T.Vector3, C=T.Color;
export function scenery(scene,w,found){
 const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial();
 const flat=new T.MeshBasicMaterial({fog:false});
 function model(parts,parent=scene,material=mat){
   const mesh=new T.InstancedMesh(geo,material,parts.length);
   parts.forEach(([x,y,z,l,h,d,color],i)=>{
     mesh.setMatrixAt(i,new T.Matrix4().makeScale(l,h,d).setPosition(x,y,z));
     mesh.setColorAt(i,new C(color));
   });
   mesh.castShadow=material===mat;mesh.receiveShadow=material===mat;parent.add(mesh);return mesh
 }
 const sky=new T.Mesh(new T.SphereGeometry(210,32,24),new T.ShaderMaterial({
   depthWrite:false,side:T.BackSide,
   uniforms:{high:{value:new C('#388aec')},low:{value:new C('#d6f6ff')},sun:{value:new V()}},
   vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;uniform vec3 high,low,sun;
    void main(){vec3 d=normalize(dir);float k=smoothstep(-.08,.79,d.y);
    vec3 tint=mix(low,high,pow(k,.54));float f=max(dot(d,sun),0.);
    tint+=vec3(1.,.7,.3)*pow(f,32.)*.32;
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
    }`
 }));
 sky.renderOrder=-5;sky.frustumCulled=false;scene.add(sky);
 scene.fog=new T.FogExp2('#d0efff',.013);
 const hemi=new T.HemisphereLight('#fffaff','#dfdaff',1.92);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff0cc',2.36);sun.castShadow=true;
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.042;sun.shadow.bias=-.00035;
 Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:.2,far:138});
 sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
 const disc=model([[0,0,0,8,8,1,'#fffed3']],scene,flat);
 const points=[];
 for(let i=0;i<950;i++){const a=i*89.4,h=rand(i,124)*1.6;points.push(169*Math.cos(a)*Math.cos(h),169*Math.sin(h),169*Math.sin(a)*Math.cos(h))}
 const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),new T.PointsMaterial({size:1.6,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}));scene.add(stars);
 const clouds=[];
 for(let i=0;i<98;i++){
   const a=rand(i,935)*Math.PI*2,r=30+rand(i,72)*118;
   const x=r*Math.cos(a),z=r*Math.sin(a),y=i%2===0?60+rand(i,933)*32:5+rand(i,102)*11;
   for(let j=0;j<5;j++)clouds.push([x+j*4,y+rand(i,j)*3,z+rand(j,i)*7,6+rand(i,j)*13,2+rand(i,j)*5,5+rand(i,j)*9,'#ffffff'])
 }
 const cloudMat=new T.MeshLambertMaterial();
 const cloud=model(clouds,scene,cloudMat);
 const rotor=new T.Group();scene.add(rotor);rotor.position.set(.5,40.5,1.1);
 const wood='#975021',light='#d79042';
 for(let k=0;k<4;k++){
   const sail=model([[0,2.85,0,.2,5.8,.28,wood],[.67,3.95,-.05,1.19,3.37,.12,'#fff3cf'],[1.33,3.88,0,.14,3.87,.25,wood],...[2,2.9,3.8,4.7,5.6].map(y=>[.68,y,.1,1.7,.12,.23,light])],rotor);
   sail.rotation.z=k*Math.PI*.5;
 }
 model([[0,0,0,1.02,1.02,.76,wood],[0,0,.41,.54,.54,.48,'#feca61']],rotor);
 // Compact fence runs line the meadow, away from the path.
 const rails=[];
 for(let [x,z] of [[7,3],[8,11],[-13,12],[-15,-5]]){
  for(let i=0;i<4;i++){
   let h=w.top(x,z+i*1.5|0);
   if(h===32){rails.push([x+.5,33.54,z+i*1.5,.26,1.08,.26,wood]);if(i!==3)for(let y of [.33,.79])rails.push([x+.5,33+y,z+i*1.5+.75,.16,.18,1.5,light])}
  }
 }
 // Decorative rails are low, allowing automatic stepping over them.
 if(rails.length)model(rails);
 const petalParts=[];
 for(let i=0;i<350;i++)petalParts.push([0,0,0,1,1,1,i%3?'#ffb9cc':'#fff7ae']);
 const petals=model(petalParts,scene,new T.MeshBasicMaterial());petals.frustumCulled=false;
 const dummy=new T.Object3D();
 const animals=[];
 for(let [x,z] of [[-2,8],[6,6],[-11,11],[9,13],[5,-13],[40,7],[-38,19]]){
  const cream='#fff4dd',eye='#39283a';
  const bunny=model([[0,.33,0,.54,.5,.66,cream],[0,.64,.24,.59,.51,.49,cream],[0,.38,-.38,.22,.22,.2,'#fffefa'],[0,.56,.51,.08,.055,.04,'#eb807f'],...[-1,1].flatMap(i=>[[i*.155,1.02,.16,.14,.45,.18,cream],[i*.155,1.02,.255,.075,.29,.03,'#ffa8a6'],[i*.165,.66,.496,.07,.1,.036,eye],[i*.18,.107,.16,.2,.21,.45,'#ffdec0']])]);
  bunny.position.set(x+.5,w.top(x,z)+1,z+.5);animals.push({bunny,x:x+.5,z:z+.5,y:bunny.position.y})
 }
 const warm=[[.5,34.7,.65],[6.25,34.55,6.65],[-.5,34.65,11.5]].map(pos=>{
   const lamp=new T.PointLight('#ffb343',2,6,1.6);lamp.position.set(...pos);scene.add(lamp);return lamp
 });
 const jewels=gems.map(([x,y,z],i)=>{
   const stone=new T.Group();scene.add(stone);stone.position.set(x,y,z);
   let parts=[];
   for(let j=-4;j<=4;j++){
     const width=[9,5,3,1,1][Math.abs(j)];
     parts.push([0,j*.125,0,width*.125,.125,.19,'#ffaa13']);
     if(width>1)parts.push([0,j*.125,0,(width-1)*.125,.124,.21,'#fff582'])
   }
   parts.push([0,0,0,.27,.29,.24,'#ffffff']);
   model(parts,stone,flat);stone.visible=!found.includes(i);return stone
 });
 const birds=[];
 for(let i=0;i<12;i++){
    const group=new T.Group();scene.add(group);
    model([[0,0,0,.3,.34,.86,'#ffffff'],[0,.06,.49,.21,.17,.23,'#f99a39']],group);
    const wings=[-1,1].map(n=>model([[n*.56,.09,0,1.07,.136,.43,'#fff5dd'],[n*1.14,.03,0,.17,.14,.4,'#54586b']],group));
    birds.push({group,wings})
 }
 const avatars=new Map();
 function avatar(name,id){
   const coat=['#ff8357','#fdb638','#37bca7','#6f95ff'][parseInt(id[0],16)%4];
   const obj=model([[0,1.38,0,.72,.64,.64,coat],[0,1.7,0,.4,.1,.49,coat],[0,1.38,.32,.62,.41,.08,'#253856'],[0,.78,0,.62,.62,.48,'#fffae3'],[0,.98,0,.7,.14,.57,coat],[0,.76,-.31,.5,.6,.22,'#964a30'],...[-1,1].flatMap(n=>[[n*.146,1.4,.377,.071,.129,.03,'#befcff'],[n*.17,.245,0,.23,.49,.28,'#334260'],[n*.417,.788,0,.19,.53,.28,coat]])]);
   const c=document.createElement('canvas');c.width=512;c.height=82;
   const ctx=c.getContext('2d');ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.fillStyle='#182538bb';ctx.fillRect(0,0,512,82);ctx.fillStyle='white';ctx.fillText(name,256,56,480);
   const label=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true}));label.scale.set(2.8,.45,1);label.position.y=2.2;obj.add(label);
   return {obj,label,to:obj.position.clone(),yaw:0}
 }
 function people(list){
  for(const [id,{obj,label}] of avatars)if(!list.find(s=>s[0]===id)){
    label.material.map.dispose();label.material.dispose();obj.dispose();scene.remove(obj);avatars.delete(id)
  }
  for(let [id,name,x,y,z,yaw] of list){
    if(!avatars.has(id)){
      const a=avatar(name,id);a.obj.position.set(x,y,z);avatars.set(id,a)
    }
    const a=avatars.get(id);a.to.set(x,y,z);a.yaw=yaw+Math.PI
  }
 }
 const low=sky.material.uniforms.low.value,high=sky.material.uniforms.high.value;
 const nightH=new C('#071436'),dayH=new C('#2880e9'),nightL=new C('#303868'),dayL=new C('#d7f6ff'),dusk=new C('#ffaf7e');
 let lastX=Infinity,lastZ=Infinity;
 function animate(t,dt,hour,cam){
   const phase=(hour-6)*Math.PI/12,s=Math.sin(phase),day=T.MathUtils.smoothstep(s,-.26,.38),evening=1-T.MathUtils.smoothstep(Math.abs(s),.02,.43);
   high.copy(nightH).lerp(dayH,day);low.copy(nightL).lerp(dayL,day).lerp(dusk,evening*.73);
   scene.fog.color.copy(low);
   hemi.intensity=1.05+day*.86;hemi.color.set('#9596ff').lerp(new C('#fffaff'),day);hemi.groundColor.set('#7371ad').lerp(new C('#e2d8ff'),day);
   sun.intensity=.4+day*2.05;sun.color.set('#acbefb').lerp(new C('#fff4d9'),day).lerp(dusk,evening);
   const dir=sky.material.uniforms.sun.value.set(-Math.cos(phase),Math.max(.12,Math.abs(s)),.49).normalize();
   const sx=Math.floor(cam.x/10)*10,sz=Math.floor(cam.z/10)*10;
   sun.position.copy(dir).multiplyScalar(68).add(sun.target.position.set(sx,33,sz));
   if(sx!==lastX||sz!==lastZ){sun.shadow.needsUpdate=true;lastX=sx;lastZ=sz}
   sky.position.copy(cam);stars.position.copy(cam);stars.material.opacity=1-day;stars.visible=day<1;
   disc.position.copy(dir).multiplyScalar(142).add(cam);disc.lookAt(cam);
   // Recycle clouds around the camera at the fog horizon.
   cloud.frustumCulled=false;cloud.position.set(cam.x,0,cam.z);
   for(let i=0;i<clouds.length;i++){
     const j=Math.floor(i/5)*5,[x,y,z,l,h,d]=clouds[i];
     const tx=x+Math.sin(t*.009)*37-cam.x,tz=z-cam.z;
     const dx=Math.round((clouds[j][0]+Math.sin(t*.009)*37-cam.x)/280)*280;
     const dz=Math.round((clouds[j][2]-cam.z)/280)*280;
     dummy.matrix.makeScale(l,h,d).setPosition(tx-dx,y,tz-dz);
     cloud.setMatrixAt(i,dummy.matrix)
   }
   cloud.instanceMatrix.needsUpdate=true;
   rotor.rotation.z=.65+t*.23;rotor.visible=w.get(0,40,0)===2;
   petals.visible=Math.abs(cam.x)<110&&Math.abs(cam.z)<110;
   if(petals.visible)for(let i=0;i<350;i++){
     const b=i%4;
     dummy.position.set([12,-15,-11,11][b]+Math.sin(i*127)*5+Math.sin(t*.8+i)*1.2-(t*.62+i*2.4)%14,32+((t*-.85+rand(i,52)*12)%12+12)%12,[0,-9,17,16][b]+Math.cos(i*31)*5+Math.sin(t*.55+i));
     dummy.scale.set(.103,.024,.081);dummy.rotation.set(i+t,i,t*1.7);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix)
   }
   petals.instanceMatrix.needsUpdate=true;
   animals.forEach(({bunny,x,z,y},i)=>{
     const a=t*.54+i*31;
     const px=x+.94*Math.cos(a),pz=z+.94*Math.sin(a);
     const ground=w.top(Math.floor(px),Math.floor(pz))+1;
     bunny.visible=Math.abs(y-ground)<=1&&ground>0;
     bunny.rotation.y=-a;
     bunny.position.set(px,ground+.24*Math.max(0,Math.sin(a*6)),pz);
   });
   jewels.forEach((stone,i)=>{stone.rotation.y=Math.atan2(cam.x-stone.position.x,cam.z-stone.position.z)+Math.sin(t*1.6)*.64;stone.position.y=gems[i][1]+Math.sin(t*2.5+i)*.16});
   birds.forEach(({group,wings},i)=>{
     const a=t*.118+i*3.38,r=24+i*1.12;
     group.position.set(cam.x+Math.cos(a)*r,49+i%4*2+Math.sin(a*3)*1.7,cam.z+Math.sin(a)*r);group.rotation.y=-a;
     wings[0].rotation.z=Math.sin(t*4+i)*.5;wings[1].rotation.z=-wings[0].rotation.z
   });
   for(let i=0;i<warm.length;i++){
     const l=warm[i],q=l.position;
     const lit=i===0?(w.get(-1,35,0)===8||w.get(2,35,0)===8):w.get(Math.floor(q.x),34,Math.floor(q.z))===8;
     l.intensity=lit?(1-day)*(7+.25*Math.cos(t*3+i)):0
   }
   for(let {obj,to,yaw,label} of avatars.values()){
     if(obj.position.distanceToSquared(to)>2500)obj.position.copy(to);
     else obj.position.lerp(to,1-Math.exp(-12*dt));obj.rotation.y=yaw;
     const dist=Math.hypot(cam.x-obj.position.x,cam.y-obj.position.y-1.4,cam.z-obj.position.z);
     obj.visible=dist>1.18&&dist<105;label.visible=dist>1.8;
     const s=T.MathUtils.clamp(dist*.19,.38,3.2);
     label.scale.set(s,s*.16,1)
   }
 }
 return {animate,sun,people,jewels,avatars}
}
