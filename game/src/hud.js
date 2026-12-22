// Edge HUD: position, lap, speed, item slot, minimap, standings, banners.
import { RACERS, MAX_SPEED, DRIFT_TIERS, driftTier } from './physics.js';
import { ITEMS } from './items.js';

function panel(ctx,x,y,w,h){
  ctx.fillStyle='rgba(16,12,36,.62)';
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;
  ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.fill();ctx.stroke();
}
const ordinal=n=>n+(['th','st','nd','rd'][n%10>3||Math.floor(n%100/10)===1?0:n%10]);

export function drawHUD(ctx,w,h,s){
  const p=s.player;
  // Position + lap, top-left.
  panel(ctx,18,16,228,104);
  ctx.fillStyle='#ffd166';ctx.font='bold 54px system-ui';ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.fillText(ordinal(s.place),32,76);
  ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';
  ctx.fillText(`LAP ${Math.min(p.lap,3)}/3`,138,50);
  ctx.font='17px system-ui';ctx.fillStyle='#ced4da';
  ctx.fillText(s.raceTime,138,76);
  ctx.fillText(s.tide?'🌊 TIDE GATE OPEN':'Ember Cove GP',34,106);
  // Item slot, top-right.
  panel(ctx,w-150,16,132,104);
  ctx.fillStyle='#ced4da';ctx.font='bold 15px system-ui';ctx.textAlign='center';
  ctx.fillText('ITEM  [SPACE]',w-84,40);
  if(p.item){
    const it=ITEMS[p.item];
    ctx.font='44px system-ui';ctx.fillText(it.icon,w-84,88);
    ctx.fillStyle=it.color;ctx.font='bold 14px system-ui';
    ctx.fillText(it.label,w-84,110);
  }else{
    ctx.strokeStyle='rgba(255,255,255,.4)';ctx.setLineDash([6,6]);
    ctx.beginPath();ctx.roundRect(w-116,50,64,52,10);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='rgba(255,255,255,.5)';ctx.font='bold 24px system-ui';
    ctx.fillText('?',w-84,86);
  }
  // Speedometer + drift meter, bottom-right.
  panel(ctx,w-218,h-118,200,100);
  const kmh=Math.round(p.speed/MAX_SPEED*168);
  ctx.fillStyle='#fff';ctx.font='bold 52px system-ui';ctx.textAlign='right';
  ctx.fillText(String(kmh),w-92,h-56);
  ctx.font='bold 18px system-ui';ctx.fillStyle='#ffd166';ctx.textAlign='left';
  ctx.fillText('km/h',w-84,h-56);
  const tier=driftTier(p.driftCharge);
  ctx.fillStyle='rgba(255,255,255,.18)';
  ctx.beginPath();ctx.roundRect(w-198,h-40,160,14,7);ctx.fill();
  if(p.driftCharge>0){
    ctx.fillStyle=tier>=0?DRIFT_TIERS[tier].color:'#e9ecef';
    ctx.beginPath();ctx.roundRect(w-198,h-40,160*Math.min(1,p.driftCharge/1.15),14,7);ctx.fill();
  }
  ctx.fillStyle='#ced4da';ctx.font='bold 12px system-ui';ctx.textAlign='left';
  ctx.fillText(tier>=0?DRIFT_TIERS[tier].name+' DRIFT!':'DRIFT',w-198,h-46);
  drawMinimap(ctx,18,h-196,178,178,s);
  drawStandings(ctx,w,s);
  if(s.banner)drawBanner(ctx,w,h,s.banner);
  ctx.fillStyle='rgba(255,255,255,.82)';ctx.font='15px system-ui';ctx.textAlign='center';
  ctx.fillText('W/↑ accelerate · S/↓ brake · A D steer · SHIFT drift · SPACE item · P pause',w/2,h-14);
}

function drawMinimap(ctx,x,y,w,h,s){
  panel(ctx,x,y,w,h);
  const pts=s.minimap;
  ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=7;ctx.lineJoin='round';
  ctx.beginPath();
  pts.forEach((pt,i)=>{
    const px=x+16+pt.x*(w-32),py=y+16+pt.y*(h-32);
    i?ctx.lineTo(px,py):ctx.moveTo(px,py);
  });
  ctx.closePath();ctx.stroke();
  ctx.strokeStyle='#495057';ctx.lineWidth=3;ctx.stroke();
  for(const k of s.karts){
    const idx=Math.floor(k.z/s.segLen)%pts.length;
    const pt=pts[idx];
    ctx.fillStyle=RACERS[k.id].color;
    ctx.strokeStyle=k.id===0?'#ffd166':'#fff';ctx.lineWidth=k.id===0?3:1.5;
    ctx.beginPath();ctx.arc(x+16+pt.x*(w-32),y+16+pt.y*(h-32),k.id===0?7:5,0,7);ctx.fill();ctx.stroke();
  }
  ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.textAlign='left';
  ctx.fillText('EMBER COVE',x+14,y+24);
}

