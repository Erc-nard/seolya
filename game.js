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
 for(let d of w.doors){d.open=false;d.amt=d.leaf.rotation.y=d.handle.rotation.z=0;d.closeIn=0}
 setupRound()
 objective();tip('저택을 탐색해 현관 열쇠 세 개를 찾으세요',5)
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
 if(renderer){
  const brightness=cfg.brightness*(p && !p.flash ? 0.9 : 1)
  canvas.style.filter=brightness===100?'none':'brightness('+brightness+'%)'
 }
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
 hear(p,12)
 tip(p.count===3?'열쇠를 모두 찾았다. 현관으로 돌아가자.':k.name+' 열쇠를 찾았다  ·  '+p.count+' / 3',3)}})
 for(let c of w.hides){
 let f={x:c.fx,z:c.fz}
 if(dist(p,f)<1.75&&clear(p,f)&&((p.x-c.x)*Math.sin(c.rot)+(p.z-c.z)*Math.cos(c.rot)>.51))
 opts.push({score:dist(p,f)-.4-facing(c)*.8,label:'옷장에 숨기',use:()=>{
 p.hide=c;p.wait=2.35;p.retreated=false;p.yaw=c.rot+Math.PI;p.pitch=0;$('slats').hidden=false;tip('',0);doorSfx(false)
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
 d.closeIn=d.open?3.8:0
 stale=true;doorSfx(d.open)
 hear(d,29,d)
 }})
 }
 if(Math.abs(p.x)<1.74&&p.z>12.78)opts.push({score:1,label:p.count===3?'현관 열고 탈출하기':'현관 확인',use:()=>{if(p.count===3)end(true);else tip('열쇠가 '+(3-p.count)+'개 더 필요하다. 지도를 확인하자.')}})
 return opts.sort((a,b)=>a.score-b.score)[0]
}
function use(){if(state==='play')interactable()?.use()}
function toggle(){if(state==='play'&&!p.hide)p.flash=!p.flash}
const roomSites=[
 {name:'온실',side:-1,z:-10,primary:[-10.8,-11.55,1.12]},
 {name:'식당',side:-1,z:0,primary:[-9,-1.97,1.14]},
 {name:'서재',side:-1,z:10,primary:[-10.45,10.1,1.14]},
 {name:'침실',side:1,z:-10,primary:[11.66,-8.1,1.14]},
 {name:'음악실',side:1,z:0,primary:[10.7,-1.08,2.12]},
 {name:'응접실',side:1,z:10,primary:[9.45,10,.88]}
]
const choose=items=>items[Math.floor(Math.random()*items.length)]
const roomPoint=room=>({x:room.side*6.85,z:room.z+.85})
let lastRooms=''
function roomAt(pos){
 if(Math.abs(pos.x)<=4)return null
 return roomSites.find(room=>room.side===Math.sign(pos.x)&&Math.abs(pos.z-room.z)<=5)
}
function setupRound(){
 const selected=[]
 const pool=roomSites.slice()
 for(let i=0;i<3;i++)selected.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
 const signature=()=>selected.map(site=>site.name).sort().join('/')
 if(lastRooms===signature())selected[2]=choose(pool)
 lastRooms=signature()
 w.keys.forEach((key,i)=>{
  const site=selected[i]
  const [x,z,height]=choose([site.primary,[site.side*6.8,site.z-2.6,1.05]])
  Object.assign(key,{name:site.name,x,z,height,taken:false})
  key.g.position.set(x,height,z);key.g.visible=true
 })
 const ambush=choose(roomSites)
 const startRoom=choose(roomSites.filter(room=>room!==ambush&&room.z<10))
 w.foes.forEach((enemy,i)=>{
  const room=i===0?ambush:startRoom
  resetHunter(enemy,room,i===0?'waiting':'patrol',i===0?0:5)
 })
}
function cancelDoor(enemy){
 if(enemy.checkDoor)enemy.checkDoor.handle.rotation.z=0
 enemy.checkDoor=null
}
function resetHunter(enemy,room,mode,rest){
 cancelDoor(enemy)
 const spot=roomPoint(room)
 enemy.g.position.set(spot.x,0,spot.z)
 enemy.g.rotation.set(0,-room.side*Math.PI/2,0)
 Object.assign(enemy,{mode,rest,goal:null,waypoint:null,noise:null,reactAt:0,nav:0,linger:0})
}
function relocate(enemy){
 const far=roomSites.filter(room=>room!==roomAt(p)&&!clear(p,roomPoint(room)))
 const ranked=(far.length?far:roomSites.slice()).sort((a,b)=>dist(p,roomPoint(b))-dist(p,roomPoint(a)))
 const vacant=ranked.filter(room=>!w.foes.some(other=>other!==enemy&&roomAt(other.g.position)===room))
 resetHunter(enemy,choose((vacant.length?vacant:ranked).slice(0,2)),'patrol',7+Math.random()*4)
}
function heardPosition(enemy,source,door){
 const listener=enemy.g.position
 if(door){
  const normal=door.rot?'x':'z'
  const point={x:door.x,z:door.z}
  // Listeners in an adjoining room inspect their own side of the doorway.
  let side=Math.sign(listener[normal]-door[normal])||1
  if(enemy.mode==='patrol'&&door.open){
   side=door.rot ? Math.sign(door.x) : Math.sign(door.z-p.z)||side
  }
  point[normal]+=side*.95
  return point
 }
 // Sample a reachable patch around the last sound, in the room it came from.
 for(let i=0;i<12;i++){
  const angle=Math.random()*2*Math.PI,offset=.65+Math.random()*.8
  const point={x:source.x+offset*Math.cos(angle),z:source.z+offset*Math.sin(angle)}
  if(roomAt(point)===roomAt(source)&&free(point.x,point.z,.35)&&clear(source,point,.05))return point
 }
 return {x:Math.round(source.x*2)/2,z:Math.round(source.z*2)/2}
}
function hear(source,radius,door=null){
 if(p.hide||active)return
 for(const enemy of w.foes){
  const waiting=enemy.mode==='waiting'||enemy.mode==='search'
  if(enemy.rest>0||dist(source,enemy.g.position)>(waiting?Math.min(10,radius):radius))continue
  enemy.noise=heardPosition(enemy,source,door)
  if(waiting)enemy.mode='search'
  if(!enemy.reactAt)enemy.reactAt=elapsed+(waiting ? .4+Math.random()*.45 : 1.4+Math.random()*1.15)
 }
}
function takeStep(enemy,goal,speed,dt){
 const pos=enemy.g.position
 enemy.nav-=dt
 if(clear(pos,goal,.32))enemy.waypoint=goal
 else if(!enemy.waypoint||enemy.nav<=0||dist(pos,enemy.waypoint)<.12){
  enemy.waypoint=route(pos,goal);enemy.nav=.45
 }
 const dx=enemy.waypoint.x-pos.x,dz=enemy.waypoint.z-pos.z
 const distance=Math.hypot(dx,dz)
 if(distance<.015)return
 const step=Math.min(speed*dt,distance)
 walk(pos,dx/distance*step,dz/distance*step,.31)
 enemy.g.rotation.y=Math.atan2(dx,dz)
 enemy.g.rotation.z=.035*Math.sin(elapsed*4)
}
function investigate(enemy,dt){
 const pos=enemy.g.position
 if(enemy.noise&&elapsed>=enemy.reactAt&&!enemy.checkDoor){
  enemy.goal=enemy.noise;enemy.noise=null;enemy.reactAt=0
  enemy.sweep=true;enemy.linger=0;enemy.nav=0;enemy.deadline=elapsed+32
 }
 if(enemy.checkDoor){
  const door=enemy.checkDoor
  enemy.knockTime-=dt
  door.handle.rotation.z=.55*Math.max(0,Math.sin((1.5-enemy.knockTime)*8))
  if(door.open||enemy.knockTime<=0){
   cancelDoor(enemy)
   if(!door.open){
    if(inside(p.x,p.z,.3,door.swung)){enemy.goal=null;enemy.linger=2;return}
    door.open=true;door.closeIn=4;stale=true
    const gain=Math.max(0,1-dist(p,door)/17)
    if(gain>.03)doorSfx(true,gain)
   }
  }
  return
 }
 if(enemy.linger>0){enemy.linger-=dt;enemy.g.rotation.y+=dt*.55;return}
 if(!enemy.goal||elapsed>enemy.deadline){
  if(enemy.mode==='search'){
   if(!enemy.noise)enemy.mode='waiting'
   enemy.goal=null
   return
  }
  const destination=choose(roomSites.filter(room=>room!==roomAt(pos)))
  enemy.goal=roomPoint(destination);enemy.sweep=false;enemy.deadline=elapsed+35
 }
 const here=roomAt(pos),there=roomAt(enemy.goal)
 if(here!==there){
  const room=here||there
  const adjoining=here&&there&&here.side===there.side&&Math.abs(here.z-there.z)===10
  const door=adjoining?w.doors.find(d=>d.x===room.side*9&&d.z===(here.z+there.z)/2):w.doors.find(d=>d.x===room.side*4&&d.z===room.z)
  const normal=adjoining?'z':'x'
  const direction=adjoining?Math.sign(there.z-here.z):(here?-1:1)*room.side
  const doorwayPoint=offset=>({x:door.x,z:door.z,[normal]:door[normal]+direction*offset})
  if(!door.open){
   const approach=doorwayPoint(-.86)
   if(dist(pos,approach)>.3){takeStep(enemy,approach,1.7,dt);return}
   enemy.checkDoor=door;enemy.knockTime=1.5
   const gain=Math.max(0,1-dist(p,door)/17)
   if(gain>.025){
    const latch=$('latch');latch.volume=(cfg.muted?0:cfg.volume/100)*gain;latch.currentTime=0;play('latch')
    if(dist(p,door)<7)tip('달칵… 문손잡이가 움직인다.',1.4)
   }
   return
  }
  takeStep(enemy,doorwayPoint(.96),1.8,dt)
  return
 }
 if(dist(pos,enemy.goal)<.56){
  // Check a little farther into a noisy room before resuming the patrol.
  if(enemy.mode==='search'){enemy.goal=null;enemy.linger=2.6;enemy.sweep=false}
  else if(enemy.sweep&&here){enemy.goal=roomPoint(here);enemy.sweep=false;enemy.linger=1.3}
  else{enemy.goal=null;enemy.linger=2.3+Math.random()*2}
 }else takeStep(enemy,enemy.goal,enemy.sweep?2.05:1.45,dt)
}
function advanceHunters(dt){
 for(const door of w.doors){
  if(!door.open||door.closeIn<=0)continue
  door.closeIn=Math.max(.001,door.closeIn-dt)
  if(door.closeIn>.002||[p,...w.foes.map(enemy=>enemy.g.position)].some(actor=>dist(actor,door)<2.05))continue
  door.open=false;door.closeIn=0;stale=true
  const gain=Math.max(0,1-dist(p,door)/9)
  if(gain>.03)doorSfx(false,gain*.45)
 }
 if(p.hide){
  if(!p.retreated&&p.wait<=0){
   if(active)vanish()
   for(const enemy of w.foes)if(enemy.rest<=0&&(enemy.mode!=='waiting'||dist(enemy.g.position,p)<10))relocate(enemy)
   p.retreated=true
  }
  return
 }
 for(const enemy of w.foes){
  if(enemy.rest>0){enemy.rest=Math.max(0,enemy.rest-dt);continue}
  if(enemy.mode!=='waiting'&&!active)investigate(enemy,dt)
 }
}
function vanish(){
 if(!active)return
 relocate(active);active=null;evaded++;p.safe=2.5;$('chase').pause();tip('눈사람이 사라졌다.',2.2)
}
function pursuit(dt){
 let danger=0
 for(let e of w.foes){
 let q=e.g.position
 if(e.rest>0)continue
 if(active===e)continue
 let d=dist(q,p)
 const towardPlayer=((p.x-q.x)*Math.sin(e.g.rotation.y)+(p.z-q.z)*Math.cos(e.g.rotation.y))/(d||1)
 if(!p.hide&&!active&&p.safe<=0&&clear(p,q)&&(d<1.85||(p.flash&&d<8.4&&facing(q)>.65)||(d<(p.flash?6:3.25)&&towardPlayer>.62))){
 cancelDoor(e);active=e;e.target=null;e.lastSeen={x:p.x,z:p.z};e.delay=.91;e.lost=0;e.nav=0;tip('',0);$('chase').currentTime=0;play('chase')
 }
 }
 if(active){
 const e=active,q=e.g.position,d=dist(p,q)
 e.g.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
 e.delay-=dt;e.nav-=dt;danger=.26+.2*Math.sin(elapsed*8)+.52*Math.max(0,1-d/6)
 if(p.hide){if(p.wait<=0)vanish()}
 else if(e.delay<=0){
 const visible=clear(p,q)
 if(visible)e.lastSeen={x:p.x,z:p.z}
 e.lost=visible?0:e.lost+dt
 if(e.lost>4.2){vanish();return}
 if(d<1.025&&clear(p,q)){
 state='caught';release();p.caught=0;$('hud').classList.add('caught');return
 }
 const goal=e.lastSeen
 if(clear(q,goal,.316))e.target=goal
 else if(!e.target||e.nav<=0||dist(q,e.target)<.1){e.target=route(q,goal);e.nav=.24}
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
 const beforeX=p.x,beforeZ=p.z
 walk(p,(x*co-z*si)*speed,(-z*co-x*si)*speed,.29)
 if(fast && Math.hypot(p.x-beforeX,p.z-beforeZ)>.005){
  p.noiseStep=(p.noiseStep||0)+Math.hypot(p.x-beforeX,p.z-beforeZ)
  if(p.noiseStep>2.8){p.noiseStep=0;hear(p,21)}
 }
 p.step+=len*speed*3.04
 }
 let cam=w.cam
 cam.position.set(p.x,1.58+Math.sin(p.step)*.028,p.z)
 if(p.hide)cam.position.set(p.hide.fx,1.53,p.hide.fz)
 cam.rotation.set(p.pitch,p.yaw,.004*Math.sin(p.step*.5),'YXZ')
 advanceHunters(dt);pursuit(dt)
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
 const divider=innerHeight<=560&&innerWidth>=innerHeight*1.5?'<br>':'　　 '
 panel('저택 지도','<canvas id="map" width="700" height="750"></canvas><p><span style="color:#93e4ff">▲ 내 위치</span>'+divider+'▥ 옷장</p>',[['돌아가기',resume]])
 const c=$('map').getContext('2d')
 c.scale(22,22);c.translate(350/22,375/22);c.textAlign='center';c.textBaseline='middle'
 for(let b of w.blocks)if(b.wall){c.fillStyle='#8895a1';c.fillRect(b.x-b.a,b.z-b.b,b.a*2,b.b*2)}
 for(let d of w.doors){c.fillStyle=d.open?'#233a45':'#ab744a';c.fillRect(d.x-d.a,d.z-d.b,d.a*2,d.b*2)}
 for(let r of w.hides){c.fillStyle='#afc4cc';c.font='1.4px sans-serif';c.fillText('▥',r.x,r.z)}
 c.font='bold 1.18px Malgun Gothic,sans-serif'
 for(let i=0;i<3;i++)for(let s of [-1,1]){
 c.fillStyle='#b7c6cf';c.fillText(rooms[+(s>0)][i],s*9.15,i*10-10)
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
if(TEST)window.qa={step(dt){elapsed+=dt;tick(dt)},hear,advanceHunters,get data(){return {w,p,state,active,evaded,keys}},tick,use,reset,start,map,resume,route,free,clear,walk,interactable,render:()=>w.render(renderer,p,elapsed)}

