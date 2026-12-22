// Rival AI: racing-line wobble, curve braking, gentle rubber-banding, items.
import { MAX_SPEED, advance } from './physics.js';
import { findSegment } from './track.js';

export function stepAI(k,dt,segs,playerProgress,trackLen,time,events){
  if(k.spin>0){
    k.spin-=dt;k.angle+=dt*13;
    k.speed=Math.max(0,k.speed-MAX_SPEED*dt*1.3);
    advance(k,dt,trackLen);return;
  }
  const seg=findSegment(segs,k.z);
  const ahead=findSegment(segs,(k.z+SEG_LOOKAHEAD)%trackLen);
  // Rubber-band keeps the pack honest without teleporting anyone.
  const gap=(playerProgress-k.progress)/trackLen;
  const band=Math.max(-.06,Math.min(.09,gap*.35));
  const curveBrake=1-Math.min(.34,Math.abs(ahead.curve)*.075);
  const target=MAX_SPEED*k.skill*(1+band)*curveBrake*(k.boost>0?1.35:1);
  k.speed+=(target-k.speed)*Math.min(1,dt*(k.speed<target?.5:1.6));
  const line=Math.sin(time*.35+k.wobble)*.48-Math.sign(seg.curve)*Math.min(.4,Math.abs(seg.curve)*.1);
  k.x+=(line-k.x)*Math.min(1,dt*1.4);
  k.angle=(line-k.x)*.5;
  k.drift=Math.abs(seg.curve)>2.4?Math.sign(seg.curve)*.7:0;
  k.boost=Math.max(0,k.boost-dt);
  k.shield=Math.max(0,k.shield-dt);
  // Occasional item use so shields/boosts/pods show up in the pack.
  if(k.item&&Math.random()<dt*.22){
    events.push({type:'ai-item',kart:k,item:k.item});
    k.item=null;
  }
  advance(k,dt,trackLen);
}
const SEG_LOOKAHEAD=2600;
