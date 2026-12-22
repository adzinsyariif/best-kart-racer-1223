// Street-racing HUD: black/amber panels, HEAT stars, wanted-poster title.
import { RACERS, MAX_SPEED, DRIFT_TIERS, driftTier } from './physics.js';
import { ITEMS } from './items.js';
import { drawCarMini } from './car.js';

const AMBER='#ffb347', ORANGE='#ff7b00', BONE='#e8e3da', DIM='#9a9284';

function panel(ctx,x,y,w,h){
  ctx.save();
  ctx.fillStyle='rgba(12,11,10,.78)';
  ctx.strokeStyle='rgba(255,140,0,.75)';ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(x+10,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-10,y+h);ctx.lineTo(x,y+h);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle=ORANGE;ctx.fillRect(x+10,y,54,4);
  ctx.restore();
}
const ordinal=n=>n+(['th','st','nd','rd'][n%10>3||Math.floor(n%100/10)===1?0:n%10]);

function heatStars(ctx,x,y,heat,size){
  ctx.font=`bold ${size}px system-ui`;ctx.textAlign='left';ctx.textBaseline='middle';
  for(let i=0;i<5;i++){
    ctx.fillStyle=i<heat?'#ffb347':'rgba(255,255,255,.22)';
    ctx.fillText('★',x+i*(size+3),y);
  }
}

export function drawHUD(ctx,w,h,s){
  const p=s.player;
  const heat=Math.min(5,1+Math.floor((p.lap-1)*1.6)+(p.boost>0?1:0));
  // Position + lap, top-left.
  panel(ctx,18,16,236,104);
  ctx.fillStyle=AMBER;ctx.font='italic bold 54px system-ui';
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.fillText(ordinal(s.place),32,76);
  ctx.fillStyle=BONE;ctx.font='bold 22px system-ui';
  ctx.fillText(`LAP ${Math.min(p.lap,3)}/3`,140,50);
  ctx.font='17px system-ui';ctx.fillStyle=DIM;
  ctx.fillText(s.raceTime,140,76);
  ctx.fillStyle=s.tide?'#ff8c1a':DIM;ctx.font='bold 15px system-ui';
  ctx.fillText(s.tide?'⚠ TIDE GATE OPEN':'EMBER COVE STREET GP',34,106);
  // HEAT / wanted strip under the position panel.
  panel(ctx,18,128,236,42);
  ctx.fillStyle='#ff3b2d';ctx.font='italic bold 19px system-ui';
  ctx.fillText('HEAT',32,156);
  heatStars(ctx,96,148,heat,21);
  // Item slot, top-right: contraband crate.
  panel(ctx,w-150,16,132,104);
  ctx.fillStyle=DIM;ctx.font='bold 15px system-ui';ctx.textAlign='center';
  ctx.fillText('ITEM  [SPACE]',w-84,40);
  if(p.item){
    const it=ITEMS[p.item];
    ctx.font='42px system-ui';ctx.fillText(it.icon,w-84,86);
    ctx.fillStyle=it.color;ctx.font='bold 14px system-ui';
    ctx.fillText(it.label,w-84,110);
  }else{
    ctx.strokeStyle='rgba(255,170,80,.45)';ctx.setLineDash([6,6]);
    ctx.beginPath();ctx.roundRect(w-116,50,64,52,6);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='rgba(255,200,140,.55)';ctx.font='bold 24px system-ui';
    ctx.fillText('?',w-84,86);
  }
  // Speedometer + drift meter, bottom-right, amber arc.
  panel(ctx,w-226,h-126,208,108);
  const kmh=Math.round(p.speed/MAX_SPEED*238);
  const frac=Math.min(1,p.speed/(MAX_SPEED*1.42));
  ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=9;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(w-108,h-58,42,Math.PI*.85,Math.PI*2.15);ctx.stroke();
  ctx.strokeStyle=frac>.82?'#ff3b2d':ORANGE;
  ctx.beginPath();ctx.arc(w-108,h-58,42,Math.PI*.85,Math.PI*(.85+1.3*frac));ctx.stroke();
  ctx.fillStyle=BONE;ctx.font='italic bold 40px system-ui';ctx.textAlign='center';
  ctx.fillText(String(kmh),w-108,h-50);
  ctx.font='bold 15px system-ui';ctx.fillStyle=AMBER;
  ctx.fillText('KM/H',w-108,h-30);
  const tier=driftTier(p.driftCharge);
  ctx.fillStyle='rgba(255,255,255,.16)';
  ctx.beginPath();ctx.roundRect(w-214,h-40,62,12,6);ctx.fill();
  if(p.driftCharge>0){
    ctx.fillStyle=tier>=0?DRIFT_TIERS[tier].color:'#e9ecef';
    ctx.beginPath();
    ctx.roundRect(w-214,h-40,62*Math.min(1,p.driftCharge/1.15),12,6);ctx.fill();
  }
  ctx.fillStyle=DIM;ctx.font='bold 12px system-ui';ctx.textAlign='left';
  ctx.fillText(tier>=0?DRIFT_TIERS[tier].name:'DRIFT',w-214,h-46);
  drawMinimap(ctx,18,h-196,178,178,s);
  drawStandings(ctx,w,s);
  if(s.banner)drawBanner(ctx,w,h,s.banner);
  ctx.fillStyle='rgba(232,227,218,.75)';ctx.font='15px system-ui';ctx.textAlign='center';
  ctx.fillText('W/↑ accelerate · S/↓ brake · A D steer · SHIFT drift · SPACE item · P pause',w/2,h-14);
}

