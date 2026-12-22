// Pseudo-3D chase renderer: sunset parallax, projected road, vector sprites.
import { SEG_LEN, ROAD_W, findSegment } from './track.js';
import { RACERS, DRIFT_TIERS, driftTier } from './physics.js';
import { drawItemBox, drawPod } from './items.js';

export const CAM = { height: 1050, depth: 0.84, drawSegs: 110, playerZ: 0 };
CAM.playerZ = CAM.height * CAM.depth;

function project(p,camX,camY,camZ,width,height){
  p.camera.x=(p.world.x||0)-camX;
  p.camera.y=p.world.y-camY;
  p.camera.z=p.world.z-camZ;
  p.screen.scale=CAM.depth/Math.max(1,p.camera.z);
  p.screen.x=Math.round(width/2+p.screen.scale*p.camera.x*width/2);
  p.screen.y=Math.round(height/2-p.screen.scale*p.camera.y*height/2);
  p.screen.w=Math.round(p.screen.scale*ROAD_W*width/2);
}

function polygon(ctx,x1,y1,x2,y2,x3,y3,x4,y4,color){
  ctx.fillStyle=color;ctx.beginPath();
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.lineTo(x4,y4);
  ctx.closePath();ctx.fill();
}

export function drawBackground(ctx,w,h,skyOff,hillOff,time,tide){
  const g=ctx.createLinearGradient(0,0,0,h*.62);
  g.addColorStop(0,'#3a0ca3');g.addColorStop(.45,'#b5179e');
  g.addColorStop(.78,'#fb8500');g.addColorStop(1,'#ffd166');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h*.62);
  // Sun with a glow, drifting clouds (slowest parallax layer).
  const sunX=w*.72-(skyOff%w)*.12,sunY=h*.34;
  const glow=ctx.createRadialGradient(sunX,sunY,10,sunX,sunY,190);
  glow.addColorStop(0,'rgba(255,240,180,.95)');glow.addColorStop(1,'rgba(255,150,60,0)');
  ctx.fillStyle=glow;ctx.fillRect(sunX-200,sunY-200,400,400);
  ctx.fillStyle='#ffe8a3';ctx.beginPath();ctx.arc(sunX,sunY,52,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.75)';
  for(let i=0;i<9;i++){
    const cx=((i*337-skyOff*.35)%(w+340)+(w+340))%(w+340)-170;
    const cy=44+(i%4)*52;
    ctx.beginPath();ctx.ellipse(cx,cy,74,17,0,0,7);ctx.ellipse(cx+44,cy+7,52,13,0,0,7);ctx.fill();
  }
  // Sea band + mountain silhouettes (faster parallax).
  ctx.fillStyle='#118ab2';ctx.fillRect(0,h*.5,w,h*.12);
  ctx.fillStyle='rgba(255,255,255,.5)';
  for(let i=0;i<26;i++){
    const sx=((i*173-hillOff*.6)%(w+120)+(w+120))%(w+120)-60;
    ctx.fillRect(sx,h*.52+(i%5)*h*.018,34,3);
  }
  ctx.fillStyle='#5a189a';
  ctx.beginPath();ctx.moveTo(0,h*.56);
  for(let x=0;x<=w;x+=40){
    const px=x+hillOff;
    ctx.lineTo(x,h*.56-46-Math.abs(Math.sin(px*.004))*86-Math.abs(Math.sin(px*.013))*30);
  }
  ctx.lineTo(w,h*.56);ctx.closePath();ctx.fill();
  ctx.fillStyle=tide?'#0b7285':'#2d6a4f';
  ctx.beginPath();ctx.moveTo(0,h*.62);
  for(let x=0;x<=w;x+=40){
    const px=x+hillOff*1.7;
    ctx.lineTo(x,h*.62-16-Math.abs(Math.sin(px*.006+2))*44);
  }
  ctx.lineTo(w,h*.62);ctx.closePath();ctx.fill();
}

const PALETTES={
  day:{grass:['#43aa5b','#3a9a50'],rumble:['#e63946','#f8f9fa'],road:['#4a4e57','#454954'],lane:'#ffd166'},
  tide:{grass:['#35966e','#2f8a63'],rumble:['#fb8500','#f8f9fa'],road:['#3d4451','#39404c'],lane:'#7bf1ff'},
};

