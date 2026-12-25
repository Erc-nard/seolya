import * as T from 'three'
import {mansion,rooms} from './world.js'
import {$,touch,settings,guide,icon,flakes,panel,cfg,play,doorSfx} from './ui.js'
let state='home',renderer,w,p
let prev=0,elapsed=0,tipTimer=0,active=null,evaded=0,focus=null,keys={},stick={x:0,z:0},drag=null,gameTime=0
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),limit=(v,l,h)=>Math.min(h,Math.max(l,v)),canvas=$('world')
function home(){
 state='home';$('home').hidden=false;$('veil').hidden=$('hud').hidden=true;$('chase').pause();release()
}
function release(){if(document.pointerLockElement)document.exitPointerLock();keys={};stick.x=stick.z=0;$('nub').style.transform='';drag=null}
function lock(){if(!touch&&!document.pointerLockElement){try{canvas.requestPointerLock()?.catch(()=>{})}catch{}}}
function resize(){
 if(!renderer)return
 renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((touch?940000:1950000)/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',resize)
function reset(){
 p={x:0,z:12.42,yaw:0,pitch:-.068,flash:true,stamina:1,step:0,count:0,hide:null,wait:0,safe:0}
 gameTime=evaded=elapsed=tipTimer=0;active=focus=null;$('hud').classList.remove('caught')
 stale=true;$('slats').hidden=true;$('chase').pause();$('prompt').innerHTML=''
 for(let d of w.doors){d.open=false;d.amt=d.leaf.rotation.y=0}
 for(let k of w.keys)k.taken=false
 for(let e of w.foes){e.g.position.set(e.x,0,e.z);e.g.rotation.set(0,e.rot,0);e.g.visible=!e.guard;e.g.scale.setScalar(1);e.gone=!!e.guard;e.fade=0}
 objective();tip('서재 · 온실 · 침실에서 열쇠를 찾으세요',5)
}
function start(){
 play('wind')
 try{
 if(!renderer){renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.shadowMap.enabled=!touch;renderer.shadowMap.type=T.PCFShadowMap;resize()}
 if(!w)w=mansion()
 reset();resume()
 }catch(err){console.error(err);panel('실행 오류','<p>3D 화면을 열 수 없습니다. Chrome 또는 Edge에서 하드웨어 가속을 켜고 다시 시도하세요.</p>',[['돌아가기',home]])}
}
function resume(){state='play';$('home').hidden=$('veil').hidden=true;$('hud').hidden=false;prev=performance.now();lock();if(active)play('chase');play('wind')}
function pause(){
 state='pause';release();$('chase').pause()
 panel('일시정지','<p>'+locationName()+'　·　열쇠 '+p.count+' / 3　·　'+clock()+'</p>',[['계속하기',resume],['조작 방법',()=>{state='help';guide(pause)}],['설정',()=>{state='help';settings(pause)}],['타이틀로',home]])
}
function clock(){return [Math.floor(gameTime/60),Math.floor(gameTime)%60].map(v=>('0'+v).slice(-2)).join(':')}
function end(won){
 state='end';release();$('chase').pause();$('hud').hidden=true
 panel(won?'저택 탈출 성공':'눈사람에게 잡혔다','<p>'+(won?'눈보라 속으로 뛰쳐나왔다.<br>뒤에서 현관문이 조용히 닫혔다.':'문을 지나자마자 <strong>닫기</strong>를 누르거나<br>옷장에 숨어 추격을 피하세요.')+'</p><p>시간 '+clock()+'　·　열쇠 '+p.count+' / 3　·　추격 회피 '+evaded+'회</p>',[[won?'다시 플레이':'다시 도전',start],['타이틀로',home]])
}
$('start').onclick=start
$('config').onclick=()=>{state='help';settings(home)}
$('guide').onclick=()=>{state='help';guide(home)}
function locationName(){return Math.abs(p.x)<4?(p.z>11.9?'현관 홀':'중앙 복도'):rooms[p.x>0?1:0][p.z<-5?0:p.z>5?2:1]}
function tip(t,d=2.5){$('tip').textContent=t;tipTimer=d}
function objective(){
 $('task').textContent=p.count<3?'현관 열쇠 찾기':'현관으로 탈출하기'
 $('keycount').innerHTML=[0,1,2].map(i=>'<span style="opacity:'+(i<p.count?1:.38)+'">'+icon('key')+'</span>').join('')+'  '+p.count+' / 3'
}
function loop(now){
 let dt=Math.min(.085,(now-prev)*.001);prev=now
 if(state==='home'||!$('home').hidden)flakes(now)
 if(state==='play'){elapsed+=dt;gameTime+=dt;tick(dt);w.render(renderer,p,elapsed)}
 else if(state==='caught'){elapsed+=dt;caught(dt);w.render(renderer,p,elapsed)}
 if(renderer)canvas.style.filter=cfg.brightness===100?'none':'brightness('+cfg.brightness+'%)'
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
// Collision and visibility in the floor plane
function inside(x,z,r,b){
 let dx=Math.max(Math.abs(x-b.x)-b.a,0),dz=Math.max(Math.abs(z-b.z)-b.b,0)
 return dx*dx+dz*dz<r*r
}
function free(x,z,r){
 if(Math.abs(x)>13.91-r||Math.abs(z)>14.91-r)return false
 for(let b of w.blocks)if(inside(x,z,r,b))return false
 for(let b of w.doors)if(inside(x,z,r,b.open?b.swung:b))return false
 return true
}
function intersects(q,v,b,r){
 let dx=v.x-q.x||1e-9,dz=v.z-q.z||1e-9
 let a=(b.x-b.a-r-q.x)/dx,c=(b.x+b.a+r-q.x)/dx,d=(b.z-b.b-r-q.z)/dz,e=(b.z+b.b+r-q.z)/dz
 return Math.max(.001,Math.min(a,c),Math.min(d,e))<=Math.min(.999,Math.max(a,c),Math.max(d,e))
}
function clear(q,v,r=0){
 for(let b of w.blocks)if((b.wall||r)&&intersects(q,v,b,r))return false
 for(let d of w.doors)if(intersects(q,v,d.open?d.swung:d,r))return false
 return true
}
function walk(q,dx,dz,r){
 let count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08))
 for(let i=0;i<count;i++){
 if(free(q.x+dx/count,q.z,r))q.x+=dx/count
 if(free(q.x,q.z+dz/count,r))q.z+=dz/count
 }
}
// A short grid search reroutes the pursuer around doors and furniture.
const N=85,M=91,L=N*M,from=new Int32Array(L),queue=new Int32Array(L),grid=new Uint8Array(L)
let stale=true
const node=i=>({x:i%N/3-14,z:Math.floor(i/N)/3-15}),index=q=>Math.round((q.z+15)*3)*N+Math.round((q.x+14)*3)
function route(q,target){
 if(stale){for(let i=0;i<L;i++){let v=node(i);grid[i]=free(v.x,v.z,.345)?1:0}stale=false}
 let front=0,back=0,a=index(q),b=index(target),best=a,near=Infinity
 from.fill(-1);queue[back++]=a;from[a]=a
 while(front<back){
 let u=queue[front++],d=dist(node(u),target)
 if(d<near){near=d;best=u}
 if(u===b||near<.31)break
 for(let j of [u+1,u-1,u+N,u-N])if(grid[j]&&from[j]===-1){from[j]=u;queue[back++]=j}
 }
 while(best!==a&&from[best]!==a&&!clear(q,node(best),.32))best=from[best]
 return node(best)
}
function facing(q){return (-(q.x-p.x)*Math.sin(p.yaw)-(q.z-p.z)*Math.cos(p.yaw))/(dist(q,p)||.0001)}
function interactable(){
 if(p.hide)return {label:p.wait>0?'숨죽이는 중…':'옷장에서 나오기',use:()=>{if(p.wait>0)return;p.hide=null;p.safe=1.6;$('slats').hidden=true;doorSfx(true)}}
 let opts=[]
 for(let k of w.keys)if(!k.taken&&dist(p,k)<2.15&&clear(p,k))opts.push({score:dist(p,k)-2,label:k.name+' 열쇠 줍기',use:()=>{
 k.taken=true;p.count++;objective()
 if(p.count===3){const guard=w.foes.find(e=>e.guard);guard.gone=false;guard.g.visible=true}
 tip(p.count===3?'현관 쪽에서 무언가 움직였다.':k.name+' 열쇠를 찾았다  ·  '+p.count+' / 3',3)}})
 for(let c of w.hides){
 let f={x:c.fx,z:c.fz}
 if(dist(p,f)<1.75&&clear(p,f)&&((p.x-c.x)*Math.sin(c.rot)+(p.z-c.z)*Math.cos(c.rot)>.51))
 opts.push({score:dist(p,f)-.4-facing(c)*.8,label:'옷장에 숨기',use:()=>{
 p.hide=c;p.wait=active?2.35:.45;p.yaw=c.rot+Math.PI;p.pitch=0;$('slats').hidden=false;tip('',0);doorSfx(false)
 }})
 }
 for(let d of w.doors){
 const range=dist(p,d),normal=d.rot?'x':'z',other=d.rot?'z':'x',delta=p[normal]-d[normal]
 if(range>(d.open?2.32:2.16)||Math.abs(p[other]-d[other])>1.32)continue
 if(Math.abs(delta)<.25&&Math.abs(p[other]-d[other])>.78)continue
 opts.push({score:range-facing(d)*.58-(d.open&&active ? .75 : 0),label:d.open?'문 닫기':'문 열기',use:()=>{
 if(d.open){
 if(Math.abs(delta)<.44){let side=Math.sign(delta)||Math.sign(normal==='x'?-Math.sin(p.yaw):-Math.cos(p.yaw))||1
 let v={...p,[normal]:d[normal]+side*.46};if(!free(v.x,v.z,.29)){tip('문에서 조금 떨어지세요');return}p[normal]=v[normal]}
 d.open=false
 let q=active?.g.position
 if(q&&(q[normal]-d[normal])*(p[normal]-d[normal])<0&&!clear(q,p))vanish()
 else if(q&&inside(q.x,q.z,.335,d))q[normal]=d[normal]+(Math.sign(q[normal]-d[normal])||1)*.48
 }else{
 // Keep actors clear of the leaf when the door swings towards them.
 for(const actor of [p,active?.g.position]){
 if(!actor||!inside(actor.x,actor.z,.32,d.swung))continue
 const dir=Math.sign(actor[other]-d.swung[other])||1
 const edge=d.swung[other]+dir*.414
 let n=other==='x'?{x:edge,z:actor.z}:{x:actor.x,z:edge}
 if(free(n.x,n.z,.31))actor[other]=edge
 else actor[other]=d[other]
 }
 d.open=true
 }
 stale=true;doorSfx(d.open)
 }})
 }
 if(Math.abs(p.x)<1.74&&p.z>12.78)opts.push({score:1,label:p.count===3?'현관 열고 탈출하기':'현관 확인',use:()=>{if(p.count===3)end(true);else tip('열쇠가 '+(3-p.count)+'개 더 필요하다. 지도를 확인하자.')}})
 return opts.sort((a,b)=>a.score-b.score)[0]
}
function use(){if(state==='play')interactable()?.use()}
function toggle(){if(state==='play'&&!p.hide)p.flash=!p.flash}
function vanish(){
 if(!active)return
 active.gone=true;active.fade=.62;active=null;evaded++;p.safe=1.8;$('chase').pause();tip('눈사람이 사라졌다.',2.2)
}
function pursuit(dt){
 let danger=0
 for(let e of w.foes){
 let q=e.g.position
 if(e.gone){if(e.fade>0){e.fade-=dt;e.g.scale.setScalar(Math.max(.001,e.fade/.62));e.g.visible=e.fade>0}continue}
 if(active===e)continue
 let d=dist(q,p)
 if(!p.hide&&!active&&p.safe<=0&&d<(p.flash?9:6.5)&&(d<3.55||facing(q)>.58)&&clear(p,q)){
 active=e;e.delay=.91;e.lost=0;e.nav=0;tip('',0);$('chase').currentTime=0;play('chase')
 }
 }
 if(active){
 const e=active,q=e.g.position,d=dist(p,q)
 e.g.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
 e.delay-=dt;e.nav-=dt;danger=.26+.2*Math.sin(elapsed*8)+.52*Math.max(0,1-d/6)
 if(p.hide){if(p.wait<=0)vanish()}
 else if(e.delay<=0){
 e.lost=clear(p,q)?0:e.lost+dt
 if(e.lost>4.2){vanish();return}
 if(d<1.025&&clear(p,q)){
 state='caught';release();p.caught=0;$('hud').classList.add('caught');return
 }
 const direct=clear(q,p,.316)
 if(direct)e.target=p
 else if(e.nav<=0||e.target===p||dist(q,e.target)<.1){e.target=route(q,p);e.nav=.24}
 const v=e.target,n=dist(q,v)||1,s=Math.min(n,dt*(2.46+p.count*.147+Math.min(.63,d*.066)))
 walk(q,(v.x-q.x)*s/n,(v.z-q.z)*s/n,.31)
 e.g.rotation.z=Math.sin(elapsed*6)*.072;q.y=Math.sin(elapsed*8)*.037
 }
 }
 $('danger').textContent=p.hide?(p.wait>0?'숨을 죽이세요':'이제 나가도 됩니다'):active?'발각됐다  ·  문을 닫거나 옷장에 숨으세요':''
 $('red').style.opacity=danger
}
function tick(dt){
 p.wait=Math.max(0,p.wait-dt);p.safe-=dt
 if((tipTimer-=dt)<=0&&$('tip').textContent)tip('',0)
 for(let d of w.doors){d.amt=limit(d.amt+(d.open?1:-1)*dt*4.6,0,1);d.leaf.rotation.y=d.amt*1.57}
 if(!p.hide){
 let spin=dt*2.05*cfg.sens/100
 p.yaw+=spin*((keys.ArrowLeft||0)-(keys.ArrowRight||0));p.pitch=limit(p.pitch+spin*.7*((keys.ArrowUp||0)-(keys.ArrowDown||0)),-1.32,1.32)
 let x=(keys.KeyD||0)-(keys.KeyA||0)+stick.x,z=(keys.KeyW||0)-(keys.KeyS||0)-stick.z,len=Math.hypot(x,z)
 if(p.stamina>.24)p.tired=false
 let fast=(keys.ShiftLeft||keys.ShiftRight)&&!p.tired&&len>.1
 p.stamina=limit(p.stamina+dt*(fast?-.218:.139),0,1)
 if(!p.stamina)p.tired=true
 let speed=(fast?5.45:2.78)*dt/Math.max(1,len),co=Math.cos(p.yaw),si=Math.sin(p.yaw)
 walk(p,(x*co-z*si)*speed,(-z*co-x*si)*speed,.29)
 p.step+=len*speed*3.04
 }
 let cam=w.cam
 cam.position.set(p.x,1.58+Math.sin(p.step)*.028,p.z)
 if(p.hide)cam.position.set(p.hide.fx,1.53,p.hide.fz)
 cam.rotation.set(p.pitch,p.yaw,.004*Math.sin(p.step*.5),'YXZ')
 pursuit(dt)
 focus=interactable()
 let str=focus?(p.hide&&p.wait>0?'':('<kbd>'+(touch?'사용':'E')+'</kbd>　'+focus.label)):''
 if(str!==p.lastStr){$('prompt').innerHTML=str;p.lastStr=str}
 $('location').textContent=locationName();$('bar').style.width=p.stamina*100+'%';$('torch').style.opacity=p.flash?1:.32
 $('dot').hidden=!!p.hide
}
function caught(dt){
 p.caught+=dt
 let q=active.g.position,k=limit(p.caught/.28,0,1)
 p.flash=true;let a=Math.atan2(q.x-p.x,q.z-p.z)
 w.cam.position.set(q.x-Math.sin(a)*(.84+.35*(1-k)),1.775+Math.sin(elapsed*48)*.02,q.z-Math.cos(a)*(.84+.35*(1-k)))
 w.cam.rotation.set(0,a+Math.PI,.07*Math.sin(elapsed*33),'YXZ')
 $('red').style.opacity=.9;$('danger').textContent='';$('prompt').innerHTML=''
 if(p.caught>1.04)end(false)
}
function map(){
 state='map';release();$('chase').pause()
 panel('저택 지도','<canvas id="map" width="700" height="750"></canvas><p><strong>◆ 남은 열쇠</strong>　　 <span style="color:#93e4ff">▲ 내 위치</span>　　 ▥ 옷장</p>',[['돌아가기',resume]])
 if(innerHeight<=560&&innerWidth>=innerHeight*1.5)$('panel').querySelector('p').innerHTML='<strong>◆ 남은 열쇠</strong><br><span style="color:#93e4ff">▲ 내 위치</span><br>▥ 옷장'
 const c=$('map').getContext('2d')
 c.scale(22,22);c.translate(350/22,375/22);c.textAlign='center';c.textBaseline='middle'
 for(let b of w.blocks)if(b.wall){c.fillStyle='#8895a1';c.fillRect(b.x-b.a,b.z-b.b,b.a*2,b.b*2)}
 for(let d of w.doors){c.fillStyle=d.open?'#233a45':'#ab744a';c.fillRect(d.x-d.a,d.z-d.b,d.a*2,d.b*2)}
 for(let r of w.hides){c.fillStyle='#afc4cc';c.font='1.4px sans-serif';c.fillText('▥',r.x,r.z)}
 c.font='bold 1.18px Malgun Gothic,sans-serif'
 for(let i=0;i<3;i++)for(let s of [-1,1]){
 let name=rooms[+(s>0)][i],k=w.keys.find(k=>k.name===name&&!k.taken)
 c.fillStyle=k?'#ffda89':'#b7c6cf';c.fillText((k?'◆ ':'')+name,s*9.15,i*10-10)
 }
 c.fillStyle='#c9d6e0';c.fillText('중앙 복도',0,-3);c.fillText('현관',0,16)
 c.fillStyle='#ffca85';c.fillRect(-1.46,14.8,2.92,.4)
 c.translate(p.x,p.z);c.rotate(-p.yaw);c.fillStyle='#8fe6ff';c.strokeStyle='#000';c.lineWidth=.13;c.beginPath();c.moveTo(0,-.96);c.lineTo(.73,.8);c.lineTo(0,.46);c.lineTo(-.73,.8);c.closePath();c.fill();c.stroke()
}
addEventListener('keydown',e=>{
 let k=e.code;if(e.repeat)return
 if(state==='play'){
 keys[k]=1
 if(k==='KeyE')use()
 if(k==='KeyF')toggle()
 if(k==='Escape'||k==='KeyP')pause()
 if(k==='KeyM')map()
 }else if(state==='map'&&(k==='KeyM'||k==='Escape')||state==='pause'&&(k==='Escape'||k==='KeyP'))resume()
 else if(state==='help'&&k==='Escape')$('panel').querySelector('button').click()
 else if(k==='Enter'&&state==='home'&&document.activeElement===document.body)start()
})
addEventListener('keyup',e=>keys[e.code]=0)
addEventListener('blur',()=>{if(state==='play')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&state==='play'&&!touch)pause()})
function turn(dx,dy){
 if(state!=='play'||p.hide)return
 const gain=cfg.sens*(touch?.000055:.000023)
 p.yaw-=dx*gain;p.pitch=limit(p.pitch-dy*gain,-1.32,1.32)
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)turn(e.movementX,e.movementY)})
canvas.onpointerdown=e=>{
 if(state!=='play')return
 if(!touch)lock()
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{if(!document.pointerLockElement&&drag?.id===e.pointerId){turn(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY}}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
$('stick').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);moveStick(e)}
function moveStick(e){let r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-55,z=e.clientY-r.top-55,d=Math.max(36,Math.hypot(x,z));stick.x=x/d;stick.z=z/d;$('nub').style.transform='translate('+stick.x*36+'px,'+stick.z*36+'px)'}
$('stick').onpointermove=e=>{if(e.buttons)moveStick(e)}
$('stick').onpointerup=$('stick').onpointercancel=()=>{stick.x=stick.z=0;$('nub').style.transform=''}
$('run').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);keys.ShiftLeft=1}
$('run').onpointerup=$('run').onpointercancel=()=>keys.ShiftLeft=0
$('pause').onclick=pause;$('plan').onclick=map;$('interact').onclick=use;$('light').onclick=toggle
if(TEST)window.qa={get data(){return {w,p,state,active,evaded,keys}},tick,use,reset,start,map,resume,route,free,clear,walk,interactable,render:()=>w.render(renderer,p,elapsed)}

