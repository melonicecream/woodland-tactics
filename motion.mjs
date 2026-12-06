// Independent renderer for game events. Time parameters from an observed public release asset,
// normalized paths are a clean-room approximation, not Android runtime parity proof.
export const TIMING=Object.freeze({
 pre:200, windup:200, release:100, returnMs:70, rotation:15, projectile:400,
 damageHold:700, puff:300, move:400, quickMove:50, push:200, summon:500,
 highlight:100, cardIntro:100, fumble:1000, throwMs:420, throwSpin:-510, throwHeight:1.5, throwDestination:Object.freeze([.35,-.8])
});
const anchor=(side,index)=>{
 const i=Math.max(0,Math.min(4,index)),w=.487,gap=.003,slot=(w-gap*4)/5;
 return (side===0?.008+.487:.5065)+(side===0?-1:1)*(i*(slot+gap)+slot/2);
};
const timeFor=Object.freeze({
 intro:480, anticipation:TIMING.pre, windup:TIMING.windup, release:TIMING.release,
 impact:TIMING.returnMs, damageHold:TIMING.damageHold, projectile:TIMING.projectile,
 abilityImpact:TIMING.highlight, dashWindup:TIMING.windup, dashRelease:TIMING.release, dashImpact:TIMING.returnMs, faint:TIMING.throwMs+TIMING.puff, advance:TIMING.move,
 summon:TIMING.summon, support:TIMING.highlight, shield:TIMING.highlight,
 finish:640, legacy:370
});
const knockoutTracks=(m)=>m.knockouts||(m.unit?[{unit:m.unit,pos:m.pos}]:[]);
export function deathFlight(u,pos){
 const from=anchor(u.side,pos), dest=u.side===0?-.06:1.06;
 // Android DestroyPunch feeds a camera-edge horizontal distance into DOJump's duration;
 // 2D viewport translation is a calibrated candidate, not the Unity world-to-screen mapping.
 const ms=Math.max(150,Math.round(Math.abs(dest-from)*645));
 return {from,dx:(dest-from)*100,dy:-15,ms,rotation:u.side===0?-205:205};
}
export const frameDuration=(frame)=>{
 const m=frame?.motion||{kind:'legacy'};
 if(m.kind==='faint'){
  const a=knockoutTracks(m);
  if(a.length)return Math.max(...a.map(k=>deathFlight(k.unit,k.pos).ms))+TIMING.puff;
 }
 if(m.kind==='throw')return TIMING.throwMs;
 return timeFor[m.kind]??timeFor.legacy;
};
const tr=(x,y=0,r=0,s=1)=>`translate(${x}cqw,${y}cqw) rotate(${r}deg) scale(${s})`;
const direction=side=>side===0?1:-1;
const projectileOriginY=.535, contactY=.574;
const arcScale=9/16;
export function projectilePath(from,to){
 const x=anchor(from.side,from.pos),targetX=anchor(to.side,to.pos);
 const dx=(targetX-x)*100,dy=(contactY-projectileOriginY)*100*arcScale;
 return {x,y:projectileOriginY,targetX,targetY:contactY,dx,dy,arc:Math.min(7,3+Math.abs(dx)*.07)};
}
export function projectileKeyframes({dx,dy,arc}){
 return [0,.16,.36,.58,.79,1].map(t=>{
  const offsetY=dy*t-4*arc*t*(1-t);
  const tilt=Math.atan2(dy-4*arc+8*arc*t,Math.abs(dx)||1)*180/Math.PI*Math.sign(dx||1);
  return {offset:t,opacity:t===0?.58:1,transform:`translate(-50%,-50%) ${tr(dx*t,offsetY,tilt)}`};
 });
}
const finishPart=(className,id,frames,duration)=>({className,id,frames,duration});
const summonLanding=.72;
function summonTrack(m,d){
 const x=(anchor(m.unit.side,m.origin??m.pos)-anchor(m.unit.side,m.pos))*100;
 const turn=Math.sign(x)||direction(m.unit.side);
 // Reimplemented curve. Only the overall 500 ms window is taken from the APK.
 return {...finishPart('unit',m.unit.uid,[
  {offset:0,transform:tr(x,.35,turn*16,.68),opacity:0},
  {offset:.14,transform:tr(x*.84,-1.35,turn*9,.86),opacity:1},
  {offset:.38,transform:tr(x*.49,-3.05,-turn*5,1.025),opacity:1},
  {offset:summonLanding,transform:tr(0),opacity:1},
  {offset:.83,transform:`${tr(0,.18)} scale(1.13,.78)`,opacity:1},
  {offset:1,transform:tr(0),opacity:1},
 ],d),easing:'linear'};
}
function unitTracks(m,kind){
 return (m.actors||[]).map(actor=>{
  const d=direction(actor.side), travel=actor.travel||4.5;
  const pull=-d*1.2, reach=d*travel, turn=-d*TIMING.rotation;
  let frames=[];
  if(kind==='windup')frames=[{transform:tr(0)},{transform:tr(pull,-.15,turn)}];
  if(kind==='release')frames=[{transform:tr(pull,-.15,turn)},{transform:tr(reach,-.1,-turn),offset:1}];
  if(kind==='impact')frames=[{transform:tr(reach,-.1,-turn)},{transform:tr(0)}];
  return finishPart('unit',actor.uid,frames,frameDuration({motion:m}));
 });
}
export function makeTracks(frame){
 const m=frame?.motion||{kind:'legacy'}, kind=m.kind, d=frameDuration(frame);
 let out=[];
 if(['windup','release','impact'].includes(kind))out.push(...unitTracks(m,kind));
 if(['dashWindup','dashRelease','dashImpact'].includes(kind)&&m.from&&m.to){
   const d=direction(m.from.side), pull=tr(-1.2*d,-.15,-TIMING.rotation*d);
   const travel=(anchor(m.to.side,m.to.pos)-anchor(m.from.side,m.from.pos))*100-2*d;
   const arrival=tr(travel,-.1,TIMING.rotation*d);
   const frames=kind==='dashWindup'?[tr(0),pull]:kind==='dashRelease'?[pull,arrival]:[arrival,tr(0)];
   out.push(finishPart('unit',m.from.uid,frames.map(transform=>({transform})),frameDuration(frame)));
 }
 if(kind==='abilityImpact'&&m.projectile&&m.to){
   const h=(m.hits||[]).find(hit=>hit.uid===m.to.uid);
   if(h&&(h.damage>0||h.absorbed>0)){
     const away=m.from&&m.from.side===m.to.side?
       Math.sign(anchor(m.to.side,m.to.pos)-anchor(m.from.side,m.from.pos))||-direction(m.to.side):
       -direction(m.to.side);
     const shift=h.damage>0?1.35:.48;
     out.push(finishPart('unit',m.to.uid,[{transform:tr(0)},{transform:tr(away*shift,-.32,away*8),offset:.38},{transform:tr(0)}],d));
   }
 }
 if(kind==='advance'){
  for(const a of m.actors||[])out.push(finishPart('slot',a.uid,[{transform:tr((anchor(a.side,a.from)-anchor(a.side,a.to))*100)},{transform:tr(0)}],d));
 }
 if(kind==='summon'&&m.unit)out.push(summonTrack(m,d));
 if(kind==='support'||kind==='shield'){
  for(const uid of frame.ids||[])out.push(finishPart('unit',uid,[{transform:tr(0)},{transform:tr(0,-.95,0,1.14),offset:.45},{transform:tr(0)}],d));
 }
 return out;
}
export function effects(frame){
 const m=frame?.motion||{}, kind=m.kind, d=frameDuration(frame);
 if(kind==='projectile'&&m.from&&m.to){
  return [{type:'projectile',...projectilePath(m.from,m.to),d}];
 }
 if(kind==='impact'||kind==='abilityImpact'||kind==='dashImpact'||kind==='damageHold'){
  const hits=m.hits||[],out=hits.flatMap(h=>{
    const x=anchor(h.side,h.pos), flash=kind!=='damageHold', fx=[];
    if(h.absorbed>0){
      fx.push({type:'blockText',x,y:h.damage>0?.408:.49,d,value:h.absorbed});
      if(flash)fx.push({type:h.shieldBroken?'shieldBreak':'shieldPulse',x,y:contactY,d});
    }
    if(h.damage>0)fx.push({type:'damage',x,y:.49,d,value:h.damage});
    return fx;
  });
  if(kind==='impact')out.push({type:'flash',x:.5,y:.592,d});
  if(['abilityImpact','dashImpact'].includes(kind)&&hits[0]?.damage>0){
   const h=hits[0];
   out.push({type:m.projectile?'projectileContact':'flash',x:anchor(h.side,h.pos),y:contactY,d});
  }
  return out;
 }
 if(kind==='summon'&&m.unit){
  const delay=Math.round(d*summonLanding);
  return [{type:'summonLand',x:anchor(m.unit.side,m.pos),y:.665,delay,d:d-delay}];
 }
 if(kind==='faint'){
  return knockoutTracks(m).flatMap(({unit,pos})=>{
   const {from:x,dx,dy,ms,rotation}=deathFlight(unit,pos);
   const starX=Math.min(.96,Math.max(.04,x+dx*.0088));
   return [{type:'ghost',x,y:.585,dx,dy,d:ms,unit,rotation},
    {type:'star',x:starX,y:.585+dy*.016,dx:0,dy:0,d:Math.min(TIMING.puff,d-ms),delay:ms},
    ...Array.from({length:6},(_,i)=>{
      const delay=Math.round(i*ms/7);
      return {type:'smoke',x:x+dx*.0088*i/6,y:.585+dy*.016*i/6,dx,dy,delay,d:Math.min(TIMING.puff,d-delay)};
    })];
  });
 }
 if(kind==='throw'&&m.unit&&m.to){
   const x=anchor(m.unit.side,m.pos),dest=anchor(m.to.side,m.to.pos),aim=Math.sign(dest-x)||direction(m.unit.side);
   // Candidate projection only: the source values are world units, not viewport units.
   const cqwPerWorldUnit=7.5, [sideOffset,heightOffset]=TIMING.throwDestination;
   return [{type:'throw',x,y:.585,dx:(dest-x)*100+aim*sideOffset*cqwPerWorldUnit,
    dy:-heightOffset*cqwPerWorldUnit,height:TIMING.throwHeight*cqwPerWorldUnit,
    d:TIMING.throwMs,unit:m.unit,rotation:TIMING.throwSpin*aim}];
 }
 return [];
}
export function throwKeyframes(q){
 const slide=(x,y,rotation)=>`translate(-50%,-50%) translate(${x}cqw,${y}cqw) rotate(${rotation}deg)`;
 return [0,.25,.5,.75,1].map(t=>({offset:t,opacity:1,
  transform:slide(q.dx*t,q.dy*t-4*q.height*t*(1-t),q.rotation*t)}));
}
export const motionAnchor=anchor;
