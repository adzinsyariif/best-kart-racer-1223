// Ember Cove Street Grand Prix — an original pseudo-3D street racer.
// 8 street cars, 3 laps, tiered drift boost, items, lap-3 Tide Gate shortcut.
import { buildTrack, findSegment, minimapPoints, trackLength, SEG_LEN } from './track.js';
import { makeKart, stepPlayer, MAX_SPEED } from './physics.js';
import { stepAI } from './ai.js';
import { rollItem } from './items.js';
import { renderRace, CAM } from './render.js';
import { drawHUD, drawTitle, drawCountdown, drawFinish } from './hud.js';
import { KartAudio } from './audio.js';

const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const status=document.getElementById('status');
let W=1280,H=720;
function resize(){
  const dpr=Math.min(2,window.devicePixelRatio||1);
  W=window.innerWidth;H=window.innerHeight;
  canvas.width=W*dpr;canvas.height=H*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
window.addEventListener('resize',resize);resize();

const segs=buildTrack();
const TRACK_LEN=trackLength(segs);
const minimap=minimapPoints(segs);
const audio=new KartAudio();
const params=new URLSearchParams(location.search);
const shot=params.get('shot');

const input={up:false,down:false,left:false,right:false,drift:false};
let state='title', karts=[], pods=[], position=0, skyOff=0, hillOff=0;
let countdown=0, raceClock=0, lapStart=0, bestLap=Infinity, banner='', bannerT=0;
let paused=false, lastCount=4, finishedPlace=0;

function gridKarts(){
  karts=[];
  for(let i=0;i<8;i++){
    const row=Math.floor(i/2),col=i%2;
    // Player starts 4th: two rivals to chase from the first corner.
    const order=[1,2,3,0,4,5,6,7][i];
    karts[order]=makeKart(order,TRACK_LEN-(row+1)*SEG_LEN*7,col?0.45:-0.45);
    karts[order].progress=karts[order].z-TRACK_LEN;
  }
  pods=[];position=karts[0].z-CAM.playerZ;
}
function standings(){return [...karts].sort((a,b)=>b.progress-a.progress);}
function place(){return standings().findIndex(k=>k.id===0)+1;}
function fmt(t){
  if(!isFinite(t))return '--:--';
  const m=Math.floor(t/60),s=t-m*60;
  return `${m}:${s.toFixed(1).padStart(4,'0')}`;
}
function showBanner(text,secs=2.6){banner=text;bannerT=secs;}

function reset(toCountdown=true){
  gridKarts();
  for(const s of segs)if(s.itemRow)s.itemRow.forEach(b=>{b.active=true;b.timer=0;});
  raceClock=0;lapStart=0;bestLap=Infinity;paused=false;finishedPlace=0;
  state=toCountdown?'countdown':'race';
  countdown=3.6;lastCount=4;
  status.textContent='Ember Cove Street Grand Prix. Press W to accelerate, Shift to drift, Space to use an item.';
}

function useItem(k){
  if(!k.item)return;
  const item=k.item;k.item=null;
  if(item==='boost'){k.boost=Math.max(k.boost,1.8);if(k.id===0)audio.boost();}
  if(item==='shield'){k.shield=7;if(k.id===0)audio.shield();}
  if(item==='pod'){
    pods.push({seg:findSegment(segs,(k.z-SEG_LEN*3+TRACK_LEN)%TRACK_LEN).index,
               x:k.x,owner:k.id,age:0});
    if(k.id===0)audio.pod();
  }
}

function update(dt){
  const player=karts[0];
  if(state==='countdown'){
    countdown-=dt;
    const n=Math.ceil(countdown-0.6);
    if(n!==lastCount&&n>=0){lastCount=n;audio.count(n===0);}
    if(countdown<=0){state='race';showBanner('GO!',1.1);}
    return;
  }
  if(state!=='race'||paused)return;
  raceClock+=dt;
  bannerT-=dt;if(bannerT<=0)banner='';
  const seg=findSegment(segs,player.z);
  const prevLap=player.lap;
  stepPlayer(player,dt,input,seg.curve,TRACK_LEN);
  if(player.lap!==prevLap){
    const lapTime=raceClock-lapStart;lapStart=raceClock;
    if(prevLap>=1)bestLap=Math.min(bestLap,lapTime);
    if(player.lap===2)showBanner('LAP 2');
    if(player.lap===3){showBanner('⚠ TIDE GATE OPEN — SHORTCUT!',3.4);audio.fanfare();}
    if(player.lap>3){
      finishedPlace=place();state='finish';audio.fanfare();
      status.textContent=`Finished ${finishedPlace} of 8 in ${fmt(raceClock)}.`;
      return;
    }
  }
  const events=[];
  for(const k of karts)if(k.id!==0)stepAI(k,dt,segs,player.progress,TRACK_LEN,raceClock,events);
  for(const e of events)useItem(e.kart);
  position=(player.z-CAM.playerZ+TRACK_LEN)%TRACK_LEN;
  skyOff+=seg.curve*player.speed/MAX_SPEED*dt*900;
  hillOff+=seg.curve*player.speed/MAX_SPEED*dt*2600;
  // Item boxes: crossing the row near a box grants an item.
  for(const s of segs){
    if(!s.itemRow)continue;
    for(const box of s.itemRow){
      if(!box.active){box.timer-=dt;if(box.timer<=0)box.active=true;continue;}
      for(const k of karts){
        if(k.item)continue;
        const dz=((k.z-s.index*SEG_LEN)%TRACK_LEN+TRACK_LEN)%TRACK_LEN;
        if(dz<SEG_LEN&&Math.abs(k.x-box.x)<.42){
          box.active=false;box.timer=9;
          k.item=rollItem(standings().findIndex(r=>r.id===k.id)+1,8);
          if(k.id===0){audio.pickup();showBanner('ITEM: '+k.item.toUpperCase(),1.2);}
        }
      }
    }
  }
  // Tide Gate pads (lap 3): the flooded shortcut channel boosts you.
  if(player.lap>=3&&seg.pad&&Math.abs(player.x)<.55&&player.boost<.4){
    player.boost=.55;audio.boost();
  }
  // Spike pods: spin whoever clips one (shield pops instead).
  for(const pod of pods){
    pod.age+=dt;
    for(const k of karts){
      if(k.spin>0||pod.age<.6&&k.id===pod.owner)continue;
      const dz=((k.z-pod.seg*SEG_LEN)%TRACK_LEN+TRACK_LEN)%TRACK_LEN;
      if(dz<SEG_LEN*.8&&Math.abs(k.x-pod.x)<.4){
        pod.age=999;
        if(k.shield>0){k.shield=0;if(k.id===0)showBanner('SHIELD POPPED!',1.4);}
        else{k.spin=1.5;if(k.id===0){audio.spin();showBanner('SPIKED!',1.4);}}
      }
    }
  }
  pods=pods.filter(p=>p.age<26);
  audio.setEngine(player.speed/MAX_SPEED,true);
}

function draw(time){
  const player=karts[0];
  renderRace(ctx,W,H,{segs,karts,player,position,time,pods,
                      skyOff,hillOff,tide:player.lap>=3});
  if(state==='title'){drawTitle(ctx,W,H,time);return;}
  drawHUD(ctx,W,H,{player,karts,place:state==='finish'?finishedPlace:place(),
                   standings:standings(),minimap,segLen:SEG_LEN,
                   raceTime:fmt(raceClock),bestLap:fmt(bestLap),
                   tide:player.lap>=3,banner});
  if(state==='countdown')drawCountdown(ctx,W,H,Math.max(0,Math.ceil(countdown-0.6)));
  if(state==='finish')drawFinish(ctx,W,H,{place:finishedPlace,standings:standings(),
                                          raceTime:fmt(raceClock),bestLap:fmt(bestLap)});
  if(paused){
    ctx.fillStyle='rgba(8,6,4,.62)';ctx.fillRect(0,0,W,H);
    ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-.02);
    ctx.fillStyle='#ff7b00';ctx.fillRect(-320,-52,640,86);
    ctx.fillStyle='#141210';ctx.font='italic bold 52px system-ui';ctx.textAlign='center';
    ctx.fillText('PAUSED — P TO RESUME',0,8);
    ctx.restore();
  }
}