function drawMinimap(ctx,x,y,w,h,s){
  panel(ctx,x,y,w,h);
  const pts=s.minimap;
  ctx.strokeStyle='rgba(255,179,71,.9)';ctx.lineWidth=7;ctx.lineJoin='round';
  ctx.beginPath();
  pts.forEach((pt,i)=>{
    const px=x+16+pt.x*(w-32),py=y+16+pt.y*(h-32);
    i?ctx.lineTo(px,py):ctx.moveTo(px,py);
  });
  ctx.closePath();ctx.stroke();
  ctx.strokeStyle='#26241f';ctx.lineWidth=3;ctx.stroke();
  for(const k of s.karts){
    const idx=Math.floor(k.z/s.segLen)%pts.length;
    const pt=pts[idx];
    ctx.fillStyle=k.id===0?'#ff7b00':'#e8e3da';
    ctx.strokeStyle=k.id===0?'#ffb347':'rgba(0,0,0,.8)';
    ctx.lineWidth=k.id===0?3:1.5;
    ctx.beginPath();ctx.arc(x+16+pt.x*(w-32),y+16+pt.y*(h-32),k.id===0?7:5,0,7);
    ctx.fill();ctx.stroke();
  }
  ctx.fillStyle=AMBER;ctx.font='italic bold 13px system-ui';ctx.textAlign='left';
  ctx.fillText('EMBER COVE',x+14,y+24);
}

function drawStandings(ctx,w,s){
  const rows=s.standings.slice(0,5);
  panel(ctx,w-176,132,158,34+rows.length*26);
  ctx.font='bold 15px system-ui';ctx.textAlign='left';
  rows.forEach((k,i)=>{
    const y=160+i*26;
    ctx.fillStyle=RACERS[k.id].color;
    ctx.beginPath();ctx.roundRect(w-162,y-14,16,16,3);ctx.fill();
    ctx.fillStyle=k.id===0?'#ffb347':BONE;
    ctx.fillText(`${i+1}. ${RACERS[k.id].name}`,w-140,y);
  });
}

export function drawBanner(ctx,w,h,text){
  ctx.save();ctx.translate(w/2,h*.185);ctx.rotate(-.012);
  ctx.font='italic bold 43px system-ui';ctx.textAlign='center';
  ctx.lineWidth=9;ctx.strokeStyle='rgba(10,8,6,.92)';
  ctx.strokeText(text,0,0);
  const g=ctx.createLinearGradient(-300,0,300,0);
  g.addColorStop(0,'#ffd9a0');g.addColorStop(.5,'#ff8c1a');g.addColorStop(1,'#c75b12');
  ctx.fillStyle=g;ctx.fillText(text,0,0);
  ctx.restore();
}

