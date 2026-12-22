// Ember Cove circuit as pseudo-3D road segments: curve + elevation per segment.
// The same segment list drives projection, physics, AI, items and the minimap.
export const SEG_LEN = 200;
export const ROAD_W = 2100;
export const RUMBLE = 3;

const easeInOut=(a,b,t)=>a+(b-a)*(-Math.cos(t*Math.PI)/2+.5);
const lastY=segs=>segs.length?segs[segs.length-1].p2.world.y:0;

function addSegment(segs,curve,y){
  const n=segs.length;
  segs.push({
    index:n,curve,
    p1:{world:{y:lastY(segs),z:n*SEG_LEN},camera:{},screen:{}},
    p2:{world:{y,z:(n+1)*SEG_LEN},camera:{},screen:{}},
    sprites:[],cars:[],item:null,pad:false,
    color:Math.floor(n/RUMBLE)%2,
  });
}
function addRoad(segs,enter,hold,leave,curve,dy){
  const startY=lastY(segs), endY=startY+dy*SEG_LEN, total=enter+hold+leave;
  for(let n=0;n<enter;n++)addSegment(segs,easeInOut(0,curve,n/enter),easeInOut(startY,endY,n/total));
  for(let n=0;n<hold;n++)addSegment(segs,curve,easeInOut(startY,endY,(enter+n)/total));
  for(let n=0;n<leave;n++)addSegment(segs,easeInOut(curve,0,n/leave),easeInOut(startY,endY,(enter+hold+n)/total));
}

export function buildTrack(){
  const segs=[];
  addRoad(segs,25,25,25,0,0);          // start straight under the arch
  addRoad(segs,30,30,30,2,18);         // climbing right sweeper
  addRoad(segs,30,30,30,-3,10);        // cove hairpin left
  addRoad(segs,25,25,25,0,-24);        // drop toward the water
  addRoad(segs,35,35,35,4,14);         // cliff S, first half
  addRoad(segs,35,35,35,-4,6);         // cliff S, second half
  addRoad(segs,30,30,30,2,-18);        // downhill esses
  addRoad(segs,25,25,25,0,8);          // item straight
  addRoad(segs,40,40,40,-2,-14);       // long final bend home
  addRoad(segs,20,20,20,0,0);
  // Close the loop smoothly back to y=0.
  const dy=-lastY(segs)/SEG_LEN;
  addRoad(segs,15,15,15,1,dy);
  decorate(segs);
  return segs;
}

function decorate(segs){
  // Roadside scenery, street-racing district: chain-link fences, warehouses,
  // graffiti billboards, tire stacks, barrels, sodium lamps, bleachers.
  for(let i=0;i<segs.length;i++){
    const s=segs[i];
    if(i%3===0)s.sprites.push({type:'fence',offset:-1.85,scale:1});
    if(i%3===1)s.sprites.push({type:'fence',offset:1.85,scale:1});
    if(i%11===0)s.sprites.push({type:'pole',offset:-2.5-(i%3)*.4,scale:1.25});
    if(i%13===6)s.sprites.push({type:'warehouse',offset:3.6+(i%4)*.35,scale:1.7});
    if(i%17===9)s.sprites.push({type:'warehouse',offset:-3.7,scale:1.55});
    if(i%23===10)s.sprites.push({type:'board',offset:i%46<23?-3.2:3.2,scale:1.55,text:['WANTED','HEAT 5','EMBER COVE','DRIFT!','STREET GP'][Math.floor(i/23)%5]});
    if(i%5===2)s.sprites.push({type:'cone',offset:(i%10<5?-1.3:1.3),scale:.55});
    if(i%8===4)s.sprites.push({type:'tires',offset:(i%16<8?-1.55:1.55),scale:.8});
    if(i%19===7)s.sprites.push({type:'barrel',offset:(i%38<19?1.6:-1.6),scale:.75});
    if(i%16===8)s.sprites.push({type:'lamp',offset:-2.05,scale:1.15});
    if(i%16===0)s.sprites.push({type:'lamp',offset:2.05,scale:1.15});
    if(i>4&&i<44&&i%4===0)s.sprites.push({type:'stand',offset:-3.6,scale:1.9});
    if(i>4&&i<44&&i%4===2)s.sprites.push({type:'stand',offset:3.6,scale:1.9});
  }
  // Item box rows across the road.
  for(const at of [95,205,315,425,520]){
    const s=segs[at%segs.length];
    s.itemRow=[-0.55,0,0.55].map(x=>({x,active:true,timer:0}));
  }
  // Lap-3 Tide Gate: boost pads appear on the flooded shortcut channel.
  for(let i=640;i<692;i+=6)segs[i%segs.length].pad=true;
}

export const trackLength=segs=>segs.length*SEG_LEN;
export function findSegment(segs,z){
  return segs[Math.floor(z/SEG_LEN)%segs.length];
}

// Integrate heading from segment curves once: a believable minimap outline.
export function minimapPoints(segs){
  let x=0,y=0,heading=-Math.PI/2;const pts=[];
  for(const s of segs){
    heading+=s.curve*0.0008;
    x+=Math.cos(heading)*10;y+=Math.sin(heading)*10;
    pts.push({x,y});
  }
  // Distribute the closure error so the outline is a true loop, not a scribble.
  const end=pts[pts.length-1];
  pts.forEach((p,i)=>{p.x-=end.x*i/pts.length;p.y-=end.y*i/pts.length;});
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  return pts.map(p=>({x:(p.x-minX)/(maxX-minX||1),y:(p.y-minY)/(maxY-minY||1)}));
}
