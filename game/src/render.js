// Pseudo-3D chase renderer: sunset parallax, projected road, vector sprites.
import { SEG_LEN, ROAD_W, findSegment } from './track.js';
import { RACERS, DRIFT_TIERS, driftTier } from './physics.js';
import { drawItemBox, drawPod } from './items.js';
import { drawStreetCarRear } from './car.js';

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
  // Most-Wanted mood: desaturated grey city under a burnt amber sky.
  const g=ctx.createLinearGradient(0,0,0,h*.62);
  g.addColorStop(0,'#232323');g.addColorStop(.38,'#4a4038');
  g.addColorStop(.66,'#8a5a2b');g.addColorStop(.88,'#d97c1e');
  g.addColorStop(1,'#ffb347');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h*.62);
  // Low hazy sun, a pale disc behind dust.
  const sunX=w*.7-(skyOff%w)*.1,sunY=h*.36;
  const glow=ctx.createRadialGradient(sunX,sunY,8,sunX,sunY,250);
  glow.addColorStop(0,'rgba(255,190,90,.9)');glow.addColorStop(.5,'rgba(230,130,40,.35)');
  glow.addColorStop(1,'rgba(230,130,40,0)');
  ctx.fillStyle=glow;ctx.fillRect(sunX-260,sunY-260,520,520);
  ctx.fillStyle='rgba(255,214,150,.92)';
  ctx.beginPath();ctx.arc(sunX,sunY,46,0,7);ctx.fill();
  // Dust/smoke cloud bands drifting slow.
  for(let i=0;i<8;i++){
    const cx=((i*389-skyOff*.3)%(w+420)+(w+420))%(w+420)-210;
    const cy=34+(i%4)*46;
    ctx.fillStyle='rgba(40,36,34,.42)';
    ctx.beginPath();ctx.ellipse(cx,cy,150,20,0,0,7);ctx.ellipse(cx+80,cy+10,110,15,0,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,170,90,.2)';
    ctx.beginPath();ctx.ellipse(cx,cy+14,150,10,0,0,7);ctx.fill();
  }
  // Industrial skyline: towers, cranes, smokestacks, water tanks.
  drawSkyline(ctx,w,h,skyOff*.5,time);
  // Heat-haze / dust veil over the horizon.
  const haze=ctx.createLinearGradient(0,h*.44,0,h*.64);
  haze.addColorStop(0,'rgba(255,170,80,0)');haze.addColorStop(1,'rgba(255,160,70,.34)');
  ctx.fillStyle=haze;ctx.fillRect(0,h*.44,w,h*.2);
  // Distant elevated highway silhouette crossing the frame.
  ctx.fillStyle='rgba(28,26,26,.85)';
  ctx.fillRect(0,h*.545,w,h*.018);
  for(let i=0;i<9;i++){
    const px=((i*263-hillOff*.8)%(w+160)+(w+160))%(w+160)-80;
    ctx.fillRect(px,h*.563,14,h*.06);
  }
  ctx.fillStyle='rgba(255,180,84,.85)';
  for(let i=0;i<26;i++){
    const px=((i*151-hillOff*1.4)%(w+80)+(w+80))%(w+80)-40;
    ctx.fillRect(px,h*.552,16,3);
  }
}

