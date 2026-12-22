// Kart physics in track space: z along the circuit, x lateral (-1..1 = road).
export const MAX_SPEED = 11800;
export const RACERS = [
  {name:'YOU',  color:'#e63946',dark:'#9d0208',helmet:'#ffd166'},
  {name:'MIRA', color:'#118ab2',dark:'#073b4c',helmet:'#ffffff'},
  {name:'SOL',  color:'#fb8500',dark:'#9a4a00',helmet:'#073b4c'},
  {name:'PIP',  color:'#06d6a0',dark:'#046c4e',helmet:'#e63946'},
  {name:'NOVA', color:'#8338ec',dark:'#4a189a',helmet:'#ffd166'},
  {name:'BRIO', color:'#ffbe0b',dark:'#9a7200',helmet:'#118ab2'},
  {name:'WREN', color:'#ff5d8f',dark:'#a4133c',helmet:'#ffffff'},
  {name:'KODA', color:'#3a86ff',dark:'#1d3557',helmet:'#fb8500'},
];

export function makeKart(id,z,x){
  return {id,z,x,speed:0,angle:0,drift:0,driftCharge:0,boost:0,shield:0,
          spin:0,item:null,lap:1,progress:z,finished:false,finishTime:0,
          skill:.9+((id*37)%10)/55, wobble:id*1.7};
}

// Drift tiers: charge while sliding, release for a boost of that tier.
export const DRIFT_TIERS=[
  {at:.35,color:'#48cae4',name:'BLUE',  boost:.9},
  {at:.75,color:'#fb8500',name:'ORANGE',boost:1.5},
  {at:1.15,color:'#c77dff',name:'VIOLET',boost:2.3},
];
export function driftTier(charge){
  let tier=-1;
  DRIFT_TIERS.forEach((t,i)=>{if(charge>=t.at)tier=i;});
  return tier;
}

export function stepPlayer(k,dt,input,curve,trackLen){
  const offRoad=Math.abs(k.x)>1.05;
  const top=MAX_SPEED*(k.boost>0?1.42:offRoad?.42:1);
  if(k.spin>0){k.spin-=dt;k.speed=Math.max(0,k.speed-MAX_SPEED*dt*1.4);k.angle+=dt*14;}
  else{
    if(input.up)k.speed+=MAX_SPEED*dt*.55;
    else k.speed-=MAX_SPEED*dt*.28;
    if(input.down)k.speed-=MAX_SPEED*dt*1.15;
    k.speed=Math.max(0,Math.min(top,k.speed));
    const steer=(input.left?-1:0)+(input.right?1:0);
    const speedRatio=k.speed/MAX_SPEED;
    const wantDrift=input.drift&&steer!==0&&speedRatio>.42;
    if(wantDrift){
      k.drift+= (steer-k.drift)*Math.min(1,dt*7);
      k.driftCharge+=dt*(0.75+Math.abs(curve)*.12);
      k.speed-=MAX_SPEED*dt*.045;
    }else{
      if(k.driftCharge>0){
        const tier=driftTier(k.driftCharge);
        if(tier>=0)k.boost=Math.max(k.boost,DRIFT_TIERS[tier].boost);
        k.driftCharge=0;
      }
      k.drift+=(0-k.drift)*Math.min(1,dt*8);
    }
    k.x+=steer*dt*(1.55+Math.abs(k.drift)*1.15)*Math.min(1,speedRatio*1.6);
    k.angle=k.drift*.62+steer*.12;
  }
  k.x-=curve*speedRatioOf(k)*dt*.31; // centrifugal push
  k.x=Math.max(-2.4,Math.min(2.4,k.x));
  k.boost=Math.max(0,k.boost-dt);
  k.shield=Math.max(0,k.shield-dt);
  advance(k,dt,trackLen);
}
const speedRatioOf=k=>k.speed/MAX_SPEED;

export function advance(k,dt,trackLen){
  const before=k.z;
  k.z=(k.z+k.speed*dt)%trackLen;
  if(k.z<before&&k.speed>0){k.lap++; }
  k.progress=(k.lap-1)*trackLen+k.z;
}
