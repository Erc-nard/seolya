import * as T from 'three'
let seed=578
export const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function painted(w,h,draw,grain=0){
 const a=document.createElement('canvas');a.width=w;a.height=h
 const c=a.getContext('2d');draw(c,w,h)
 if(grain){let d=c.getImageData(0,0,w,h)
 for(let i=0;i<d.data.length;i+=4){let g=(rnd()-.5)*grain;for(let j=0;j<3;j++)d.data[i+j]+=g}c.putImageData(d,0,0)}
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
export function timber(floor){return painted(512,512,c=>{
 c.fillStyle='#291a15';c.fillRect(0,0,512,512)
 const n=floor?8:1
 for(let j=0;j<n;j++){let y=j*512/n,h=512/n,off=Math.floor(rnd()*450)
 for(let k=-1;k<=0;k++){let x=floor?off+k*512:0
 c.fillStyle='hsl('+(20+rnd()*9)+',31%,'+(32+rnd()*9)+'%)';c.fillRect(x,y,512-(floor?2:0),h-(floor?2:0))
 for(let i=0;i<h*4;i++){let v=y+rnd()*h;c.beginPath();c.strokeStyle=rnd()<.5?'#16090020':'#ffdeba10';c.moveTo(x,v);c.bezierCurveTo(x+175,v+10*rnd()-5,x+338,v+rnd()*14-7,x+512,v);c.lineWidth=rnd()*2;c.stroke()}
 if(floor){c.fillStyle='#e4b78977';c.fillRect(x,y,510,1);c.fillStyle='#24160d';for(let e of [6,501])for(let r of [9,52])c.fillRect(x+e,y+r,3,3)}
 if(!floor)break
 }}
},19)}
export function paper(){return painted(256,256,c=>{
 c.fillStyle='#a4a399';c.fillRect(0,0,256,256)
 for(let x=0;x<=256;x+=32){c.fillStyle='#594d3a32';c.fillRect(x,0,3,256)}
 for(let x=0;x<=256;x+=64)for(let y=0;y<=256;y+=64){c.save();c.translate(x,y+(x/64%2)*32)
 c.fillStyle='#47392e56';c.strokeStyle='#e7d19999';c.beginPath();c.moveTo(0,-26);c.quadraticCurveTo(7,-6,23,0);c.quadraticCurveTo(7,6,0,26);c.quadraticCurveTo(-7,6,-23,0);c.quadraticCurveTo(-7,-6,0,-26);c.closePath();c.fill();c.stroke()
 c.fillStyle='#d8c99d88';for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.beginPath();c.ellipse(0,-6,2.5,6,0,0,7);c.fill()}c.restore()}
},20)}
export function carpet(){return painted(512,1024,c=>{
 c.fillStyle='#681f25';c.fillRect(0,0,512,1024)
 for(let i of [6,12,32,40,60,65]){c.lineWidth=i===32?24:3;c.strokeStyle=i===32?'#24232a':'#c18b55';c.strokeRect(i,i,512-2*i,1024-2*i)}
 function rosette(x,y,r){c.save();c.translate(x,y)
 for(let k=0;k<8;k++){c.rotate(Math.PI/4);c.fillStyle=k%2?'#936039':'#b49665';c.beginPath();c.moveTo(0,-r);c.lineTo(r*.15,-r*.55);c.lineTo(0,-r*.15);c.lineTo(-r*.15,-r*.55);c.closePath();c.fill()}c.restore()}
 for(let y=32;y<=992;y+=32)for(let x=32;x<=480;x+=32)if(x===32||x===480||y===32||y===992)rosette(x,y,13)
 for(let y=96;y<1000;y+=64)for(let x=96;x<480;x+=64)rosette(x,y,12)
 for(let y of [256,768]){c.save();c.translate(256,y);c.rotate(.7854);c.fillStyle='#352029';c.strokeStyle='#ae8050';c.lineWidth=6;c.fillRect(-126,-126,252,252);c.strokeRect(-126,-126,252,252);rosette(0,0,121);rosette(0,0,52);c.restore()}
},42)}
export function landscape(glass=false){return painted(512,512,c=>{
 let g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,glass?'#061328':'#3f4c50');g.addColorStop(.56,glass?'#6694b2':'#dfaa74');g.addColorStop(1,'#141c2d');c.fillStyle=g;c.fillRect(0,0,512,512)
 c.fillStyle=glass?'#bbecff':'#f6d696';c.beginPath();c.arc(310,143,38,0,7);c.fill()
 for(let i=0;i<4;i++){
 c.fillStyle=['#485e6e','#2b3e51','#142634','#0c141c'][i];c.beginPath();c.moveTo(0,512)
 for(let x=0;x<=514;x+=2){let y=210+i*71+Math.sin(x*.018+i*5)*34+Math.sin(x*.06+i)*6+rnd()*11;c.lineTo(x,y)}
 c.lineTo(512,512);c.fill()
 for(let j=0;j<26;j++){let x=rnd()*512,h=rnd()*150*(i+1)*.38,y=230+i*76
 for(let k=1;k<6;k++){c.beginPath();c.moveTo(x,y-h+k*h*.14);c.lineTo(x-k*h*.04,y+k*h*.14-h*.52);c.lineTo(x+k*h*.04,y+k*h*.14-h*.52);c.fill()}}
 }
 if(glass)for(let i=0;i<4000;i++){c.fillStyle='rgba(225,248,255,'+rnd()*.52+')';c.fillRect(rnd()*512,rnd()*512,rnd()*3,rnd()*5)}
},24)}
export function radial(){return painted(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.14,'#ffffff95');g.addColorStop(.44,'#ffffff35');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})}
export function sign(name){return painted(512,128,c=>{c.fillStyle='#2d211a';c.fillRect(0,0,512,128);c.strokeStyle=c.fillStyle='#f4cd85';c.lineWidth=4;c.strokeRect(8,8,496,112);c.font='bold 68px Malgun Gothic,sans-serif';c.textAlign='center';c.fillText('◆  '+name+'  ◆',256,88)},9)}