export function renderRace(ctx,w,h,state){
  const {segs,player,time,tide}=state;
  const base=findSegment(segs,state.position);
  const basePct=(state.position%SEG_LEN)/SEG_LEN;
  const playerSeg=findSegment(segs,state.position+CAM.playerZ);
  const playerPct=((state.position+CAM.playerZ)%SEG_LEN)/SEG_LEN;
  const playerY=playerSeg.p1.world.y+(playerSeg.p2.world.y-playerSeg.p1.world.y)*playerPct;
  let maxy=h;
  let x=0,dx=-(base.curve*basePct);
  drawBackground(ctx,w,h,state.skyOff,state.hillOff,time,tide);
  const pal=tide?PALETTES.tide:PALETTES.day;
  ctx.fillStyle=pal.grass[0];ctx.fillRect(0,h*.6,w,h*.4);

  const drawn=[];
  for(let n=0;n<CAM.drawSegs;n++){
    const seg=segs[(base.index+n)%segs.length];
    seg.looped=seg.index<base.index;
    seg.fog=Math.exp(-n/38);
    seg.clip=maxy;
    const camZ=state.position-(seg.looped?segs.length*SEG_LEN:0);
    project(seg.p1,player.x*ROAD_W-x,playerY+CAM.height,camZ,w,h);
    project(seg.p2,player.x*ROAD_W-x-dx,playerY+CAM.height,camZ,w,h);
    x+=dx;dx+=seg.curve;
    seg.p1.world.x=0;seg.p2.world.x=0;
    if(seg.p1.camera.z<=CAM.depth||seg.p2.screen.y>=seg.p1.screen.y||seg.p2.screen.y>=maxy)continue;
    drawn.push(seg); maxy=seg.p1.screen.y;
    const c=seg.color;
    const r1=seg.p1.screen.w/7,r2=seg.p2.screen.w/7;
    const l1=seg.p1.screen.w/36,l2=seg.p2.screen.w/36;
    ctx.fillStyle=pal.grass[c];
    ctx.fillRect(0,seg.p2.screen.y,w,seg.p1.screen.y-seg.p2.screen.y);
    if(tide){ // flooded shoulders: water lapping both edges on lap 3
      ctx.fillStyle='rgba(72,202,228,.55)';
      ctx.fillRect(0,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w*1.25,seg.p1.screen.y-seg.p2.screen.y);
      ctx.fillRect(seg.p2.screen.x+seg.p2.screen.w*1.25,seg.p2.screen.y,w,seg.p1.screen.y-seg.p2.screen.y);
    }
    polygon(ctx,seg.p1.screen.x-seg.p1.screen.w-r1,seg.p1.screen.y,seg.p1.screen.x-seg.p1.screen.w,seg.p1.screen.y,
                seg.p2.screen.x-seg.p2.screen.w,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w-r2,seg.p2.screen.y,pal.rumble[c]);
    polygon(ctx,seg.p1.screen.x+seg.p1.screen.w+r1,seg.p1.screen.y,seg.p1.screen.x+seg.p1.screen.w,seg.p1.screen.y,
                seg.p2.screen.x+seg.p2.screen.w,seg.p2.screen.y,seg.p2.screen.x+seg.p2.screen.w+r2,seg.p2.screen.y,pal.rumble[c]);
    polygon(ctx,seg.p1.screen.x-seg.p1.screen.w,seg.p1.screen.y,seg.p1.screen.x+seg.p1.screen.w,seg.p1.screen.y,
                seg.p2.screen.x+seg.p2.screen.w,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w,seg.p2.screen.y,pal.road[c]);
    if(c===0){
      polygon(ctx,seg.p1.screen.x-l1,seg.p1.screen.y,seg.p1.screen.x+l1,seg.p1.screen.y,
                  seg.p2.screen.x+l2,seg.p2.screen.y,seg.p2.screen.x-l2,seg.p2.screen.y,pal.lane);
    }
    if(seg.index<3){ // chequered start/finish strip
      for(let i=0;i<8;i++){
        const fx1=seg.p1.screen.x-seg.p1.screen.w+ (2*seg.p1.screen.w)*i/8;
        const fx2=seg.p2.screen.x-seg.p2.screen.w+ (2*seg.p2.screen.w)*i/8;
        polygon(ctx,fx1,seg.p1.screen.y,fx1+2*seg.p1.screen.w/8,seg.p1.screen.y,
                    fx2+2*seg.p2.screen.w/8,seg.p2.screen.y,fx2,seg.p2.screen.y,
                    (i+seg.index)%2?'#141414':'#ffffff');
      }
    }
    if(seg.pad&&tide){ // Tide Gate shortcut boost pads, lap 3 only
      const pw=seg.p1.screen.w*.34;
      polygon(ctx,seg.p1.screen.x-pw,seg.p1.screen.y,seg.p1.screen.x+pw,seg.p1.screen.y,
                  seg.p2.screen.x+seg.p2.screen.w*.34,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w*.34,seg.p2.screen.y,
                  'rgba(123,241,255,.85)');
      ctx.fillStyle='#073b4c';ctx.font=`bold ${Math.max(8,seg.p1.screen.w*.16)}px system-ui`;
      ctx.textAlign='center';
      if(seg.p1.screen.w>90)ctx.fillText('▲▲',seg.p1.screen.x,seg.p1.screen.y-4);
    }
    if(seg.fog<.92){
      ctx.fillStyle=`rgba(255,170,110,${(1-seg.fog)*.5})`;
      ctx.fillRect(0,seg.p2.screen.y,w,seg.p1.screen.y-seg.p2.screen.y);
    }
  }

  // Sprites, item boxes, pods and rival karts: far to near.
  for(let n=drawn.length-1;n>=0;n--){
    const seg=drawn[n];
    for(const spr of seg.sprites){
      const scale=seg.p1.screen.scale;
      const sx=seg.p1.screen.x+scale*spr.offset*ROAD_W*w/2;
      const sy=seg.p1.screen.y;
      drawSprite(ctx,spr,sx,sy,scale*w*250*spr.scale);
    }
    if(seg.itemRow)for(const box of seg.itemRow){
      if(!box.active)continue;
      const scale=seg.p1.screen.scale;
      const sx=seg.p1.screen.x+scale*box.x*ROAD_W*w/2;
      drawItemBox(ctx,sx,seg.p1.screen.y-scale*w*95,Math.max(6,scale*w*95),time,box.x*7+seg.index);
    }
    for(const pod of state.pods){
      if(pod.seg!==seg.index)continue;
      const scale=seg.p1.screen.scale;
      const sx=seg.p1.screen.x+scale*pod.x*ROAD_W*w/2;
      drawPod(ctx,sx,seg.p1.screen.y-scale*w*40,Math.max(6,scale*w*80),time);
    }
    for(const kart of state.karts){
      if(kart.id===0)continue;
      const kseg=findSegment(segs,kart.z);
      if(kseg.index!==seg.index)continue;
      const pct=(kart.z%SEG_LEN)/SEG_LEN;
      const scale=seg.p1.screen.scale+(seg.p2.screen.scale-seg.p1.screen.scale)*pct;
      const sx=(seg.p1.screen.x+(seg.p2.screen.x-seg.p1.screen.x)*pct)+scale*kart.x*ROAD_W*w/2;
      const sy=seg.p1.screen.y+(seg.p2.screen.y-seg.p1.screen.y)*pct;
      drawKartRear(ctx,kart,sx,sy,scale*w*225,time,false);
    }
    if(seg.index===6)drawArch(ctx,seg,w);
  }

  // Player kart: big, low in frame, tilted into the drift.
  const bounce=Math.abs(player.speed)>200?Math.sin(time*31)*1.6*(player.speed/11800):0;
  const pw=w*.21*(1+(player.boost>0?.05:0));
  const px=w/2-(player.x*w*.028);
  const py=h*.945+bounce;
  drawKartRear(ctx,player,px,py,pw,time,true);
  if(Math.abs(player.drift)>.25&&player.speed>2500)drawSparks(ctx,player,px,py,pw,time);
  if(player.boost>0||player.speed>10500)drawSpeedLines(ctx,w,h,time,player.boost>0?1:.5);
}