export function drawTitle(ctx,w,h,time){
  // Wanted-poster menu over the live street: dark grade, torn amber bands.
  const g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'rgba(10,9,8,.72)');g.addColorStop(.55,'rgba(16,13,10,.45)');
  g.addColorStop(1,'rgba(8,6,4,.82)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(w/2,h*.16);ctx.rotate(-.02);
  ctx.fillStyle=ORANGE;ctx.fillRect(-330,-34,660,58);
  ctx.fillStyle='#141210';ctx.font='italic bold 40px system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('★ MOST WANTED ★',0,-4);
  ctx.restore();
  ctx.textAlign='center';
  ctx.font='italic bold 96px system-ui';
  ctx.lineWidth=15;ctx.strokeStyle='rgba(8,6,4,.95)';
  ctx.strokeText('EMBER COVE',w/2,h*.38);
  const tg=ctx.createLinearGradient(w*.2,0,w*.8,0);
  tg.addColorStop(0,'#ffd9a0');tg.addColorStop(.55,'#ff8c1a');tg.addColorStop(1,'#c75b12');
  ctx.fillStyle=tg;ctx.fillText('EMBER COVE',w/2,h*.38);
  ctx.font='italic bold 42px system-ui';ctx.fillStyle=BONE;
  ctx.fillText('S T R E E T   G R A N D   P R I X',w/2,h*.38+56);
  heatStars(ctx,w/2-72,h*.38+96,5,26);
  ctx.font='18px system-ui';ctx.fillStyle='#cfc8ba';
  ctx.fillText('3 laps · 8 street cars · drift for boost · the tide gate opens on lap 3',
               w/2,h*.38+140);
  if(Math.sin(time*4)>-0.2){
    ctx.font='italic bold 31px system-ui';ctx.fillStyle=AMBER;
    ctx.fillText('PRESS ENTER OR CLICK TO RACE',w/2,h*.9);
  }
  ctx.font='15px system-ui';ctx.fillStyle='rgba(232,227,218,.8)';
  ctx.fillText('W/↑ accelerate · S/↓ brake · A/D or ←/→ steer · SHIFT drift · SPACE item',
               w/2,h*.9+36);
}

export function drawCountdown(ctx,w,h,n){
  ctx.save();ctx.translate(w/2,h*.44);ctx.rotate(-.03);
  ctx.textAlign='center';
  ctx.font='italic bold 190px system-ui';
  ctx.lineWidth=20;ctx.strokeStyle='rgba(8,6,4,.95)';
  const text=n>0?String(n):'GO!';
  ctx.strokeText(text,0,0);
  ctx.fillStyle=n>0?'#ffb347':'#ff7b00';
  ctx.fillText(text,0,0);
  ctx.restore();
  heatStars(ctx,w/2-72,h*.44+66,n>0?5-n:5,26);
}

export function drawFinish(ctx,w,h,s){
  const g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'rgba(10,9,8,.66)');g.addColorStop(1,'rgba(8,6,4,.85)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.textAlign='center';
  ctx.font='italic bold 78px system-ui';
  ctx.lineWidth=13;ctx.strokeStyle='rgba(8,6,4,.95)';
  const title=s.place===1?'★ MOST WANTED ★':`FINISHED ${ordinal(s.place)}`;
  ctx.strokeText(title,w/2,h*.2);
  ctx.fillStyle=s.place===1?'#ffb347':BONE;ctx.fillText(title,w/2,h*.2);
  if(s.place===1){
    ctx.font='italic bold 26px system-ui';ctx.fillStyle='#ff8c1a';
    ctx.fillText('HEAT 5 — THE CITY COULD NOT CATCH YOU',w/2,h*.2+44);
  }
  // Concrete podium blocks with the top three street cars.
  const heights=[150,104,76],order=[1,0,2],xs=[w/2-200,w/2,w/2+200];
  order.forEach((rank,i)=>{
    const k=s.standings[rank];if(!k)return;
    const bh=heights[rank],x=xs[i];
    const bg=ctx.createLinearGradient(0,h*.68-bh,0,h*.68);
    bg.addColorStop(0,rank===0?'#8a6a1c':'#5c564c');
    bg.addColorStop(1,rank===0?'#4a3808':'#2c2a26');
    ctx.fillStyle=bg;
    ctx.beginPath();ctx.roundRect(x-82,h*.68-bh,164,bh,6);ctx.fill();
    ctx.strokeStyle='rgba(255,140,0,.7)';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle=rank===0?'#ffd9a0':BONE;ctx.font='italic bold 54px system-ui';
    ctx.fillText(String(rank+1),x,h*.68-bh+62);
    drawCarMini(ctx,k,x,h*.68-bh-8,150);
    ctx.fillStyle=BONE;ctx.font='bold 24px system-ui';
    ctx.fillText(RACERS[k.id].name,x,h*.68+36);
  });
  ctx.font='20px system-ui';ctx.fillStyle='#cfc8ba';
  ctx.fillText(`Your time ${s.raceTime} · best lap ${s.bestLap}`,w/2,h*.82);
  ctx.font='italic bold 26px system-ui';ctx.fillStyle=AMBER;
  ctx.fillText('PRESS ENTER TO RACE AGAIN',w/2,h*.89);
}