function drawSkyline(ctx,w,h,off,time){
  const base=h*.56;
  for(let i=0;i<11;i++){
    const tw=56+((i*47)%76), th=70+((i*83)%150);
    const tx=((i*173-off)%(w+320)+(w+320))%(w+320)-160;
    const ty=base-th;
    const shade=34+((i*29)%26);
    ctx.fillStyle=`rgb(${shade},${shade-2},${shade-4})`;
    ctx.fillRect(tx,ty,tw,th);
    ctx.fillStyle='rgba(255,150,50,.28)'; // amber rim light on the sun side
    ctx.fillRect(tx+tw-4,ty,4,th);
    // Rooftop clutter: AC boxes, antenna, blinking beacon.
    ctx.fillStyle=`rgb(${shade+8},${shade+6},${shade+4})`;
    ctx.fillRect(tx+8,ty-10,tw*.34,10);
    ctx.strokeStyle='rgba(20,20,20,.9)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(tx+tw*.78,ty);ctx.lineTo(tx+tw*.78,ty-30-(i%3)*9);ctx.stroke();
    if(Math.sin(time*2.2+i*1.7)>0.55){
      ctx.fillStyle='rgba(255,60,40,.95)';
      ctx.beginPath();ctx.arc(tx+tw*.78,ty-32-(i%3)*9,3.4,0,7);ctx.fill();
    }
    // Windows: mostly dark, some amber lit, a few cold blue.
    for(let r=0;r<Math.floor(th/17);r++)for(let c=0;c<Math.floor(tw/15);c++){
      const v=(i*31+r*17+c*11)%9;
      if(v<5)continue;
      ctx.fillStyle=v<8?'rgba(255,176,66,.88)':'rgba(150,200,230,.75)';
      ctx.fillRect(tx+7+c*15,ty+9+r*17,8,10);
    }
    if(i%4===1){ // construction crane
      const cx=tx+tw+16;
      ctx.strokeStyle='rgba(24,22,20,.95)';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(cx,base);ctx.lineTo(cx,ty-46);
      ctx.lineTo(cx+86,ty-46);ctx.lineTo(cx-34,ty-46);ctx.stroke();
      ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo(cx+70,ty-46);ctx.lineTo(cx+70,ty-8);ctx.stroke();
      ctx.fillStyle='rgba(24,22,20,.95)';ctx.fillRect(cx+60,ty-8,20,14);
    }
    if(i%5===3){ // smokestack with drifting smoke
      const sx=tx-24;
      ctx.fillStyle='#3a3633';ctx.fillRect(sx,base-118,18,118);
      ctx.fillStyle='#c7512c';ctx.fillRect(sx,base-118,18,12);
      for(let p=0;p<4;p++){
        const life=((time*.14+p*.27+i*.1)%1);
        ctx.fillStyle=`rgba(70,64,60,${.34*(1-life)})`;
        ctx.beginPath();
        ctx.ellipse(sx+9+life*66,base-126-life*54,15+life*30,9+life*14,0,0,7);
        ctx.fill();
      }
    }
  }
}