function drawArch(ctx,seg,w){
  const scale=seg.p1.screen.scale;
  const cx=seg.p1.screen.x,cy=seg.p1.screen.y;
  const half=seg.p1.screen.w*1.25,top=cy-scale*w*950;
  if(half<30)return;
  ctx.fillStyle='#5a189a';
  ctx.fillRect(cx-half,top,Math.max(4,scale*w*60),cy-top);
  ctx.fillRect(cx+half-Math.max(4,scale*w*60),top,Math.max(4,scale*w*60),cy-top);
  const bh=Math.max(10,scale*w*210);
  const g=ctx.createLinearGradient(cx-half,0,cx+half,0);
  g.addColorStop(0,'#e63946');g.addColorStop(.5,'#fb8500');g.addColorStop(1,'#8338ec');
  ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(cx-half,top-bh,half*2,bh,6);ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font=`bold ${bh*.58}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('EMBER COVE GRAND PRIX',cx,top-bh/2);
  for(let i=0;i<10;i++){
    ctx.fillStyle=i%2?'#ffd166':'#e63946';
    const fx=cx-half+half*2*i/10;
    ctx.beginPath();ctx.moveTo(fx,top);ctx.lineTo(fx+half*.2,top);ctx.lineTo(fx+half*.1,top+bh*.7);ctx.closePath();ctx.fill();
  }
}

export function drawKartRear(ctx,k,x,y,w,time,isPlayer){
  const r=RACERS[k.id],h=w*.62;
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(0,0,0,.35)';
  ctx.beginPath();ctx.ellipse(0,0,w*.52,w*.1,0,0,7);ctx.fill();
  ctx.rotate(k.angle*.55);
  if(k.boost>0){
    for(const fx of[-w*.22,w*.22]){
      const fl=w*(.34+Math.sin(time*44+fx)*.1);
      const g=ctx.createLinearGradient(0,-h*.16,0,-h*.16+fl);
      g.addColorStop(0,'#fff3b0');g.addColorStop(.5,'#fb8500');g.addColorStop(1,'rgba(230,57,70,0)');
      ctx.fillStyle=g;ctx.beginPath();
      ctx.moveTo(fx-w*.09,-h*.18);ctx.lineTo(fx,-h*.18+fl);ctx.lineTo(fx+w*.09,-h*.18);
      ctx.closePath();ctx.fill();
    }
  }
  // Rear tyres with tread + hubs.
  for(const side of[-1,1]){
    ctx.fillStyle='#141419';
    ctx.beginPath();ctx.roundRect(side*w*.5-w*.17,-h*.52,w*.2,h*.52,w*.05);ctx.fill();
    ctx.fillStyle='#2b2d42';
    for(let i=0;i<3;i++)ctx.fillRect(side*w*.5-w*.17,-h*.46+i*h*.16,w*.2,h*.05);
    ctx.fillStyle='#ced4da';ctx.beginPath();ctx.arc(side*w*.405,-h*.26,w*.055,0,7);ctx.fill();
  }
  // Bodywork, rear wing on struts, exhausts, number plate.
  ctx.fillStyle=r.color;
  ctx.beginPath();ctx.roundRect(-w*.42,-h*.62,w*.84,h*.5,w*.12);ctx.fill();
  ctx.fillStyle=r.dark;
  ctx.beginPath();ctx.roundRect(-w*.42,-h*.3,w*.84,h*.18,w*.06);ctx.fill();
  ctx.fillRect(-w*.26,-h*.92,w*.06,h*.34);ctx.fillRect(w*.2,-h*.92,w*.06,h*.34);
  ctx.fillStyle=r.dark;ctx.beginPath();ctx.roundRect(-w*.44,-h*1.02,w*.88,h*.14,w*.05);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.9)';ctx.font=`bold ${h*.13}px system-ui`;
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(w>90)ctx.fillText(r.name,0,-h*.945);
  ctx.fillStyle='#495057';
  for(const ex of[-w*.22,w*.22]){ctx.beginPath();ctx.arc(ex,-h*.2,w*.055,0,7);ctx.fill();}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,-h*.46,w*.11,0,7);ctx.fill();
  ctx.fillStyle='#141419';ctx.font=`bold ${w*.13}px system-ui`;
  ctx.fillText(String(k.id+1),0,-h*.45);
  // Driver: suit shoulders + helmet with stripe.
  ctx.fillStyle=r.dark;ctx.beginPath();ctx.ellipse(0,-h*.66,w*.2,h*.17,0,0,7);ctx.fill();
  ctx.fillStyle=r.helmet;ctx.beginPath();ctx.arc(0,-h*.86,w*.165,0,7);ctx.fill();
  ctx.fillStyle=r.color;ctx.beginPath();ctx.roundRect(-w*.045,-h*1.02,w*.09,h*.3,w*.04);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.55)';
  ctx.beginPath();ctx.ellipse(-w*.06,-h*.94,w*.05,h*.07,-.5,0,7);ctx.fill();
  if(k.shield>0){
    ctx.strokeStyle='rgba(72,202,228,.95)';ctx.lineWidth=Math.max(2,w*.02);
    ctx.fillStyle='rgba(72,202,228,.16)';
    ctx.beginPath();ctx.ellipse(0,-h*.55,w*.62,h*.72,0,0,7);ctx.fill();ctx.stroke();
  }
  if(k.spin>0){
    ctx.fillStyle='#ffd166';ctx.font=`bold ${w*.16}px system-ui`;
    ctx.fillText('✦ ✦ ✦',0,-h*1.28+Math.sin(time*16)*3);
  }
  ctx.restore();
  if(!isPlayer&&w>46){
    ctx.save();ctx.translate(x,y-h*1.32);
    ctx.font=`bold ${Math.max(11,w*.11)}px system-ui`;ctx.textAlign='center';
    ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.6)';
    ctx.strokeText(r.name,0,0);ctx.fillStyle='#fff';ctx.fillText(r.name,0,0);
    ctx.restore();
  }
}

function drawSparks(ctx,player,x,y,w,time){
  const tier=driftTier(player.driftCharge);
  const color=tier>=0?DRIFT_TIERS[tier].color:'#e9ecef';
  ctx.save();
  for(let i=0;i<26;i++){
    const side=i%2?1:-1;
    const life=((time*3.2+i*.37)%1);
    const sx=x+side*w*.44-Math.sign(player.drift)*life*w*.5;
    const sy=y-w*.06-life*w*.16+Math.sin(i*7)*4;
    ctx.fillStyle=color;ctx.globalAlpha=1-life;
    ctx.beginPath();ctx.arc(sx,sy,Math.max(1.5,(1-life)*w*.022),0,7);ctx.fill();
  }
  ctx.restore();
  if(tier>=0){
    ctx.save();ctx.translate(x,y-w*.78);
    ctx.font=`bold ${w*.1}px system-ui`;ctx.textAlign='center';
    ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.55)';
    const label=DRIFT_TIERS[tier].name+' DRIFT!';
    ctx.strokeText(label,0,0);ctx.fillStyle=color;ctx.fillText(label,0,0);
    ctx.restore();
  }
}

function drawSpeedLines(ctx,w,h,time,strength){
  ctx.save();ctx.strokeStyle=`rgba(255,255,255,${.34*strength})`;
  ctx.lineWidth=3;ctx.lineCap='round';
  for(let i=0;i<18;i++){
    const a=(i/18)*Math.PI*2+Math.sin(time*9+i)*.05;
    const r0=Math.min(w,h)*(.42+((time*2.4+i*.23)%1)*.22);
    const r1=r0+70*strength;
    ctx.beginPath();
    ctx.moveTo(w/2+Math.cos(a)*r0*1.5,h*.52+Math.sin(a)*r0);
    ctx.lineTo(w/2+Math.cos(a)*r1*1.5,h*.52+Math.sin(a)*r1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSprite(ctx,spr,x,y,w){
  if(w<3)return;
  ctx.save();ctx.translate(x,y);
  if(spr.type==='palm'){
    ctx.strokeStyle='#7f4f24';ctx.lineWidth=Math.max(2,w*.07);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(w*.14,-w*.8,w*.3,-w*1.35);ctx.stroke();
    ctx.strokeStyle='#2d6a4f';ctx.lineWidth=Math.max(2,w*.06);
    for(let i=0;i<6;i++){
      const a=-.3-i*.5;
      ctx.beginPath();ctx.moveTo(w*.3,-w*1.35);
      ctx.quadraticCurveTo(w*.3+Math.cos(a)*w*.55,-w*1.35+Math.sin(a)*w*.4-w*.22,
                           w*.3+Math.cos(a)*w*.85,-w*1.35+Math.sin(a)*w*.55);
      ctx.stroke();
    }
    ctx.fillStyle='#fb8500';ctx.beginPath();ctx.arc(w*.3,-w*1.3,w*.09,0,7);ctx.fill();
  }else if(spr.type==='pine'){
    ctx.fillStyle='#7f4f24';ctx.fillRect(-w*.05,-w*.3,w*.1,w*.3);
    const greens=['#1b4332','#2d6a4f','#40916c'];
    for(let i=0;i<3;i++){
      ctx.fillStyle=greens[i];
      ctx.beginPath();ctx.moveTo(0,-w*(1.55-i*.38));
      ctx.lineTo(-w*(.52-i*.11),-w*(.62-i*.3));ctx.lineTo(w*(.52-i*.11),-w*(.62-i*.3));
      ctx.closePath();ctx.fill();
    }
  }else if(spr.type==='board'){
    ctx.fillStyle='#495057';ctx.fillRect(-w*.05,-w*.72,w*.1,w*.72);
    const cols={'EMBER COVE':'#5a189a','DRIFT!':'#e63946','TURBO':'#118ab2','LAP 3':'#fb8500','COVE GP':'#06d6a0'};
    ctx.fillStyle=cols[spr.text]||'#5a189a';
    ctx.beginPath();ctx.roundRect(-w*.95,-w*1.5,w*1.9,w*.82,w*.1);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,w*.05);ctx.stroke();
    ctx.fillStyle='#fff';ctx.font=`bold ${w*.42}px system-ui`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(spr.text,0,-w*1.08);
  }else if(spr.type==='cone'){
    ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,0,w*.42,w*.12,0,0,7);ctx.fill();
    ctx.fillStyle='#fb8500';ctx.beginPath();
    ctx.moveTo(0,-w*.85);ctx.lineTo(-w*.4,0);ctx.lineTo(w*.4,0);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.fillRect(-w*.24,-w*.42,w*.48,w*.2);
  }else if(spr.type==='lamp'){
    ctx.strokeStyle='#343a40';ctx.lineWidth=Math.max(2,w*.06);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-w*1.7);ctx.lineTo(w*.5,-w*1.7);ctx.stroke();
    ctx.fillStyle='#ffe8a3';ctx.beginPath();ctx.arc(w*.55,-w*1.68,w*.13,0,7);ctx.fill();
    const g=ctx.createRadialGradient(w*.55,-w*1.68,2,w*.55,-w*1.68,w*.7);
    g.addColorStop(0,'rgba(255,232,163,.5)');g.addColorStop(1,'rgba(255,232,163,0)');
    ctx.fillStyle=g;ctx.fillRect(w*.55-w*.7,-w*2.4,w*1.4,w*1.4);
  }else if(spr.type==='stand'){
    ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(-w*1.05,-w*.12,w*2.2,w*.14);
    ctx.fillStyle='#6c757d';ctx.fillRect(-w*1.05,-w*.95,w*2.1,w*.85);
    const cols=['#ffd166','#ef476f','#06d6a0','#118ab2','#f8f9fa'];
    for(let r=0;r<3;r++)for(let i=0;i<12;i++){
      ctx.fillStyle=cols[(i+r)%5];
      ctx.beginPath();ctx.arc(-w*.92+i*w*.167,-w*.78+r*w*.24,w*.062,0,7);ctx.fill();
    }
    ctx.fillStyle='#e63946';ctx.beginPath();
    ctx.moveTo(-w*1.2,-w*.95);ctx.lineTo(0,-w*1.45);ctx.lineTo(w*1.2,-w*.95);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
