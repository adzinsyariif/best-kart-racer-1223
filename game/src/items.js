// Items: Ember Boost, Bubble Shield, Prickle Pod — original names and art.
export const ITEMS = {
  boost:  {label:'EMBER BOOST',   icon:'🔥', color:'#fb8500'},
  shield: {label:'BUBBLE SHIELD', icon:'🫧', color:'#48cae4'},
  pod:    {label:'PRICKLE POD',   icon:'🌵', color:'#06d6a0'},
};

// Position-weighted roulette: leaders defend, trailers get speed.
export function rollItem(place,total,rng=Math.random){
  const r=rng();
  if(place<=2)return r<.5?'shield':r<.85?'pod':'boost';
  if(place>=total-1)return r<.72?'boost':r<.9?'shield':'pod';
  return ['boost','shield','pod'][Math.floor(r*3)];
}

export function drawItemBox(ctx,x,y,w,time,phase=0){
  const bob=Math.sin(time*4+phase)*w*.06;
  ctx.save();ctx.translate(x,y+bob);
  ctx.fillStyle='rgba(0,0,0,.28)';
  ctx.beginPath();ctx.ellipse(0,w*.62-bob,w*.5,w*.14,0,0,7);ctx.fill();
  ctx.rotate(Math.sin(time*3+phase)*.16);
  const g=ctx.createLinearGradient(-w/2,-w/2,w/2,w/2);
  g.addColorStop(0,'#ff70a6');g.addColorStop(.5,'#ffd670');g.addColorStop(1,'#70d6ff');
  ctx.fillStyle=g;ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,w*.07);
  ctx.beginPath();ctx.roundRect(-w/2,-w/2,w,w,w*.22);ctx.fill();ctx.stroke();
  ctx.fillStyle='#5a189a';ctx.font=`bold ${w*.72}px system-ui`;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',0,w*.04);
  ctx.restore();
}

export function drawPod(ctx,x,y,w,time){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(0,0,0,.3)';
  ctx.beginPath();ctx.ellipse(0,w*.34,w*.52,w*.16,0,0,7);ctx.fill();
  ctx.fillStyle='#2d6a4f';ctx.beginPath();ctx.arc(0,0,w*.48,0,7);ctx.fill();
  ctx.strokeStyle='#b7e4c7';ctx.lineWidth=Math.max(2,w*.08);
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2+time*1.4;
    ctx.beginPath();ctx.moveTo(Math.cos(a)*w*.4,Math.sin(a)*w*.4);
    ctx.lineTo(Math.cos(a)*w*.68,Math.sin(a)*w*.68);ctx.stroke();
  }
  ctx.fillStyle='#ff5d8f';ctx.beginPath();ctx.arc(0,-w*.14,w*.17,0,7);ctx.fill();
  ctx.restore();
}