const PALETTES={
  day:{grass:['#5c564c','#544e44'],rumble:['#e07b1f','#e8e3da'],road:['#333336','#2e2e31'],lane:'#ffb347'},
  tide:{grass:['#4c4a44','#44423c'],rumble:['#ff8c1a','#e8e3da'],road:['#2b2d33','#27292f'],lane:'#ffc266'},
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
    if(seg.p1.screen.w>60){ // mown-grass speckle + tiny resort flowers, near only
      for(let i=0;i<7;i++){
        const fx=((seg.index*131+i*337)%997)/997*w;
        const fy=seg.p2.screen.y+((seg.index*17+i*29)%10)/10*(seg.p1.screen.y-seg.p2.screen.y);
        if(Math.abs(fx-seg.p1.screen.x)<seg.p1.screen.w*1.3)continue;
        ctx.fillStyle=i%4===0?'rgba(255,150,50,.55)':'rgba(20,18,16,.4)';
        ctx.fillRect(fx,fy,Math.max(2,seg.p1.screen.w*.012),2);
      }
    }
    if(tide){ // flooded shoulders: water lapping both edges on lap 3
      const wg=ctx.createLinearGradient(0,seg.p2.screen.y,0,seg.p1.screen.y);
      wg.addColorStop(0,'rgba(120,110,96,.5)');wg.addColorStop(1,'rgba(70,72,80,.66)');
      ctx.fillStyle=wg;
      ctx.fillRect(0,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w*1.32,seg.p1.screen.y-seg.p2.screen.y);
      ctx.fillRect(seg.p2.screen.x+seg.p2.screen.w*1.32,seg.p2.screen.y,w,seg.p1.screen.y-seg.p2.screen.y);
      ctx.fillStyle='rgba(255,240,200,.75)'; // ember reflections on the flood
      const rx=seg.p1.screen.x-seg.p1.screen.w*(1.45+((seg.index*37)%10)/22);
      ctx.fillRect(rx,seg.p1.screen.y-2,Math.max(4,seg.p1.screen.w*.14),2);
      ctx.fillRect(seg.p1.screen.x+seg.p1.screen.w*(1.45+((seg.index*53)%10)/22),
                   seg.p1.screen.y-2,Math.max(4,seg.p1.screen.w*.14),2);
    }
    // Sponsor barrier walls hugging both edges: violet/gold/white panels.
    const bw1=seg.p1.screen.w*.16,bw2=seg.p2.screen.w*.16;
    const bh1=Math.min(46,seg.p1.screen.w*.13),bh2=Math.min(46,seg.p2.screen.w*.13);
    const panelCols=['#8d8578','#e07b1f','#6e675c','#3c3a38'];
    const panel=panelCols[Math.floor(seg.index/3)%4];
    for(const side of[-1,1]){
      const bx1=seg.p1.screen.x+side*(seg.p1.screen.w+r1);
      const bx2=seg.p2.screen.x+side*(seg.p2.screen.w+r2);
      polygon(ctx,bx1,seg.p1.screen.y,bx1+side*bw1,seg.p1.screen.y-bh1*.35,
                  bx2+side*bw2,seg.p2.screen.y-bh2*.35,bx2,seg.p2.screen.y,
                  'rgba(20,16,40,.35)');
      polygon(ctx,bx1,seg.p1.screen.y-bh1,bx1+side*bw1,seg.p1.screen.y-bh1*1.3,
                  bx2+side*bw2,seg.p2.screen.y-bh2*1.3,bx2,seg.p2.screen.y-bh2,panel);
      polygon(ctx,bx1,seg.p1.screen.y,bx1,seg.p1.screen.y-bh1,
                  bx2,seg.p2.screen.y-bh2,bx2,seg.p2.screen.y,
                  c?'#9a9284':'#847c6e');
      if(seg.p1.screen.w>110&&seg.index%3===0){
        ctx.fillStyle=panel==='#e07b1f'?'#1c1a18':'#ffb347';
        ctx.font=`bold ${Math.max(8,bh1*.52)}px system-ui`;ctx.textAlign='center';
        ctx.fillText('◆',bx1+side*bw1*.5,seg.p1.screen.y-bh1*.82);
      }
    }
    polygon(ctx,seg.p1.screen.x-seg.p1.screen.w-r1,seg.p1.screen.y,seg.p1.screen.x-seg.p1.screen.w,seg.p1.screen.y,
                seg.p2.screen.x-seg.p2.screen.w,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w-r2,seg.p2.screen.y,pal.rumble[c]);
    polygon(ctx,seg.p1.screen.x+seg.p1.screen.w+r1,seg.p1.screen.y,seg.p1.screen.x+seg.p1.screen.w,seg.p1.screen.y,
                seg.p2.screen.x+seg.p2.screen.w,seg.p2.screen.y,seg.p2.screen.x+seg.p2.screen.w+r2,seg.p2.screen.y,pal.rumble[c]);
    polygon(ctx,seg.p1.screen.x-seg.p1.screen.w,seg.p1.screen.y,seg.p1.screen.x+seg.p1.screen.w,seg.p1.screen.y,
                seg.p2.screen.x+seg.p2.screen.w,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w,seg.p2.screen.y,pal.road[c]);
    // Polished asphalt: centre sheen + glowing gold edge lines.
    polygon(ctx,seg.p1.screen.x-seg.p1.screen.w*.55,seg.p1.screen.y,seg.p1.screen.x+seg.p1.screen.w*.55,seg.p1.screen.y,
                seg.p2.screen.x+seg.p2.screen.w*.55,seg.p2.screen.y,seg.p2.screen.x-seg.p2.screen.w*.55,seg.p2.screen.y,
            'rgba(255,180,100,.08)');
    for(const side of[-1,1]){
      const ex1=seg.p1.screen.x+side*seg.p1.screen.w*.965;
      const ex2=seg.p2.screen.x+side*seg.p2.screen.w*.965;
      const ew1=Math.max(1,seg.p1.screen.w*.022),ew2=Math.max(1,seg.p2.screen.w*.022);
      polygon(ctx,ex1-ew1,seg.p1.screen.y,ex1+ew1,seg.p1.screen.y,
                  ex2+ew2,seg.p2.screen.y,ex2-ew2,seg.p2.screen.y,
              tide?'rgba(255,190,90,.95)':'rgba(255,170,60,.92)');
    }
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
                  'rgba(255,140,0,.88)');
      ctx.fillStyle='#1c1206';ctx.font=`bold ${Math.max(8,seg.p1.screen.w*.16)}px system-ui`;
      ctx.textAlign='center';
      if(seg.p1.screen.w>90)ctx.fillText('▲▲',seg.p1.screen.x,seg.p1.screen.y-4);
    }
    if(seg.p1.screen.w>70){ // police light wash bleeding onto the asphalt
      const blink=Math.sin(time*7+seg.index*.35)>0;
      const col=blink?'255,50,40':'50,100,255';
      const gx=seg.p1.screen.x+(blink?-1:1)*seg.p1.screen.w*.82;
      const gg=ctx.createRadialGradient(gx,seg.p1.screen.y,2,gx,seg.p1.screen.y,seg.p1.screen.w*.55);
      gg.addColorStop(0,`rgba(${col},.20)`);gg.addColorStop(1,`rgba(${col},0)`);
      ctx.fillStyle=gg;
      ctx.fillRect(gx-seg.p1.screen.w*.55,seg.p2.screen.y,seg.p1.screen.w*1.1,seg.p1.screen.y-seg.p2.screen.y);
    }
    if(seg.p1.screen.w>120&&seg.index%5===2){ // cracked, patched asphalt
      ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=Math.max(1,seg.p1.screen.w*.012);
      const cx0=seg.p1.screen.x-seg.p1.screen.w*.4+((seg.index*73)%40)/40*seg.p1.screen.w*.8;
      ctx.beginPath();ctx.moveTo(cx0,seg.p1.screen.y);
      ctx.lineTo(cx0+seg.p1.screen.w*.09,(seg.p1.screen.y+seg.p2.screen.y)/2);
      ctx.lineTo(cx0-seg.p1.screen.w*.05,seg.p2.screen.y);ctx.stroke();
      ctx.fillStyle='rgba(0,0,0,.28)';
      ctx.fillRect(seg.p1.screen.x+seg.p1.screen.w*.18,seg.p2.screen.y,
                   seg.p1.screen.w*.3,Math.max(2,(seg.p1.screen.y-seg.p2.screen.y)*.7));
    }
    if(seg.fog<.92){
      ctx.fillStyle=`rgba(255,170,110,${(1-seg.fog)*.5})`;
      ctx.fillRect(0,seg.p2.screen.y,w,seg.p1.screen.y-seg.p2.screen.y);
    }
  }

  // Sprites, item boxes, pods and rival cars: far to near.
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
      drawStreetCarRear(ctx,kart,sx,sy,scale*w*250,time,false);
    }
    if(seg.index===6)drawArch(ctx,seg,w);
  }

  // Player street coupe: big, low in frame, tilted into the drift.
  const bounce=Math.abs(player.speed)>200?Math.sin(time*31)*1.6*(player.speed/11800):0;
  const pw=w*.30*(1+(player.boost>0?.05:0));
  const px=w/2-(player.x*w*.028);
  const py=h*.93+bounce;
  drawStreetCarRear(ctx,player,px,py,pw,time,true);
  if(Math.abs(player.drift)>.25&&player.speed>2500)drawSparks(ctx,player,px,py,pw,time);
  if(player.boost>0||player.speed>10500)drawSpeedLines(ctx,w,h,time,player.boost>0?1:.5);
  drawGrade(ctx,w,h,time);
}

