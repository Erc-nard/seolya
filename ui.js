export const $=id=>document.getElementById(id)
const shapes={
enter:'M4 21h16M6 20V3h11v18M6 3l8 3v15l-8-1M11 13h.2',
book:'M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20Z M12 6V21',
gear:'M9.5 3L10 1.8h4l.6 2.4 2.3 1.2 2.3-.7 2 3.5-1.7 1.8v3.7l1.7 1.9-2 3.5-2.4-.7-2.2 1.3-.6 2.4h-4l-.7-2.4-2.2-1.3-2.3.7-2-3.5 1.7-1.9V10L2.8 8.2l2-3.5 2.3.7L9.4 4Z M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
volume:'M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8M19 5q7 7 0 14',
mute:'M3 9h4l5-5v16l-5-5H3Z M16 9l6 6m0-6-6 6',
full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',small:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
phones:'M3 15v-3a9 9 0 1 1 18 0v3M3 13h4v8H6q-3 0-3-3zM21 13h-4v8h1q3 0 3-3z',
light:'M3 7l4-4 6 6 4 1 4 4-7 7-4-4-1-4Z M11 17l6-6 M8 8l2 2',
key:'M14 12A5.5 5.5 0 1 0 12 10L2 20v2h4v-3h3v-2h1Z M18 6h.1',
pause:'M8 5v14M16 5v14',map:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15M16 6v15'}
export const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
document.onfullscreenchange=()=>{$('full').innerHTML=icon(document.fullscreenElement?'small':'full');$('full').title=document.fullscreenElement?'전체 화면 종료':'전체 화면'}
if(!document.fullscreenEnabled)$('full').hidden=true
let seed=568,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
function logo(){
 const c=$('logo').getContext('2d')
 c.clearRect(0,0,1000,530);c.save();c.translate(12,12);c.rotate(-.055)
 c.font='580px Brush,serif';c.textBaseline='alphabetic'
 const m=c.measureText('설야'),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
 c.scale(810/w,450/h);c.fillStyle='#f5f3e9';c.lineWidth=4;c.strokeStyle=c.fillStyle;c.strokeText('설야',m.actualBoundingBoxLeft+14,m.actualBoundingBoxAscent+47)
 c.fillText('설야',m.actualBoundingBoxLeft+14,m.actualBoundingBoxAscent+47);c.restore()
 c.save();c.translate(890,126);c.rotate(.06);c.strokeStyle=c.fillStyle='#d33d32';c.lineWidth=6;c.strokeRect(0,0,75,147);c.font='bold 66px Batang,serif';c.textAlign='center';c.fillText('雪',38,64);c.fillText('夜',38,134);c.restore()
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<21000;i++){c.fillStyle='rgba(0,0,0,'+rand()+')';c.fillRect(rand()*1000,rand()*530,rand()**4*6+1,rand()*3)}
 c.globalCompositeOperation='source-over'
}
document.fonts.load('580px Brush','설야').then(logo)
let stroke=document.createElement('canvas');stroke.width=980;stroke.height=180
let ctx=stroke.getContext('2d')
for(let i=0;i<950;i++){
 const y=12+rand()*156,k=Math.abs(y-90)/80,x=rand()**2*96+15+110*k**4
 ctx.beginPath();ctx.moveTo(x,y+6);ctx.quadraticCurveTo(450,y-4,975-rand()**2*120-145*k**5,y-5+rand()*6)
 ctx.strokeStyle='rgba('+(134+rand()*50)+',28,32,'+(.18+rand()*.4)+')';ctx.lineWidth=.5+rand()*4;ctx.stroke()
}
ctx.globalCompositeOperation='destination-out'
for(let i=0;i<8000;i++) {ctx.globalAlpha=rand()**3*.65;ctx.fillRect(rand()*980,rand()*180,rand()*7,rand()*1.8)}
let style=document.createElement('style');style.textContent='nav button:before{background-image:url('+stroke.toDataURL()+')}';document.head.appendChild(style)
const snow=$('flakes'),sc=snow.getContext('2d'),particles=Array.from({length:205},()=>[rand(),rand(),rand()**2,rand()*10])
let last=0
export function flakes(t){
 if(t-last<26)return
 const dt=Math.min(80,t-last)*.001;last=t
 if(snow.width!==innerWidth||snow.height!==innerHeight){snow.width=innerWidth;snow.height=innerHeight}
 sc.clearRect(0,0,snow.width,snow.height)
 for(let p of particles){
  const s=p[2],v=(.027+s*.12)
  p[1]=(p[1]+dt*v)%1;p[0]=(1+p[0]+dt*(v*.54+Math.cos(t*.0009+p[3])*.018))%1
  sc.beginPath();sc.fillStyle='rgba(214,235,255,'+(.14+.46*s)+')';sc.ellipse(p[0]*snow.width,p[1]*snow.height,.6+s*1.2,.8+s*2.6,-.65,0,7);sc.fill()
 }
}
export const cfg={brightness:100,sens:100,volume:70,muted:false}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('seolya_settings')||'{}'))}catch{}
export function save(){try{localStorage.setItem('seolya_settings',JSON.stringify(cfg))}catch{};mix()}
export function mix(){
 const v=cfg.muted?0:cfg.volume/100
 $('wind').volume=v*.63;$('door').volume=v*.9;$('chase').volume=v*.53
 $('latch').volume=v*.8; $('audio').innerHTML=icon(cfg.muted?'mute':'volume');$('audio').title=cfg.muted?'소리 켜기':'소리 끄기'
}
mix()
export function play(name){$(name).play().catch(()=>{})}
$('audio').onclick=()=>{cfg.muted=!cfg.muted;save();if(!cfg.muted)play('wind')}
export function doorSfx(open,gain=1){const a=$('door');a.volume=(cfg.muted?0:cfg.volume/100)*.9*gain;a.currentTime=open?0:.86;a.ontimeupdate=()=>{if(open&&a.currentTime>.73)a.pause()};play('door')}
export const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<950
if(touch)document.body.classList.add('touch')
export function panel(title,body,buttons){
 $('veil').hidden=false;$('panel').innerHTML='<h2>'+title+'</h2>'+body
 buttons.forEach(([name,fn],i)=>{let b=document.createElement('button');b.className='action'+(i?' secondary':'');b.textContent=name;b.onclick=fn;$('panel').append(b)})
 $('panel').scrollTop=0
}
export function settings(back){
 const items=[['volume','소리 크기',0,100],['sens','시점 감도',30,200],['brightness','밝기',65,165]]
 panel('설정',items.map(([k,name,l,h])=>'<label class="line">'+name+'<input type="range" id="'+k+'" min="'+l+'" max="'+h+'" value="'+cfg[k]+'"><output>'+cfg[k]+'%</output></label>').join('')+'<p>손전등을 껐을 때 주변이 어렴풋이 보이도록<br>밝기를 조절하세요.</p>',[['돌아가기',back]])
 for(const [k] of items)$(k).oninput=e=>{cfg[k]=+e.target.value;e.target.nextSibling.textContent=cfg[k]+'%';if(k==='volume'){cfg.muted=false;play('wind')}save()}
}
export function guide(back){
 let items=touch?[['왼쪽 조이스틱','이동'],['화면 드래그','시점 이동'],['달리기 길게 누르기','전력 질주'],['사용','문 · 열쇠 · 옷장']]:[['W A S D','이동'],['마우스 / 방향키','시점 이동'],['Shift','달리기'],['E','문 열고 닫기 · 숨기 · 줍기'],['F','손전등'],['M / Esc','지도 / 일시정지']]
 panel('조작 방법','<p>저택 안의 <strong>황금 열쇠 세 개</strong>를 찾아<br>처음 들어온 현관으로 탈출하세요.</p>'+items.map(([a,b])=>'<div class="line"><kbd>'+a+'</kbd>'+b+'</div>').join('')+'<p>달리기와 문소리가 눈사람을 부릅니다. 손잡이가 달칵하면 손전등을 끄고 숨을 곳을 찾으세요. 눈사람이 쫓아오면 문을 통과한 직후 <strong>등 뒤의 문을 닫거나</strong>, <strong>옷장</strong>에 숨어 발각 표시가 사라질 때까지 기다리세요.</p>',[['돌아가기',back]])
}
