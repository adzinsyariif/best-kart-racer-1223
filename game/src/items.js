// Items: Ember Boost, Street Shield, Spike Pod — original names and art.
export const ITEMS = {
  boost:  {label:'EMBER BOOST',   icon:'🔥', color:'#fb8500'},
  shield: {label:'STREET SHIELD', icon:'🛡️', color:'#ffb347'},
  pod:    {label:'SPIKE POD',     icon:'⚙️', color:'#e8e3da'},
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
  g.addColorStop(0,'#3a332a');g.addColorStop(.5,'#171614');g.addColorStop(1,'#2c2418');
  ctx.fillStyle=g;ctx.strokeStyle='#ff8c1a';ctx.lineWidth=Math.max(2,w*.07);
  ctx.beginPath();ctx.roundRect(-w/2,-w/2,w,w,w*.12);ctx.fill();ctx.stroke();
  ctx.strokeStyle='rgba(255,179,71,.8)';ctx.lineWidth=Math.max(1.5,w*.045);
  ctx.beginPath();ctx.roundRect(-w*.38,-w*.38,w*.76,w*.76,w*.08);ctx.stroke();
  ctx.fillStyle='#ffb347';ctx.font=`bold ${w*.72}px system-ui`;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',0,w*.04);
  ctx.restore();
}

export function drawPod(ctx,x,y,w,time){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(0,0,0,.3)';
  ctx.beginPath();ctx.ellipse(0,w*.34,w*.52,w*.16,0,0,7);ctx.fill();
  ctx.fillStyle='#26262a';ctx.beginPath();ctx.arc(0,0,w*.48,0,7);ctx.fill();
  ctx.strokeStyle='#c8c8ce';ctx.lineWidth=Math.max(2,w*.08);
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2+time*1.4;
    ctx.beginPath();ctx.moveTo(Math.cos(a)*w*.4,Math.sin(a)*w*.4);
    ctx.lineTo(Math.cos(a)*w*.68,Math.sin(a)*w*.68);ctx.stroke();
  }
  ctx.fillStyle='#ff7b00';ctx.beginPath();ctx.arc(0,-w*.14,w*.17,0,7);ctx.fill();
  ctx.restore();
}