// Desaturated amber-grey grade, film grain, vignette — the MW look.
function drawGrade(ctx,w,h,time){
  ctx.fillStyle='rgba(120,90,40,.10)';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='rgba(30,30,34,.12)';ctx.fillRect(0,0,w,h*.3);
  const vg=ctx.createRadialGradient(w/2,h*.52,h*.34,w/2,h*.52,h*.95);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(8,6,4,.52)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
  // Deterministic grain: seeded per frame so stills stay stable-ish.
  let seed=Math.floor(time*24)*2654435761>>>0;
  ctx.fillStyle='rgba(255,240,220,.16)';
  for(let i=0;i<200;i++){
    seed=(seed*1664525+1013904223)>>>0;const gx=seed%w;
    seed=(seed*1664525+1013904223)>>>0;const gy=seed%h;
    ctx.fillRect(gx,gy,1.4,1.4);
  }
  ctx.fillStyle='rgba(0,0,0,.2)';
  for(let i=0;i<120;i++){
    seed=(seed*1664525+1013904223)>>>0;const gx=seed%w;
    seed=(seed*1664525+1013904223)>>>0;const gy=seed%h;
    ctx.fillRect(gx,gy,1.4,1.4);
  }
}

function drawArch(ctx,seg,w){
  const scale=seg.p1.screen.scale;
  const cx=seg.p1.screen.x,cy=seg.p1.screen.y;
  const half=seg.p1.screen.w*1.25,top=cy-scale*w*950;
  if(half<30)return;
  ctx.fillStyle='#26241f';
  ctx.fillRect(cx-half,top,Math.max(4,scale*w*60),cy-top);
  ctx.fillRect(cx+half-Math.max(4,scale*w*60),top,Math.max(4,scale*w*60),cy-top);
  const bh=Math.max(10,scale*w*210);
  const g=ctx.createLinearGradient(cx-half,0,cx+half,0);
  g.addColorStop(0,'#1c1a18');g.addColorStop(.5,'#3a332a');g.addColorStop(1,'#1c1a18');
  ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(cx-half,top-bh,half*2,bh,6);ctx.fill();
  ctx.strokeStyle='#ff8c1a';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#ffb347';ctx.font=`bold ${bh*.58}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('EMBER COVE GRAND PRIX',cx,top-bh/2);
  for(let i=0;i<10;i++){
    ctx.fillStyle=i%2?'#ffb347':'#26241f';
    const fx=cx-half+half*2*i/10;
    ctx.beginPath();ctx.moveTo(fx,top);ctx.lineTo(fx+half*.2,top);ctx.lineTo(fx+half*.1,top+bh*.7);ctx.closePath();ctx.fill();
  }
}