function drawStandings(ctx,w,s){
  const rows=s.standings.slice(0,5);
  panel(ctx,w-176,132,158,34+rows.length*26);
  ctx.font='bold 15px system-ui';ctx.textAlign='left';
  rows.forEach((k,i)=>{
    const y=160+i*26;
    ctx.fillStyle=RACERS[k.id].color;
    ctx.beginPath();ctx.roundRect(w-162,y-14,16,16,4);ctx.fill();
    ctx.fillStyle=k.id===0?'#ffd166':'#fff';
    ctx.fillText(`${i+1}. ${RACERS[k.id].name}`,w-140,y);
  });
}

export function drawBanner(ctx,w,h,text){
  ctx.save();ctx.translate(w/2,h*.185);
  ctx.font='bold 43px system-ui';ctx.textAlign='center';
  ctx.lineWidth=9;ctx.strokeStyle='rgba(58,12,163,.85)';
  ctx.strokeText(text,0,0);
  const g=ctx.createLinearGradient(-300,0,300,0);
  g.addColorStop(0,'#ffd166');g.addColorStop(.5,'#fb8500');g.addColorStop(1,'#ff70a6');
  ctx.fillStyle=g;ctx.fillText(text,0,0);
  ctx.restore();
}

export function drawTitle(ctx,w,h,time){
  ctx.fillStyle='rgba(16,8,40,.45)';ctx.fillRect(0,0,w,h);
  ctx.textAlign='center';
  ctx.font='bold 92px system-ui';
  ctx.lineWidth=14;ctx.strokeStyle='rgba(58,12,163,.9)';
  ctx.strokeText('EMBER COVE',w/2,h*.3);
  const g=ctx.createLinearGradient(w*.2,0,w*.8,0);
  g.addColorStop(0,'#ffd166');g.addColorStop(.55,'#fb8500');g.addColorStop(1,'#ff70a6');
  ctx.fillStyle=g;ctx.fillText('EMBER COVE',w/2,h*.3);
  ctx.font='bold 44px system-ui';ctx.fillStyle='#fff';
  ctx.fillText('GRAND PRIX',w/2,h*.3+58);
  ctx.font='22px system-ui';ctx.fillStyle='#e9ecef';
  ctx.fillText('3 laps · 8 karts · drift for boost · the tide opens on lap 3',w/2,h*.3+104);
  if(Math.sin(time*4)>-0.2){
    ctx.font='bold 30px system-ui';ctx.fillStyle='#ffd166';
    ctx.fillText('PRESS ENTER OR CLICK TO RACE',w/2,h*.72);
  }
  ctx.font='18px system-ui';ctx.fillStyle='rgba(255,255,255,.85)';
  ctx.fillText('W/↑ accelerate · S/↓ brake · A/D or ←/→ steer · SHIFT drift · SPACE item',w/2,h*.72+44);
}

export function drawCountdown(ctx,w,h,n){
  ctx.textAlign='center';
  ctx.font='bold 170px system-ui';
  ctx.lineWidth=18;ctx.strokeStyle='rgba(58,12,163,.9)';
  const text=n>0?String(n):'GO!';
  ctx.strokeText(text,w/2,h*.46);
  ctx.fillStyle=n>0?'#ffd166':'#06d6a0';
  ctx.fillText(text,w/2,h*.46);
}

export function drawFinish(ctx,w,h,s){
  ctx.fillStyle='rgba(16,8,40,.55)';ctx.fillRect(0,0,w,h);
  ctx.textAlign='center';
  ctx.font='bold 76px system-ui';
  ctx.lineWidth=12;ctx.strokeStyle='rgba(58,12,163,.9)';
  const title=s.place===1?'🏆 YOU WIN!':`FINISHED ${ordinal(s.place)}`;
  ctx.strokeText(title,w/2,h*.2);
  ctx.fillStyle='#ffd166';ctx.fillText(title,w/2,h*.2);
  // Podium blocks with the top three.
  const heights=[150,104,76],order=[1,0,2],xs=[w/2-190,w/2,w/2+190];
  order.forEach((rank,i)=>{
    const k=s.standings[rank];if(!k)return;
    const bh=heights[rank],x=xs[i];
    ctx.fillStyle=['#ffd166','#ced4da','#e0a458'][rank];
    ctx.beginPath();ctx.roundRect(x-78,h*.68-bh,156,bh,10);ctx.fill();
    ctx.fillStyle='#3a0ca3';ctx.font='bold 54px system-ui';
    ctx.fillText(String(rank+1),x,h*.68-bh+64);
    ctx.fillStyle=RACERS[k.id].color;
    ctx.beginPath();ctx.roundRect(x-52,h*.68-bh-58,104,46,12);ctx.fill();
    ctx.fillStyle=RACERS[k.id].helmet;
    ctx.beginPath();ctx.arc(x,h*.68-bh-66,24,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='bold 24px system-ui';
    ctx.fillText(RACERS[k.id].name,x,h*.68+36);
  });
  ctx.font='20px system-ui';ctx.fillStyle='#e9ecef';
  ctx.fillText(`Your time ${s.raceTime} · best lap ${s.bestLap}`,w/2,h*.82);
  ctx.font='bold 26px system-ui';ctx.fillStyle='#ffd166';
  ctx.fillText('PRESS ENTER TO RACE AGAIN',w/2,h*.89);
}