// --- Screenshot staging (?shot=cover|grid|tide|podium): real game state,
// --- posed mid-action so the stills show the game as it actually plays.
function stageShot(name){
  reset(false);
  const player=karts[0];
  const put=(id,z,x,extra={})=>{
    const k=karts[id];k.z=((z%TRACK_LEN)+TRACK_LEN)%TRACK_LEN;k.x=x;
    k.progress=(k.lap-1)*TRACK_LEN+k.z;Object.assign(k,extra);
  };
  if(name==='cover'){
    // Lap 3, violet drift, two rivals ahead (one spinning on a pod), arch near.
    player.lap=3;raceClock=104.4;bestLap=51.2;lapStart=53.2;
    put(0,TRACK_LEN-SEG_LEN*24,0.28,{speed:MAX_SPEED*.94,drift:-.92,driftCharge:1.3,
        angle:-.55,item:'boost',progress:2*TRACK_LEN+TRACK_LEN-SEG_LEN*24});
    put(1,TRACK_LEN-SEG_LEN*15,-0.38,{speed:MAX_SPEED*.9,lap:3,progress:2*TRACK_LEN+TRACK_LEN-SEG_LEN*15});
    put(2,TRACK_LEN-SEG_LEN*9,0.44,{speed:MAX_SPEED*.4,lap:3,spin:1.1,angle:.9,progress:2*TRACK_LEN+TRACK_LEN-SEG_LEN*9});
    put(3,TRACK_LEN-SEG_LEN*34,-0.5,{speed:MAX_SPEED*.88,lap:3,progress:2*TRACK_LEN+TRACK_LEN-SEG_LEN*34});
    put(4,TRACK_LEN-SEG_LEN*42,0.55,{speed:MAX_SPEED*.86,lap:3,progress:2*TRACK_LEN+TRACK_LEN-SEG_LEN*42});
    for(const id of[5,6,7])put(id,TRACK_LEN-SEG_LEN*(52+id*6),id%2?.4:-.4,{lap:3,speed:MAX_SPEED*.8,progress:2*TRACK_LEN+TRACK_LEN-SEG_LEN*(52+id*6)});
    pods=[{seg:findSegment(segs,TRACK_LEN-SEG_LEN*11).index,x:.45,owner:0,age:3}];
    showBanner('⚠ TIDE GATE OPEN — SHORTCUT!',99);
    state='race';
  }else if(name==='grid'){
    state='countdown';countdown=2.6;lastCount=2;
    for(const k of karts)k.speed=0;
    // Pull the camera back so the whole front of the grid is in frame.
    position=(player.z-CAM.playerZ-SEG_LEN*6+TRACK_LEN)%TRACK_LEN;
    skyOff=1400;hillOff=900;
    return;
  }else if(name==='tide'){
    // On the flooded shortcut pads themselves, shield up, item row ahead.
    player.lap=3;raceClock=88.7;bestLap=52.4;lapStart=36.3;
    put(0,SEG_LEN*650,0.05,{speed:MAX_SPEED*1.18,boost:1.2,shield:5,item:'pod',
        progress:2*TRACK_LEN+SEG_LEN*650});
    put(1,SEG_LEN*659,-0.45,{speed:MAX_SPEED*.92,lap:3,progress:2*TRACK_LEN+SEG_LEN*659});
    put(2,SEG_LEN*641,0.5,{speed:MAX_SPEED*.9,lap:3,progress:2*TRACK_LEN+SEG_LEN*641});
    for(const id of[3,4,5,6,7])put(id,SEG_LEN*(636-id*4),id%2?.45:-.45,{lap:3,speed:MAX_SPEED*.85,progress:2*TRACK_LEN+SEG_LEN*(636-id*4)});
    showBanner('⚠ TIDE SURGE — BOOST PADS LIVE!',99);
    state='race';
  }else if(name==='podium'){
    player.lap=3;raceClock=156.8;bestLap=50.6;
    put(0,SEG_LEN*30,0,{speed:MAX_SPEED*.7,progress:3*TRACK_LEN});
    put(1,SEG_LEN*18,-0.4,{lap:3,progress:3*TRACK_LEN-SEG_LEN*20});
    put(2,SEG_LEN*8,0.45,{lap:3,progress:3*TRACK_LEN-SEG_LEN*42});
    for(const id of[3,4,5,6,7])put(id,TRACK_LEN-SEG_LEN*id*9,0,{lap:3,progress:3*TRACK_LEN-SEG_LEN*(60+id*9)});
    finishedPlace=1;state='finish';
  }
  position=(player.z-CAM.playerZ+TRACK_LEN)%TRACK_LEN;
  skyOff=1400;hillOff=900;
}

const KEYMAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',
              KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
              ShiftLeft:'drift',ShiftRight:'drift'};
window.addEventListener('keydown',e=>{
  audio.unlock();
  if(KEYMAP[e.code]){input[KEYMAP[e.code]]=true;e.preventDefault();}
  if(e.code==='Space'){e.preventDefault();if(state==='race')useItem(karts[0]);}
  if(e.code==='Enter'){
    if(state==='title'||state==='finish')reset(true);
  }
  if(e.code==='KeyP'&&state==='race')paused=!paused;
  if(e.code==='KeyR'&&(state==='race'||state==='finish'))reset(true);
});
window.addEventListener('keyup',e=>{
  if(KEYMAP[e.code])input[KEYMAP[e.code]]=false;
});
canvas.addEventListener('pointerdown',()=>{
  audio.unlock();
  if(state==='title'||state==='finish')reset(true);
});

gridKarts();
if(shot)stageShot(shot);
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!shot)update(dt);
  draw(now/1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