function drawSparks(ctx,player,x,y,w,time){
  const tier=driftTier(player.driftCharge);
  const color=tier>=0?DRIFT_TIERS[tier].color:'#d8cfc0';
  ctx.save();
  for(let i=0;i<16;i++){ // tyre smoke billowing off the rear wheels
    const side=i%2?1:-1, life=((time*1.6+i*.29)%1);
    const sx=x+side*w*.42-Math.sign(player.drift)*life*w*.62;
    const sy=y-w*.05-life*w*.2;
    ctx.fillStyle=`rgba(200,195,188,${.3*(1-life)})`;
    ctx.beginPath();ctx.ellipse(sx,sy,w*(.07+life*.15),w*(.045+life*.09),0,0,7);ctx.fill();
  }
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
  ctx.save();ctx.strokeStyle=`rgba(255,190,110,${.4*strength})`;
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
  const detail=w>42;
  if(spr.type==='fence'){
    // Chain-link fence panel on posts, amber top rail.
    const fh=w*.78,fw=w*1.5;
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(-fw/2,-3,fw,5);
    ctx.strokeStyle='rgba(190,190,198,.5)';ctx.lineWidth=Math.max(1,w*.012);
    if(detail){
      for(let i=-6;i<=6;i++){
        ctx.beginPath();ctx.moveTo(i*fw/12,0);ctx.lineTo(i*fw/12+fh*.5,-fh);ctx.stroke();
        ctx.beginPath();ctx.moveTo(i*fw/12,0);ctx.lineTo(i*fw/12-fh*.5,-fh);ctx.stroke();
      }
    }else{
      ctx.fillStyle='rgba(160,160,168,.28)';ctx.fillRect(-fw/2,-fh,fw,fh);
    }
    ctx.strokeStyle='#3a3a3e';ctx.lineWidth=Math.max(2,w*.035);
    ctx.beginPath();ctx.moveTo(-fw/2,0);ctx.lineTo(-fw/2,-fh);
    ctx.moveTo(fw/2,0);ctx.lineTo(fw/2,-fh);ctx.stroke();
    ctx.strokeStyle='#e07b1f';ctx.lineWidth=Math.max(2,w*.03);
    ctx.beginPath();ctx.moveTo(-fw/2,-fh);ctx.lineTo(fw/2,-fh);ctx.stroke();
  }else if(spr.type==='pole'){
    // Utility pole with crossarm, sagging wires, transformer can.
    ctx.strokeStyle='#2e2a26';ctx.lineWidth=Math.max(2,w*.07);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-w*1.9);ctx.stroke();
    ctx.lineWidth=Math.max(2,w*.05);
    ctx.beginPath();ctx.moveTo(-w*.55,-w*1.78);ctx.lineTo(w*.55,-w*1.78);
    ctx.moveTo(-w*.42,-w*1.58);ctx.lineTo(w*.42,-w*1.58);ctx.stroke();
    ctx.strokeStyle='rgba(15,14,14,.8)';ctx.lineWidth=Math.max(1,w*.016);
    for(const wy of[-1.78,-1.58]){
      ctx.beginPath();ctx.moveTo(-w*1.5,w*(wy+.12));
      ctx.quadraticCurveTo(0,w*(wy+.3),w*1.5,w*(wy+.12));ctx.stroke();
    }
    ctx.fillStyle='#4c4a46';ctx.beginPath();
    ctx.roundRect(w*.1,-w*1.52,w*.3,w*.42,w*.05);ctx.fill();
    ctx.fillStyle='#e07b1f';ctx.fillRect(w*.1,-w*1.52,w*.3,Math.max(2,w*.05));
  }else if(spr.type==='warehouse'){
    // Industrial warehouse: corrugated walls, roll-up door, graffiti tag.
    const bw=w*2.1,bh=w*1.25;
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-bw/2,-4,bw,7);
    const wg=ctx.createLinearGradient(0,-bh,0,0);
    wg.addColorStop(0,'#5d5850');wg.addColorStop(1,'#3c3935');
    ctx.fillStyle=wg;ctx.fillRect(-bw/2,-bh,bw,bh);
    ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=Math.max(1,w*.014);
    if(detail)for(let i=1;i<12;i++){
      ctx.beginPath();ctx.moveTo(-bw/2+i*bw/12,-bh);ctx.lineTo(-bw/2+i*bw/12,0);ctx.stroke();
    }
    ctx.fillStyle='#2c2a28'; // sawtooth roof
    ctx.beginPath();ctx.moveTo(-bw/2-6,-bh);
    for(let i=0;i<4;i++){
      ctx.lineTo(-bw/2+bw*(i+.5)/4,-bh-w*.22);ctx.lineTo(-bw/2+bw*(i+1)/4,-bh);
    }
    ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,160,60,.35)';
    for(let i=0;i<4;i++)ctx.fillRect(-bw/2+bw*i/4+6,-bh-w*.16,bw/8,w*.1);
    // Roll-up door with slats + hazard stripe.
    ctx.fillStyle='#6e6a62';ctx.fillRect(-bw*.16,-bh*.62,bw*.34,bh*.62);
    ctx.strokeStyle='rgba(0,0,0,.4)';
    if(detail)for(let i=1;i<6;i++){
      ctx.beginPath();ctx.moveTo(-bw*.16,-bh*.62+i*bh*.1);
      ctx.lineTo(bw*.18,-bh*.62+i*bh*.1);ctx.stroke();
    }
    for(let i=0;i<6;i++){
      ctx.fillStyle=i%2?'#e07b1f':'#1c1a18';
      ctx.beginPath();
      ctx.moveTo(-bw*.16+i*bw*.057,0);ctx.lineTo(-bw*.16+(i+1)*bw*.057,0);
      ctx.lineTo(-bw*.16+(i+1)*bw*.057-bw*.03,-bh*.09);
      ctx.lineTo(-bw*.16+i*bw*.057-bw*.03,-bh*.09);
      ctx.closePath();ctx.fill();
    }
    // Lit windows + graffiti swoosh.
    ctx.fillStyle='rgba(255,176,66,.9)';
    for(let i=0;i<4;i++)ctx.fillRect(-bw*.44+i*bw*.13,-bh*.88,bw*.08,bh*.16);
    ctx.strokeStyle='rgba(255,123,0,.9)';ctx.lineWidth=Math.max(2,w*.045);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(bw*.24,-bh*.3);
    ctx.quadraticCurveTo(bw*.36,-bh*.62,bw*.46,-bh*.34);ctx.stroke();
    ctx.strokeStyle='rgba(240,240,240,.75)';
    ctx.beginPath();ctx.moveTo(bw*.26,-bh*.22);
    ctx.quadraticCurveTo(bw*.37,-bh*.44,bw*.45,-bh*.24);ctx.stroke();
  }else if(spr.type==='board'){
    // Weathered billboard: steel frame, amber floodlights, spray-paint text.
    ctx.fillStyle='#33302c';
    ctx.fillRect(-w*.62,-w*.78,w*.1,w*.78);ctx.fillRect(w*.52,-w*.78,w*.1,w*.78);
    const bg=ctx.createLinearGradient(0,-w*1.62,0,-w*.72);
    bg.addColorStop(0,'#26241f');bg.addColorStop(1,'#171614');
    ctx.fillStyle=bg;
    ctx.beginPath();ctx.roundRect(-w*1.05,-w*1.62,w*2.1,w*.92,w*.06);ctx.fill();
    ctx.strokeStyle='#e07b1f';ctx.lineWidth=Math.max(2,w*.045);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=Math.max(1,w*.02);
    ctx.beginPath();ctx.roundRect(-w*.97,-w*1.54,w*1.94,w*.76,w*.04);ctx.stroke();
    ctx.save();ctx.translate(0,-w*1.16);ctx.rotate(-.025);
    ctx.font=`italic bold ${w*.44}px system-ui`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='rgba(255,123,0,.45)';ctx.fillText(spr.text,3,4);
    ctx.fillStyle='#ffb347';ctx.fillText(spr.text,0,0);
    ctx.restore();
    for(const fx of[-w*.7,0,w*.7]){ // floodlight glow from below
      const fg=ctx.createRadialGradient(fx,-w*.7,2,fx,-w*.7,w*.5);
      fg.addColorStop(0,'rgba(255,190,90,.5)');fg.addColorStop(1,'rgba(255,190,90,0)');
      ctx.fillStyle=fg;ctx.fillRect(fx-w*.5,-w*1.3,w,w*.75);
      ctx.fillStyle='#ffd9a0';ctx.beginPath();ctx.arc(fx,-w*.7,w*.045,0,7);ctx.fill();
    }
  }else if(spr.type==='cone'){
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,0,w*.44,w*.12,0,0,7);ctx.fill();
    ctx.fillStyle='#2c2a28';ctx.fillRect(-w*.42,-w*.07,w*.84,w*.07);
    const cg=ctx.createLinearGradient(-w*.4,0,w*.4,0);
    cg.addColorStop(0,'#c75b12');cg.addColorStop(.5,'#ff8c1a');cg.addColorStop(1,'#a34a0e');
    ctx.fillStyle=cg;ctx.beginPath();
    ctx.moveTo(0,-w*.88);ctx.lineTo(-w*.38,-w*.06);ctx.lineTo(w*.38,-w*.06);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f2ede4';
    ctx.beginPath();ctx.moveTo(-w*.24,-w*.44);ctx.lineTo(w*.24,-w*.44);
    ctx.lineTo(w*.3,-w*.26);ctx.lineTo(-w*.3,-w*.26);ctx.closePath();ctx.fill();
  }else if(spr.type==='tires'){
    // Stacked race tires, white-letter sidewalls.
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,0,w*.55,w*.14,0,0,7);ctx.fill();
    for(let i=0;i<3;i++){
      const ty=-w*.2-i*w*.34;
      ctx.fillStyle=i%2?'#1b1b1e':'#232327';
      ctx.beginPath();ctx.roundRect(-w*.48,ty-w*.17,w*.96,w*.34,w*.1);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=Math.max(1,w*.02);
      ctx.beginPath();ctx.roundRect(-w*.48,ty-w*.17,w*.96,w*.34,w*.1);ctx.stroke();
      ctx.fillStyle=i===1?'#ff8c1a':'#e8e3da';
      ctx.font=`bold ${w*.15}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';
      if(detail)ctx.fillText('EMBER',0,ty);
    }
  }else if(spr.type==='barrel'){
    const bg2=ctx.createLinearGradient(-w*.3,0,w*.3,0);
    bg2.addColorStop(0,'#7a3c14');bg2.addColorStop(.45,'#c75b12');bg2.addColorStop(1,'#5e2e0e');
    ctx.fillStyle=bg2;
    ctx.beginPath();ctx.roundRect(-w*.3,-w*.85,w*.6,w*.85,w*.07);ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.fillRect(-w*.3,-w*.62,w*.6,w*.07);ctx.fillRect(-w*.3,-w*.3,w*.6,w*.07);
    ctx.fillStyle='#f2ede4';ctx.font=`bold ${w*.3}px system-ui`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    if(detail)ctx.fillText('!',0,-w*.46);
  }else if(spr.type==='lamp'){
    // Sodium street lamp: bent pole, amber cone of light, dust in the beam.
    ctx.strokeStyle='#2c2c30';ctx.lineWidth=Math.max(2,w*.055);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-w*1.72);
    ctx.quadraticCurveTo(0,-w*1.86,w*.34,-w*1.84);ctx.stroke();
    ctx.fillStyle='#3a3a3e';
    ctx.beginPath();ctx.roundRect(w*.22,-w*1.92,w*.42,w*.13,w*.04);ctx.fill();
    const lg=ctx.createRadialGradient(w*.43,-w*1.8,2,w*.43,-w*1.8,w*1.05);
    lg.addColorStop(0,'rgba(255,190,90,.75)');lg.addColorStop(1,'rgba(255,150,50,0)');
    ctx.fillStyle=lg;
    ctx.beginPath();ctx.moveTo(w*.3,-w*1.8);ctx.lineTo(w*1.05,0);
    ctx.lineTo(-w*.25,0);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffd9a0';ctx.beginPath();ctx.arc(w*.43,-w*1.8,w*.07,0,7);ctx.fill();
  }else if(spr.type==='stand'){
    // Concrete bleachers behind fencing: crowd, banners, floodlight mast.
    ctx.fillStyle='rgba(0,0,0,.32)';ctx.fillRect(-w*1.15,-w*.1,w*2.35,w*.13);
    for(let r=0;r<4;r++){
      ctx.fillStyle=['#6e675c','#655e53','#5c554b','#524b42'][r];
      ctx.fillRect(-w*1.08,-w*(.32+r*.24),w*2.16,w*.24);
    }
    const cols=['#ffb347','#e8e3da','#8a8f98','#c75b12','#4c4a46','#d9d2c4'];
    for(let r=0;r<4;r++)for(let i=0;i<16;i++){
      if((i*7+r*13)%6===0)continue;
      const cx=-w*1.0+i*w*.133,cy=-w*(.44+r*.24);
      ctx.fillStyle=cols[(i+r*2)%6];
      ctx.beginPath();ctx.arc(cx,cy,w*.05,0,7);ctx.fill();
      ctx.fillRect(cx-w*.045,cy+w*.04,w*.09,w*.1);
    }
    // Graffiti banner strung across the front.
    ctx.fillStyle='#1c1a18';ctx.fillRect(-w*1.08,-w*.3,w*2.16,w*.2);
    ctx.font=`italic bold ${w*.15}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#ffb347';
    if(detail)ctx.fillText('EMBER COVE STREET GP',0,-w*.19);
    // Floodlight mast + police-style red/blue glow accents at the ends.
    ctx.strokeStyle='#2c2c30';ctx.lineWidth=Math.max(2,w*.04);
    ctx.beginPath();ctx.moveTo(w*1.18,0);ctx.lineTo(w*1.18,-w*1.7);ctx.stroke();
    ctx.fillStyle='#3a3a3e';ctx.fillRect(w*1.02,-w*1.82,w*.34,w*.14);
    ctx.fillStyle='#ffe2b0';
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(w*(1.08+i*.11),-w*1.75,w*.035,0,7);ctx.fill();}
    const blink=Math.sin(performance.now()*.006)>0;
    for(const [gx,col] of [[-w*1.14,blink?'255,60,40':'60,110,255'],
                           [w*1.14,blink?'60,110,255':'255,60,40']]){
      const pg=ctx.createRadialGradient(gx,-w*.52,2,gx,-w*.52,w*.42);
      pg.addColorStop(0,`rgba(${col},.55)`);pg.addColorStop(1,`rgba(${col},0)`);
      ctx.fillStyle=pg;ctx.fillRect(gx-w*.42,-w*.95,w*.84,w*.84);
    }
  }
  ctx.restore();
}
