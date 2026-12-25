import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rnd,painted,paper,carpet,landscape,timber,sign,radial} from './surfaces.js'
const PI=Math.PI,H=PI/2
export const rooms=[['온실','식당','서재'],['침실','음악실','응접실']]
export function mansion(){
 // Cap the beam close to the lens so that snow and brass retain their detail.
 T.ShaderChunk.lights_pars_begin=T.ShaderChunk.lights_pars_begin.replace('pow( lightDistance, decayExponent ), 0.01','pow( lightDistance, decayExponent ), cutoffDistance > 10.0 ? 10.5 : 0.7')
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(71,1,.045,40),stat=new T.Group()
 scene.background=new T.Color(0x020812);scene.fog=new T.FogExp2(0x061122,.057);scene.add(stat,cam)
 const blocks=[],doors=[],hides=[],keys=[],foes=[],lights=[]
 const rect=(x,z,w,d,wall=false)=>blocks.push({x,z,a:w/2,b:d/2,wall})
 function group(p,x=0,y=0,z=0,rot=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);g.rotation.y=rot;return g}
 const rough=new T.MeshLambertMaterial({vertexColors:true}),lit=new T.MeshBasicMaterial({vertexColors:true})
 const tex=(map,glow=0)=>new T.MeshLambertMaterial({map,vertexColors:true,emissiveMap:glow?map:null,emissive:glow})
 const wood=tex(timber(false)),floor=tex(timber(true)),wall=tex(paper()),rug=tex(carpet()),glass=tex(landscape(true),0x98b7ca),painting=tex(landscape()),halo=radial()
 const oak=0x825238,edge=0x42291f,brass=0xcf9f5f,gold=0xffd48d,red=0x8b1921,ink=0x18171c,white=0xffffff
 const snowTex=tex(painted(256,256,c=>{c.fillStyle='#d9e4e9';c.fillRect(0,0,256,256);for(let i=0;i<2000;i++){c.fillStyle='#3c38352b';c.fillRect(rnd()*256,rnd()*256,rnd()**3*6,rnd()*4)}},50),0x202f3e)
 function mesh(p,geo,x,y,z,col,mat=rough){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);p.add(o)
 let color=new T.Color(col),arr=new Float32Array(geo.attributes.position.count*3);for(let i=0;i<arr.length;i+=3)color.toArray(arr,i)
 geo.setAttribute('color',new T.BufferAttribute(arr,3));return o}
 const box=(p,x,y,z,w,h,d,col,m)=>mesh(p,new T.BoxGeometry(w,h,d),x,y,z,col,m)
 const ball=(p,x,y,z,r,col,m,n=12)=>mesh(p,new T.SphereGeometry(r,n,Math.max(5,n*.7|0)),x,y,z,col,m)
 const cyl=(p,x,y,z,a,b,h,col,m,n=12)=>mesh(p,new T.CylinderGeometry(a,b,h,n),x,y,z,col,m)
 function bar(p,a,b,r,col,r2=r){let u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5),m=cyl(p,...mid.toArray(),r2,r,u.distanceTo(v),col,rough,7);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m}
 function glow(p,x,y,z,s,color,a=.7){let b=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity:a,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));b.position.set(x,y,z);b.scale.set(s,s,1);p.add(b);return b}
 function repeat(o,u,v){const a=o.geometry.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v);return o}
 function merge(root){
 root.updateWorldMatrix(true,true);let inv=root.matrixWorld.clone().invert(),sets=new Map(),list=[]
 root.traverse(o=>{if(!o.isMesh)return
 o.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 if(!sets.has(o.material))sets.set(o.material,[])
 sets.get(o.material).push(o.geometry);list.push(o)})
 for(let o of list)o.removeFromParent()
 for(let [m,geos] of sets){let o=new T.Mesh(mergeGeometries(geos),m);o.castShadow=m!==lit&&m!==floor&&m!==rug;o.receiveShadow=m!==lit;root.add(o)}
 }
 function shadow(x,z,w,d){let a=new T.Mesh(new T.PlaneGeometry(w,d),shade);a.rotation.x=-H;a.position.set(x,.026,z);stat.add(a)}
 const shade=new T.MeshBasicMaterial({map:halo,transparent:true,color:0x000000,opacity:.93,depthWrite:false})
 repeat(box(stat,0,-.1,0,28,.2,30,0xe3c9b3,floor),10,11)
 box(stat,0,4.42,0,28,.2,30,0x6b6a62)
 function carpetAt(x,z,w,d,n=1,col=white){repeat(box(stat,x,.009,z,w,.018,d,col,rug),1,n)}
 carpetAt(0,0,2.85,29.7,5)
 function wallAt(x,z,len,rot,col=0x889999){
 let g=group(stat,x,0,z,rot);rect(x,z,rot?.18:len,rot?len:.18,true)
 repeat(box(g,0,2.16,0,len,4.32,.18,col,wall),len/2,2.16)
 box(g,0,.56,0,len,1.12,.21,0xab8674,wood)
 for(let [y,h,d,c] of [[.1,.2,.32,edge],[1.1,.1,.31,oak],[1.17,.035,.34,brass],[4.1,.21,.34,edge],[4.23,.18,.48,oak],[3.98,.035,.3,brass]])box(g,0,y,0,len,h,d,c)
 let n=Math.round(len/1.05)
 for(let j=0;j<n;j++)box(g,(j+.5)*len/n-len/2,.59,0,.075,.93,.265,edge)
 }
 const labelM=new Map()
 function label(g,name,y,z,w){if(!labelM.has(name))labelM.set(name,tex(sign(name),0x716245));box(g,0,y,z,w,w/4,.034,white,labelM.get(name))}
 function passage(x,z,rot,name){
 let g=group(stat,x,0,z,rot)
 box(g,0,3.52,0,1.85,1.6,.18,0x9b9485,wall)
 for(let i of [-1,1]){box(g,i*.923,1.42,0,.18,2.84,.35,edge);box(g,i*.93,1.42,0,.044,2.84,.385,brass)}
 box(g,0,2.8,0,2.18,.21,.4,oak);box(g,0,2.93,0,2.28,.065,.44,brass)
 let pivot=group(scene,x,0,z,rot),leaf=group(pivot,-.842,0,0)
 box(leaf,.84,1.365,0,1.68,2.73,.11,0xb08e79,wood)
 for(let i of [-1,1]){
 for(let y of [.64,1.95])for(let u of [.45,1.23]){
 box(leaf,u,y,i*.06,.67,1.08,.049,edge);box(leaf,u,y,i*.085,.57,.98,.023,oak)}
 box(leaf,1.49,1.2,i*.105,.125,.29,.056,brass);ball(leaf,1.49,1.22,i*.19,.078,gold)
 }
 if(name)label(group(leaf,.84),name,1.86,.128,1.13)
 merge(leaf)
 const handle=group(leaf,1.49,1.22,0)
 for(const side of [-1,1])box(handle,-.095,0,side*.217,.23,.045,.053,gold)
 merge(handle)
 const swung={x:x-.842*Math.cos(rot)-.84*Math.sin(rot),z:z+.842*Math.sin(rot)-.84*Math.cos(rot),a:rot?.84:.077,b:rot?.077:.84}
 doors.push({x,z,rot,leaf,handle,swung,open:false,amt:0,a:rot?.11:.85,b:rot?.85:.11})
 }
 for(let side of [-1,1]){
 wallAt(14*side,0,30,H,0x9b9690);wallAt(0,15*side,28,0)
 for(let z of [-10,0,10]){
 for(let i of [-1,1])wallAt(side*4,z+i*2.95,4.1,H)
 passage(side*4,z,-side*H,rooms[side>0?1:0][z/10+1])
 }
 for(let z of [-5,5]){for(let i of [-1,1])wallAt(side*9+i*2.95,z,4.1,0,0x9d8681);passage(side*9,z,0)}
 }
 function windowAt(x,z,rot,w=2.5){
 let g=group(stat,x,0,z,rot)
 box(g,0,2.5,0,w,2.5,.05,white,glass)
 for(let i of [-1,0,1])box(g,w*i*.5,2.5,.05,i?.14:.055,2.67,.115,edge)
 for(let i of [-1,0,1])box(g,0,2.5+i*1.25,.07,w+.19,i?.14:.054,.135,edge)
 box(g,0,1.24,.11,w+.4,.1,.32,0xa5896d)
 for(let i of [-1,1])for(let j=0;j<4;j++)cyl(g,i*(w/2+j*.11-.09),2.42,.12+j%2*.09,.12,.094,3.25,0x521721)
 glow(g,0,2.4,.22,w*1.8,0x428eda,.19)
 }
 for(let s of [-1,1]){
 for(let z of [-10,0,10])windowAt(s*13.84,z,-s*H,3.3)
 for(let z of [-14.83,14.83])windowAt(s*8.5,z,-Math.sign(z)*PI/2-H,3.3)
 windowAt(s*2.58,-14.83,0,1.52);windowAt(s*2.58,14.83,PI,1.32)
 }
 windowAt(0,-14.83,0,2.1)
 const exit=group(stat,0,0,14.79,PI)
 for(let s of [-1,1]){box(exit,s*.68,1.58,0,1.33,3.16,.18,0xbe8570,wood)
 for(let y of [.85,2.36]){box(exit,s*.68,y,.1,1.05,1.26,.11,edge);box(exit,s*.68,y,.16,.91,1.12,.04,oak)}
 box(exit,s*1.46,1.65,0,.22,3.3,.3,edge);bar(exit,[s*.18,1.1,.28],[s*.18,1.55,.28],.046,brass)}
 box(exit,0,3.25,0,3.25,.2,.36,oak);label(exit,'현관',2.24,.21,1.25)
 const locks=[]
 for(let i=-1;i<=1;i++){let l=group(scene,i*.39,1.66,14.45);box(l,0,0,0,.23,.19,.1,brass);mesh(l,new T.TorusGeometry(.072,.021,6,12),0,.1,0,gold);ball(l,0,0,-.05,.034,ink);merge(l);locks.push(l)}
 function closet(x,z,rot){
 let g=group(stat,x,0,z,rot);rect(x,z,rot===0||rot===PI?2.12:1,rot===0||rot===PI?1:2.12,true);shadow(x,z,3.7,2.7)
 box(g,0,1.35,0,2,2.63,.91,0x836b5a,wood)
 for(let s of [-1,1]){
 box(g,s*.49,1.34,.48,.91,2.37,.105,oak);box(g,s*.49,1.35,.55,.77,2.16,.05,edge);box(g,s*.49,1.35,.59,.68,2.08,.05,0xcdaf87,wood)
 for(let i=0;i<7;i++)box(g,s*.49,1.71+i*.088,.622,.55,.038,.025,ink)
 bar(g,[s*.135,1.07,.68],[s*.135,1.38,.68],.031,gold)}
 box(g,0,2.68,0,2.25,.18,1.15,oak);box(g,0,2.8,0,2.13,.065,1.03,brass);label(g,'옷장',1.48,.661,.77)
 hides.push({x,z,rot,fx:x+Math.sin(rot)*1.12,fz:z+Math.cos(rot)*1.12})
 }
 for(let s of [-1,1]){for(let z of [-10,0,10])closet(s*4.83,z+3.23,s*H)}
 closet(3.18,4.72,-H);closet(-3.18,-4.74,H)
 function table(x,z,w,d,h=.9){
 let g=group(stat,x,0,z);rect(x,z,w,d);shadow(x,z,w*1.9,d*2)
 box(g,0,h-.08,0,w,.16,d,0xd8b68e,wood);box(g,0,h-.18,0,w-.15,.07,d-.15,brass)
 for(let a of [-1,1])for(let b of [-1,1])cyl(g,a*(w/2-.16),h/2-.08,b*(d/2-.16),.105,.064,h-.16,edge)
 return g
 }
 function key(x,z,name){
 const g=group(scene,x,1.37,z),km=new T.MeshLambertMaterial({vertexColors:true,emissive:0xff990f,emissiveIntensity:1.3})
 mesh(g,new T.TorusGeometry(.122,.03,8,24),-.19,0,0,gold,km)
 box(g,.124,0,0,.41,.05,.055,gold,km);for(let v of [.21,.298])box(g,v,-.05,0,.042,.12,.05,gold,km)
 g.rotation.z=.45;glow(g,0,0,0,1.8,0xffaa29,.6);keys.push({x,z,name,g,taken:false})
 }
 const books=[0x75312a,0x313d32,0x59402f,0x886442,0x272d3d]
 function shelf(x,z,rot){let g=group(stat,x,0,z,rot);rect(x,z,2.78,.64,true);box(g,0,1.65,0,2.76,3.3,.47,edge)
 for(let i=0;i<6;i++){box(g,0,.15+.6*i,.14,2.88,.094,.48,oak)
 for(let j=0;j<14;j++){let h=.34+rnd()*.19
 box(g,-1.22+j*.185,.2+.6*i+h/2,.245,.17,h,.21,books[rnd()*5|0])
 box(g,-1.22+j*.185,.27+.6*i,.356,.17,.022,.012,brass)}}
 }
 function art(x,z,rot,w=2){let g=group(stat,x,2.48,z,rot);box(g,0,0,0,w+.18,1.62,.1,edge);box(g,0,0,.05,w+.1,1.55,.08,brass);box(g,0,0,.107,w,1.42,.05,white,painting)}
 function sofa(x,z,rot,col=0x5e2528){let g=group(stat,x,0,z,rot);rect(x,z,rot?1.16:3.14,rot?3.14:1.16);shadow(x,z,4,3)
 box(g,0,.31,0,3.1,.5,1.12,col);box(g,0,.82,-.45,3.1,.88,.31,col)
 for(let s of [-1,1]){box(g,s*1.4,.62,0,.34,.61,1.16,col);box(g,s*.6,.59,.1,1.16,.2,.8,col);box(g,s*.6,.94,-.28,1.16,.64,.2,col).rotation.x=-.11}
 for(let i=-3;i<=3;i++)ball(g,i*.36,1,-.16,.031,brass)}
 function plant(x,z,size=1){
 let g=group(stat,x,0,z);g.scale.setScalar(size);rect(x,z,.75*size,.75*size);cyl(g,0,.35,0,.44,.29,.69,0x874e39);cyl(g,0,.66,0,.47,.47,.12,oak)
 for(let i=0;i<17;i++){let a=i*2.4,r=.36+rnd()*.43,h=.6+rnd()*.95
 let v=bar(g,[0,.6,0],[Math.sin(a)*r,h+.6,Math.cos(a)*r],.14,books[1]+(i%4)*0x061007,.005);v.scale.z=.32}}
 function lamp(x,z,rot){
 let g=group(stat,x,2.44,z,rot);box(g,0,0,0,.21,.46,.12,brass);bar(g,[0,-.2,0],[0,-.2,.29],.043,brass);cyl(g,0,.06,.27,.147,.235,.37,0xffcd85,lit);cyl(g,0,-.13,.27,.24,.24,.034,brass)
 lights.push(glow(g,0,.02,.38,2.14,0xff9e45,.59))}
 for(let s of [-1,1]){
 for(let z of [-10,0,10]){lamp(s*3.79,z-1.35,-s*H);lamp(s*3.79,z+1.35,-s*H)}
 for(let z of [-5,5]){if(z*s<0)art(s*3.82,z,-s*H,2.85)
 for(let j of [-1,1]){let x=s*3.67,v=z+j*1.69;rect(x,v,.52,.52);cyl(stat,x,2.17,v,.22,.25,4.32,oak);for(let y of [.2,3.92,4.12])cyl(stat,x,y,v,.34,.34,.13,brass)}}
 for(let z of [-10,0,10]){art(s*4.19,z-2.78,s*H,2.25);lamp(s*4.22,z+1.43,s*H)}
 for(let z of [-13,13])plant(s*3.15,z,1.14)
 }
 for(let z of [-9,1,10]){
 bar(stat,[0,4.3,z],[0,3.2,z],.027,brass)
 cyl(stat,0,3.36,z,.12,.23,.43,brass)
 for(let j=0;j<8;j++){let x=Math.sin(j*PI/4)*.86,v=z+Math.cos(j*PI/4)*.86
 bar(stat,[0,3.14,z],[x,3.26,v],.034,brass);cyl(stat,x,3.39,v,.055,.06,.27,0xf5d5a4);ball(stat,x,3.56,v,.067,0xffdea0,lit).scale.y=1.6;glow(stat,x,3.55,v,.69,0xff9638,.48)}
 }
 // A small side table in each room provides a second searchable surface.
 for(const side of [-1,1])for(const center of [-10,0,10])table(side*6.8,center-2.6,1.12,.82,.82)
 // Library, dining room and winter garden
 for(let x of [-12.3,-5.95])shelf(x,5.53,0)
 shelf(-12.1,14.47,PI);carpetAt(-9.6,10,5.5,6)
 table(-10.8,10.1,1.48,3.4);key(-10.45,10.1,'서재')
 for(let i=0;i<4;i++)box(stat,-10.7,.96+.093*i,8.95,.5,.09,.35,books[i]).rotation.y=rnd()*.5
 carpetAt(-9,0,6.1,8);table(-9,0,2.24,4.7)
 for(let s of [-1,1])for(let i=-1;i<=1;i++){
 let x=-9+s*1.51,z=i*1.44;box(stat,x,.35,z,.72,.6,.69,edge);box(stat,x+s*.31,.78,z,.13,1.12,.71,oak);rect(x,z,.72,.7)
 cyl(stat,-9+s*.72,.94,z,.235,.19,.05,0xcac2ae);cyl(stat,-9+s*.42,1.05,z+.28,.066,.058,.28,brass)}
 table(-10.8,-11.6,1.8,1.34);key(-10.8,-11.55,'온실')
 for(const x of [-12.6,-6.17]){
  const rows=x===-12.6?[-13.75,-11.2,-7]:[-13.75,-11.2]
  for(const z of rows)plant(x,z,1.05+rnd()*.31)
 }
 for(let s of [-1,1])for(let z of [-3.72,3.72])plant(s*12.6,z)
 // Bedroom, music room and drawing room
 carpetAt(9,-10,5.3,7,1,0x7fabc3);table(11.66,-8.1,1.47,1.48);key(11.66,-8.1,'침실')
 rect(10,-12.34,3.56,4.26);box(stat,10,.39,-12.34,3.56,.75,4.23,edge);box(stat,10,.82,-12.34,3.48,.32,4.24,0xd2c7ad);box(stat,10,1,-11.73,3.52,.19,3.11,0x633040)
 for(let s of [-1,1]){box(stat,10+s*.79,1.13,-13.72,1.3,.32,.8,0xf6ebd4);for(let t of [-1,1]){let x=10+s*1.73,z=-12.34+t*2.08;cyl(stat,x,1.36,z,.075,.095,2.72,oak);ball(stat,x,2.75,z,.125,brass)}}
 carpetAt(9.8,.1,5,6);table(10.6,-.76,3.55,1.49,1)
 box(stat,10.6,1.04,-1.06,3.58,1.65,1.04,ink);box(stat,10.6,1.88,-1.08,3.73,.08,1.13,edge)
 for(let j=0;j<30;j++){box(stat,9+j*.11,1.01,-.3,.103,.047,.45,0xf1e2c8);if(j%7!==2&&j%7!==6)box(stat,9.055+j*.11,1.06,-.41,.043,.063,.27,ink)}
 sofa(12.9,2.82,-H,0x233942)
 carpetAt(9.65,10,6.26,7.6);sofa(9.5,7,0);sofa(12.3,10,-H);table(9.45,10,2.25,1.18,.63)
 for(let s of [-1,1])plant(s*12.72,6.17)
 const tree=group(stat,0,0,-12.53);rect(0,-12.53,2.6,2.6);cyl(tree,0,.46,0,.22,.27,.85,edge)
 for(let i=0;i<5;i++){let r=1.47-i*.223,y=.45+i*.55;cyl(tree,0,y+.65,0,.02,r,1.47,0x143a2c+i*0x030700,rough,17)
 for(let j=0;j<18;j++){let a=j*2.4,h=rnd()*.46,x=Math.sin(a)*(r*(1-h/1.47)+.04),z=Math.cos(a)*(r*(1-h/1.47)+.04);ball(tree,x,y+h,z,j%2?.076:.045,j%2?red:gold,j%2?rough:lit,8);if(j%2===0)glow(tree,x,y+h,z,.38,0xffb448,.59)}}
 for(let i=0;i<7;i++){let x=rnd()*3.4-1.7,z=-11.4+rnd()*.8;box(stat,x,.23,z,.5,.46,.49,books[i%5]);box(stat,x,.23,z,.092,.47,.5,brass);rect(x,z,.5,.5)}
 merge(stat)
 function snowman(x,z,rot){
 let g=group(scene,x,0,z,rot),head=group(g,0,1.815,0)
 for(let [y,r] of [[.51,.646],[1.18,.49]]){let m=ball(g,0,y,0,r,0xdeeaf1,snowTex,24);m.scale.z=.95}
 ball(head,0,0,0,.405,white,snowTex,24)
 for(let s of [-1,1]){
 ball(head,s*.155,.062,.346,.091,0x07070a).scale.set(1,.95,.87);ball(head,s*.153,.064,.424,.016,0xff2c1a,lit);glow(head,s*.153,.065,.44,.251,0xff1006,.93)
 bar(g,[s*.36,1.25,0],[s*.82,1.47,.04],.06,edge,.043);bar(g,[s*.82,1.47,.04],[s*1.04,1.53,.33],.045,edge,.029)
 for(let j=-1;j<=1;j++){bar(g,[s*1.04,1.53,.33],[s*(1.16+j*.091),1.57+j*.106,.46],.029,edge,.019);bar(g,[s*(1.16+j*.091),1.57+j*.106,.46],[s*(1.13+j*.104),1.47+j*.12,.57],.021,edge,.003)}
 }
 for(let i=-4;i<=4;i++){let u=i*.069,v=-.188+.0073*i*i;ball(head,u,v,Math.sqrt(.163-u*u-v*v),.032+rnd()*.009,0x100c0d,rough,7)}
 bar(head,[0,-.024,.375],[-.04,-.082,.73],.072,0xe36921,.004)
 cyl(head,0,.31,0,.54,.533,.061,ink,rough,24);cyl(head,0,.523,0,.355,.32,.423,ink,rough,24);cyl(head,0,.4,0,.339,.33,.1,red,rough,24)
 cyl(head,0,.743,0,.35,.36,.036,0xbfcbd4,snowTex)
 for(let i=0;i<3;i++)ball(g,0,1.276-i*.181,.46,.057,ink)
 for(let i=0;i<2;i++)mesh(g,new T.TorusGeometry(.375,.087,8,28),0,1.45+i*.083,0,red).rotation.x=H+.055
 box(g,-.24,1.14,.434,.18,.64,.093,red).rotation.z=-.17;box(g,-.37,1.23,.342,.13,.52,.105,red).rotation.z=-.43
 head.rotation.z=.19;merge(g)
 foes.push({g,x,z,rot})
 }
 snowman(0,0,0);snowman(0,0,0)
 const amb=new T.HemisphereLight(0x93bceb,0x645679,.214),moon=new T.DirectionalLight(0x8ecaff,.153)
 moon.position.set(-5,8,-2);scene.add(amb,moon)
 const lampLight=new T.SpotLight(0xffe6bd,58,19,.52,.57,1.55)
 lampLight.position.set(.11,-.12,.01);lampLight.target.position.set(0,0,-7)
 lampLight.castShadow=true;lampLight.shadow.mapSize.set(1024,1024);lampLight.shadow.camera.near=.15;lampLight.shadow.camera.far=19;lampLight.shadow.bias=-.00028;lampLight.shadow.normalBias=.018
 cam.add(lampLight,lampLight.target)
 const bounce=new T.PointLight(0xe2eaff,1.65,4.5,1.5);cam.add(bounce)
 // First-person flashlight with a ribbed case and metal rim.
 const held=new T.Scene(),view=new T.PerspectiveCamera(65,1,.01,2),torch=group(held,.225,-.213,-.347)
 torch.rotation.set(-1.39,-.21,.06,'YXZ')
 cyl(torch,0,-.13,0,.049,.051,.39,0x202631,rough,24)
 for(let i=0;i<12;i++)cyl(torch,0,-.168+i*.015,0,.053,.053,.007,0x10141e,rough,24)
 cyl(torch,0,.046,0,.085,.05,.094,0x323947,rough,32)
 cyl(torch,0,.123,0,.084,.084,.076,0x242936,rough,32)
 for(let i=0;i<4;i++)cyl(torch,0,.1+i*.018,0,.086,.086,.006,i===3?brass:ink,rough,32)
 box(torch,0,-.02,.051,.039,.057,.012,ink);const led=box(torch,0,-.015,.059,.017,.021,.005,0xd9ffd5,lit)
 const sun=new T.DirectionalLight(0xbaccde,2.05);sun.position.set(-1,2,-.5);held.add(sun,new T.AmbientLight(0xa8c6e2,.34))
 const dust=new T.BufferGeometry(),verts=[]
 for(let i=0;i<1400;i++)verts.push(28*rnd()-14,rnd()*4,30*rnd()-15)
 dust.setAttribute('position',new T.Float32BufferAttribute(verts,3));const motes=new T.Points(dust,new T.PointsMaterial({color:0xcceaff,size:.031,opacity:.454,map:halo,transparent:true,depthWrite:false}));scene.add(motes)
 function render(r,p,t){
 const a=innerWidth/innerHeight;cam.aspect=view.aspect=a;cam.updateProjectionMatrix();view.updateProjectionMatrix()
 lampLight.visible=bounce.visible=led.visible=p.flash&&!p.hide
 lampLight.intensity=p.caught!=null?7:58
 bounce.intensity=p.caught!=null?.18:1.65
 torch.position.set(Math.min(.246,a*.207)+.009*Math.sin(p.step*.5),-.228+.007*Math.cos(p.step),-.38)
 lights.forEach((s,i)=>s.material.opacity=.47+.085*Math.sin(t*7+i*4)+.035*Math.sin(i+t*18))
 motes.position.y=Math.sin(t*.32)*.23;motes.position.x=Math.cos(t*.4)*.28
 for(let k of keys){k.g.rotation.y=t*1.82;k.g.position.y=k.height+.035*Math.sin(t*3);k.g.visible=!k.taken}
 locks.forEach((l,i)=>l.visible=i>=p.count)
 r.autoClear=false;r.clear();r.render(scene,cam);r.clearDepth();if(!p.hide&&p.caught==null)r.render(held,view)
 }
 return {scene,cam,doors,blocks,hides,keys,foes,render}
}

