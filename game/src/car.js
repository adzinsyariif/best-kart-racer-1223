// Street coupe rear view, chase-cam: enclosed cabin, trunk, GT wing.
// Generic silhouette, original liveries — no brand marks anywhere.
import { RACERS } from './physics.js';

// Body paint per racer: player matte black, rivals deep street colours.
const PAINT = [
  { body:'#17181a', hi:'#3a3d42', stripe:'#ff7b00' }, // YOU
  { body:'#123a52', hi:'#2b6a8f', stripe:'#e8e3da' }, // MIRA
  { body:'#8a3c08', hi:'#c75b12', stripe:'#17181a' }, // SOL
  { body:'#0d4a3a', hi:'#1d7a5f', stripe:'#ffd166' }, // PIP
  { body:'#3d1a63', hi:'#6a34a8', stripe:'#e8e3da' }, // NOVA
  { body:'#8a6a08', hi:'#c79a12', stripe:'#17181a' }, // BRIO
  { body:'#6e1030', hi:'#a4133c', stripe:'#ffb3c8' }, // WREN
  { body:'#16305e', hi:'#2c5aa8', stripe:'#ff8c1a' }, // KODA
];

export function drawStreetCarRear(ctx,k,x,y,w,time,isPlayer){
  const r=RACERS[k.id], paint=PAINT[k.id], h=w*.56;
  const detail=w>64;
  ctx.save();ctx.translate(x,y);
  // Amber underglow + contact shadow.
  const ug=ctx.createRadialGradient(0,-h*.05,4,0,-h*.05,w*.6);
  ug.addColorStop(0,isPlayer?'rgba(255,140,0,.5)':'rgba(255,140,0,.26)');
  ug.addColorStop(1,'rgba(255,120,0,0)');
  ctx.fillStyle=ug;
  ctx.beginPath();ctx.ellipse(0,-h*.03,w*.6,w*.14,0,0,7);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.55)';
  ctx.beginPath();ctx.ellipse(0,0,w*.52,w*.085,0,0,7);ctx.fill();
  ctx.rotate(k.angle*.3);
  // Boost flames from all four exhaust tips.
  if(k.boost>0){
    for(const fx of[-w*.37,-w*.27,w*.27,w*.37]){
      const fl=w*(.3+Math.sin(time*48+fx*9)*.09);
      const g=ctx.createLinearGradient(0,-h*.1,0,-h*.1+fl);
      g.addColorStop(0,'#cfe8ff');g.addColorStop(.35,'#ffb347');
      g.addColorStop(.7,'#ff7b00');g.addColorStop(1,'rgba(200,40,10,0)');
      ctx.fillStyle=g;ctx.beginPath();
      ctx.moveTo(fx-w*.04,-h*.12);ctx.lineTo(fx,-h*.12+fl);ctx.lineTo(fx+w*.04,-h*.12);
      ctx.closePath();ctx.fill();
    }
  }
  // Rear tires tucked under the fenders: only the outer shoulder shows.
  for(const side of[-1,1]){
    const tx=side*w*.43-w*.1;
    const tg=ctx.createLinearGradient(tx,0,tx+w*.2,0);
    tg.addColorStop(0,'#0a0a0c');tg.addColorStop(.55,'#232327');tg.addColorStop(1,'#0a0a0c');
    ctx.fillStyle=tg;
    ctx.beginPath();ctx.roundRect(tx,-h*.46,w*.2,h*.46,w*.05);ctx.fill();
    if(detail){ // tread chevrons + rim lip peeking at the outer edge
      ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=Math.max(1,w*.011);
      for(let i=0;i<3;i++){
        const ty=-h*.4+i*h*.14;
        ctx.beginPath();ctx.moveTo(tx+w*.03,ty);ctx.lineTo(tx+w*.1,ty+h*.045);
        ctx.lineTo(tx+w*.17,ty);ctx.stroke();
      }
      const rx=side*w*.475,ry=-h*.23,rr=w*.062;
      ctx.fillStyle='#101012';ctx.beginPath();ctx.arc(rx,ry,rr,0,7);ctx.fill();
      ctx.strokeStyle=paint.stripe;ctx.lineWidth=Math.max(1.5,w*.014);
      ctx.beginPath();ctx.arc(rx,ry,rr*.9,0,7);ctx.stroke();
      ctx.strokeStyle='#c8c8ce';ctx.lineWidth=Math.max(1.5,w*.017);
      for(let i=0;i<5;i++){
        const a=i/5*Math.PI*2+(k.speed>400?time*k.speed*.004:0);
        ctx.beginPath();ctx.moveTo(rx,ry);
        ctx.lineTo(rx+Math.cos(a)*rr*.78,ry+Math.sin(a)*rr*.78);ctx.stroke();
      }
    }
  }
  // Lower body: wide haunches flowing into the rear bumper.
  const bg=ctx.createLinearGradient(0,-h*.78,0,-h*.06);
  bg.addColorStop(0,paint.hi);bg.addColorStop(.42,paint.body);bg.addColorStop(1,'#0c0c0e');
  ctx.fillStyle=bg;
  ctx.beginPath();
  ctx.moveTo(-w*.47,-h*.13);
  ctx.quadraticCurveTo(-w*.52,-h*.42,-w*.47,-h*.6);   // left haunch
  ctx.quadraticCurveTo(-w*.44,-h*.72,-w*.36,-h*.75);  // shoulder
  ctx.lineTo(w*.36,-h*.75);                            // trunk edge
  ctx.quadraticCurveTo(w*.44,-h*.72,w*.47,-h*.6);
  ctx.quadraticCurveTo(w*.52,-h*.42,w*.47,-h*.13);
  ctx.quadraticCurveTo(0,-h*.04,-w*.47,-h*.13);
  ctx.closePath();ctx.fill();
  // Haunch highlight + amber rim light, panel crease lines.
  ctx.fillStyle='rgba(255,255,255,.13)';
  ctx.beginPath();ctx.ellipse(-w*.36,-h*.56,w*.11,h*.1,-.5,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,160,60,.8)';ctx.lineWidth=Math.max(1.5,w*.013);
  ctx.beginPath();ctx.moveTo(w*.47,-h*.18);
  ctx.quadraticCurveTo(w*.51,-h*.42,w*.45,-h*.6);ctx.stroke();
  if(detail){
    ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=Math.max(1,w*.009);
    for(const side of[-1,1]){
      ctx.beginPath();ctx.moveTo(side*w*.4,-h*.68);
      ctx.quadraticCurveTo(side*w*.46,-h*.45,side*w*.42,-h*.2);ctx.stroke();
    }
  }
  // Cabin: roof, pillars, tinted rear window. No driver, no helmet.
  const cg=ctx.createLinearGradient(0,-h*1.3,0,-h*.7);
  cg.addColorStop(0,paint.hi);cg.addColorStop(.55,paint.body);cg.addColorStop(1,'#101012');
  ctx.fillStyle=cg;
  ctx.beginPath();
  ctx.moveTo(-w*.35,-h*.72);
  ctx.quadraticCurveTo(-w*.33,-h*1.02,-w*.25,-h*1.2); // left pillar
  ctx.quadraticCurveTo(0,-h*1.3,w*.25,-h*1.2);        // roof crown
  ctx.quadraticCurveTo(w*.33,-h*1.02,w*.35,-h*.72);   // right pillar
  ctx.closePath();ctx.fill();
  // Rear window: dark tint, amber sky reflection, defroster lines.
  const wg2=ctx.createLinearGradient(0,-h*1.2,0,-h*.76);
  wg2.addColorStop(0,'#3a2c1c');wg2.addColorStop(.4,'#141a24');wg2.addColorStop(1,'#0a0e14');
  ctx.fillStyle=wg2;
  ctx.beginPath();
  ctx.moveTo(-w*.29,-h*.78);
  ctx.quadraticCurveTo(-w*.27,-h*1.0,-w*.2,-h*1.14);
  ctx.quadraticCurveTo(0,-h*1.21,w*.2,-h*1.14);
  ctx.quadraticCurveTo(w*.27,-h*1.0,w*.29,-h*.78);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,170,80,.34)';
  ctx.beginPath();ctx.ellipse(-w*.1,-h*1.05,w*.13,h*.07,-.35,0,7);ctx.fill();
  if(detail){
    ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=Math.max(1,w*.008);
    for(let i=0;i<3;i++){
      const ly=-h*(.86+i*.1);
      ctx.beginPath();ctx.moveTo(-w*.26,ly);ctx.lineTo(w*.26,ly);ctx.stroke();
    }
    // Side mirrors on stalks.
    for(const side of[-1,1]){
      ctx.fillStyle=paint.body;
      ctx.beginPath();ctx.roundRect(side*w*.4-w*.045,-h*.98,w*.09,h*.11,w*.03);ctx.fill();
      ctx.fillStyle='rgba(180,210,235,.75)';
      ctx.fillRect(side*w*.4-w*.03,-h*.955,w*.06,h*.06);
    }
  }
  // Twin stripes over roof and trunk (paint, so they skip the glass).
  ctx.fillStyle=paint.stripe;
  for(const sx of[-w*.115,w*.025]){
    ctx.beginPath(); // roof run
    ctx.moveTo(sx,-h*1.265);ctx.lineTo(sx+w*.08,-h*1.265);
    ctx.lineTo(sx+w*.09,-h*1.16);ctx.lineTo(sx-w*.01,-h*1.16);
    ctx.closePath();ctx.fill();
    ctx.beginPath(); // trunk run
    ctx.moveTo(sx-w*.01,-h*.76);ctx.lineTo(sx+w*.09,-h*.76);
    ctx.lineTo(sx+w*.1,-h*.6);ctx.lineTo(sx-w*.02,-h*.6);
    ctx.closePath();ctx.fill();
  }
  // GT wing on struts above the trunk, below the roofline.
  ctx.fillStyle='#101012';
  ctx.fillRect(-w*.26,-h*1.0,w*.045,h*.26);ctx.fillRect(w*.215,-h*1.0,w*.045,h*.26);
  const wg=ctx.createLinearGradient(-w*.5,0,w*.5,0);
  wg.addColorStop(0,'#232327');wg.addColorStop(.5,'#3d3d42');wg.addColorStop(1,'#17171a');
  ctx.fillStyle=wg;
  ctx.beginPath();ctx.roundRect(-w*.5,-h*1.1,w,h*.11,w*.035);ctx.fill();
  ctx.fillStyle=paint.stripe;ctx.fillRect(-w*.5,-h*1.005,w,Math.max(2,h*.028));
  for(const side of[-1,1]){
    ctx.fillStyle='#121214';
    ctx.beginPath();ctx.roundRect(side*w*.5-w*.032,-h*1.17,w*.064,h*.22,w*.018);ctx.fill();
    ctx.fillStyle=paint.stripe;
    ctx.fillRect(side*w*.5-w*.032,-h*1.17,w*.064,Math.max(2,h*.035));
  }
  if(detail&&w>110){
    ctx.fillStyle='rgba(255,255,255,.92)';
    ctx.font=`bold ${h*.1}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(isPlayer?'EMBER':r.name,-w*.32,-h*1.045);
    if(isPlayer)ctx.fillText('COVE',w*.32,-h*1.045);
  }
  // Full-width LED taillight bar with glow, segmented lenses.
  ctx.fillStyle='rgba(255,45,30,.32)';
  ctx.beginPath();ctx.roundRect(-w*.42,-h*.6,w*.84,Math.max(6,h*.13),5);ctx.fill();
  ctx.fillStyle='#ff2d1e';
  ctx.beginPath();ctx.roundRect(-w*.41,-h*.565,w*.82,Math.max(3,h*.06),3);ctx.fill();
  if(detail){
    ctx.fillStyle='rgba(60,0,0,.55)';
    for(let i=1;i<8;i++)ctx.fillRect(-w*.41+i*w*.1025,-h*.565,Math.max(1.5,w*.01),h*.06);
    ctx.fillStyle='rgba(255,255,255,.85)';
    ctx.beginPath();ctx.roundRect(-w*.4,-h*.555,w*.8,Math.max(1.5,h*.018),2);ctx.fill();
  }
  // License plate + bumper vents.
  if(detail){
    ctx.fillStyle='#e8e3da';
    ctx.beginPath();ctx.roundRect(-w*.11,-h*.47,w*.22,h*.15,w*.02);ctx.fill();
    ctx.strokeStyle='#8a8578';ctx.lineWidth=Math.max(1,w*.009);ctx.stroke();
    ctx.fillStyle='#1c1a18';ctx.font=`bold ${h*.105}px system-ui`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(isPlayer?'HEAT-5':'EC-'+(k.id+1),0,-h*.395);
    ctx.fillStyle='rgba(0,0,0,.55)';
    for(const side of[-1,1])
      ctx.beginPath(),ctx.roundRect(side*w*.36-w*.07,-h*.46,w*.14,h*.1,w*.025),ctx.fill();
  }
  // Diffuser with fins + quad chrome exhausts.
  ctx.fillStyle='#0a0a0c';
  ctx.beginPath();ctx.roundRect(-w*.4,-h*.19,w*.8,h*.13,w*.03);ctx.fill();
  if(detail){
    ctx.fillStyle='#2e2e33';
    for(let i=0;i<6;i++)ctx.fillRect(-w*.17+i*w*.068,-h*.185,w*.024,h*.11);
  }
  for(const ex of[-w*.37,-w*.27,w*.27,w*.37]){
    const eg=ctx.createRadialGradient(ex,-h*.125,1,ex,-h*.125,w*.045);
    eg.addColorStop(0,'#ffd9a0');eg.addColorStop(.55,'#9a9aa2');eg.addColorStop(1,'#2c2c30');
    ctx.fillStyle=eg;ctx.beginPath();ctx.arc(ex,-h*.125,w*.04,0,7);ctx.fill();
    ctx.fillStyle='#080808';ctx.beginPath();ctx.arc(ex,-h*.125,w*.024,0,7);ctx.fill();
  }
  if(k.shield>0){ // amber energy shell, street-tech not bubble
    ctx.strokeStyle='rgba(255,170,60,.95)';ctx.lineWidth=Math.max(2,w*.018);
    ctx.fillStyle='rgba(255,150,50,.12)';
    ctx.beginPath();ctx.ellipse(0,-h*.58,w*.55,h*.7,0,0,7);ctx.fill();ctx.stroke();
  }
  if(k.spin>0){
    ctx.fillStyle='#ffb347';ctx.font=`bold ${w*.14}px system-ui`;
    ctx.textAlign='center';
    ctx.fillText('✦ ✦ ✦',0,-h*1.44+Math.sin(time*16)*3);
  }
  ctx.restore();
  if(!isPlayer&&w>46){
    ctx.save();ctx.translate(x,y-h*1.5);
    ctx.font=`bold ${Math.max(11,w*.11)}px system-ui`;ctx.textAlign='center';
    ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.78)';
    ctx.strokeText(r.name,0,0);ctx.fillStyle='#ffd9a0';ctx.fillText(r.name,0,0);
    ctx.restore();
  }
}

// Small rear-view coupe for the podium screen.
export function drawCarMini(ctx,k,x,y,w){
  const paint=PAINT[k.id],h=w*.56;
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(0,0,0,.4)';
  ctx.beginPath();ctx.ellipse(0,0,w*.52,w*.09,0,0,7);ctx.fill();
  for(const side of[-1,1]){ // rear tires
    ctx.fillStyle='#0c0c0e';
    ctx.beginPath();ctx.roundRect(side*w*.43-w*.09,-h*.42,w*.18,h*.42,w*.05);ctx.fill();
  }
  const bg=ctx.createLinearGradient(0,-h*.75,0,0);
  bg.addColorStop(0,paint.hi);bg.addColorStop(.5,paint.body);bg.addColorStop(1,'#0c0c0e');
  ctx.fillStyle=bg;
  ctx.beginPath();
  ctx.moveTo(-w*.47,-h*.12);
  ctx.quadraticCurveTo(-w*.52,-h*.45,-w*.44,-h*.66);
  ctx.lineTo(w*.44,-h*.66);
  ctx.quadraticCurveTo(w*.52,-h*.45,w*.47,-h*.12);
  ctx.quadraticCurveTo(0,-h*.03,-w*.47,-h*.12);
  ctx.closePath();ctx.fill();
  ctx.fillStyle=paint.body; // cabin
  ctx.beginPath();
  ctx.moveTo(-w*.34,-h*.64);
  ctx.quadraticCurveTo(-w*.32,-h*1.02,-w*.23,-h*1.18);
  ctx.quadraticCurveTo(0,-h*1.27,w*.23,-h*1.18);
  ctx.quadraticCurveTo(w*.32,-h*1.02,w*.34,-h*.64);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#10161f'; // rear glass
  ctx.beginPath();
  ctx.moveTo(-w*.27,-h*.7);
  ctx.quadraticCurveTo(-w*.25,-h*.98,-w*.18,-h*1.1);
  ctx.quadraticCurveTo(0,-h*1.16,w*.18,-h*1.1);
  ctx.quadraticCurveTo(w*.25,-h*.98,w*.27,-h*.7);
  ctx.closePath();ctx.fill();
  ctx.fillStyle=paint.stripe; // roof + trunk stripes
  ctx.fillRect(-w*.11,-h*1.24,w*.07,h*.1);ctx.fillRect(w*.04,-h*1.24,w*.07,h*.1);
  ctx.fillRect(-w*.11,-h*.66,w*.07,h*.12);ctx.fillRect(w*.04,-h*.66,w*.07,h*.12);
  ctx.fillStyle='#141416'; // GT wing on struts
  ctx.fillRect(-w*.24,-h*.86,w*.04,h*.2);ctx.fillRect(w*.2,-h*.86,w*.04,h*.2);
  ctx.beginPath();ctx.roundRect(-w*.49,-h*.96,w*.98,h*.1,w*.03);ctx.fill();
  ctx.fillStyle=paint.stripe;ctx.fillRect(-w*.49,-h*.875,w*.98,Math.max(2,h*.03));
  ctx.fillStyle='#ff2d1e'; // LED tail bar
  ctx.beginPath();ctx.roundRect(-w*.4,-h*.5,w*.8,Math.max(3,h*.07),3);ctx.fill();
  ctx.fillStyle='#e8e3da'; // plate
  ctx.beginPath();ctx.roundRect(-w*.1,-h*.38,w*.2,h*.14,w*.02);ctx.fill();
  for(const ex of[-w*.34,-w*.25,w*.25,w*.34]){ // quad exhausts
    ctx.fillStyle='#9a9aa2';ctx.beginPath();ctx.arc(ex,-h*.12,w*.035,0,7);ctx.fill();
    ctx.fillStyle='#080808';ctx.beginPath();ctx.arc(ex,-h*.12,w*.02,0,7);ctx.fill();
  }
  ctx.restore();
}
