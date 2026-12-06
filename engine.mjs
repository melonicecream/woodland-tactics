// Original rules engine. No imported game files, assets, or server calls.
const p=(name,icon,tier,atk,hp,hook,tip)=>({name,icon,tier,atk,hp,hook,tip});
export const PETS={
  shrew:p('뒤쥐','🐭',1,2,1,'lastGift','기절: 아군 하나에 공격·체력 +1×레벨'),
  tortoise:p('숲거북','🐢',1,1,3,'guard','전투 시작: 자신에게 피해 2×레벨을 막는 방패'),
  sparrow:p('참새','🐦',1,2,2,'scout','구매: 다음 새로고침 무료'),
  fox:p('여우','🦊',1,3,1,'dash','전투 시작: 적 선두에 피해 1×레벨'),
  cricket:p('귀뚜라미','🦗',1,1,2,'brood','기절: 레벨만큼 공격·체력을 가진 새끼 소환'),
  weasel:p('족제비','🐾',2,3,3,'predator','앞줄 교전 후 적 선두가 쓰러지면 공격 +2×레벨'),
  beaver:p('비버','🦫',2,2,4,'builder','턴 종료: 바로 뒤 아군의 체력 +1×레벨 (영구)'),
  owl:p('부엉이','🦉',2,3,2,'snipe','전투 시작: 적 후미에 피해 2×레벨'),
  frog:p('청개구리','🐸',2,2,3,'tumble','기절: 적 선두에 피해 2×레벨'),
  bee:p('꿀벌','🐝',2,2,2,'hive','아군 소환 시: 자신 공격 +1×레벨'),
  badger:p('오소리','🦡',3,4,4,'thorn','피해를 받고 생존하면 적 선두에 피해 1×레벨'),
  rabbit:p('토끼','🐇',3,2,5,'grow','음식 구매 효과를 적용한 아군의 체력 +1×레벨 (영구)'),
  kingfisher:p('물총새','🐦‍⬛',3,4,2,'pierce','앞줄 교전 전: 적 두 번째에 피해 2×레벨'),
  mole:p('두더지','🦔',3,3,5,'reinforce','기절: 2×레벨 공격·체력의 새끼 소환'),
  deer:p('사슴','🦌',3,3,4,'guide','전투 시작: 가장 앞의 다른 아군 공격 +3×레벨'),
  wolf:p('회색늑대','🐺',4,5,4,'pack','전투 시작: 다른 아군 모두 공격 +1×레벨'),
  boar:p('멧돼지','🐗',4,4,6,'rage','피해를 받고 생존하면 공격 +2×레벨'),
  salmon:p('연어','🐟',4,3,6,'stream','기절: 살아 있는 아군 모두 체력 +2×레벨'),
  heron:p('왜가리','🦢',4,4,4,'extra','턴 종료: 자신 이외의 선두 아군 공격 +2×레벨 (영구)'),
  bear:p('불곰','🐻',5,6,8,'guard','전투 시작: 자신에게 피해 2×레벨을 막는 방패'),
  lynx:p('스라소니','🐈',5,6,6,'snipe','전투 시작: 적 후미에 피해 2×레벨'),
  musk:p('사향소','🐂',5,5,7,'thorn','피해를 받고 생존하면 적 선두에 피해 1×레벨'),
  eagle:p('검독수리','🦅',6,8,5,'pierce','앞줄 교전 전: 적 두 번째에 피해 2×레벨'),
  moose:p('큰사슴','🫎',6,6,10,'pack','전투 시작: 다른 아군 모두 공격 +1×레벨'),
  firefly:p('반딧불','✨',6,4,7,'revive','기절: 3×레벨 공격·체력의 불빛 소환'),
  pup:p('새끼','🐣',0,1,1,'','소환으로만 등장')
};
const f=(name,icon,tier,tip)=>({name,icon,tier,tip});
export const FOODS={
  berry:f('산딸기','🫐',1,'선택한 아군 +1 공격·+1 체력'),
  shell:f('도토리 껍질','🌰',1,'장비: 첫 피해 3 흡수'),
  root:f('인삼','🥕',2,'선택한 아군 +2 공격'),
  blossom:f('꽃꿀','🍯',2,'장비: 기절할 때 1/1 새끼 소환'),
  pear:f('들배','🍐',3,'선택한 아군 +2 공격·+2 체력'),
  dew:f('아침 이슬','💧',3,'선택한 아군 +1 경험치'),
  stew:f('숲 수프','🍲',4,'무작위 아군 둘 +2 공격·+2 체력'),
  clay:f('진흙 갑옷','🪨',4,'장비: 첫 피해 6 흡수'),
  moon:f('달열매','🌙',5,'선택한 아군 +3 공격·+3 체력'),
  ember:f('모닥불','🔥',6,'무작위 아군 셋 +3 공격·+2 체력')
};
export const MAX_TEAM=5, MAX_ROUNDS=40, WIN_TARGET=10;
export const TACTICS=Object.freeze({
  hold:{name:'덤불 엄호',tip:'선두에 방패 2',minimum:1},
  canopy:{name:'수관 매복',tip:'후미에 공격 +2',minimum:2},
  grove:{name:'여울 회복',tip:'체력이 가장 낮은 아군에 체력 +2',minimum:3}
});
const cp=x=>JSON.parse(JSON.stringify(x));
const nstat=v=>Math.max(1,Math.min(50,v));
export const tierFor=r=>Math.min(6,1+Math.floor((r-1)/2));
export const level=x=>x>=5?3:x>=2?2:1;
function random(o){
  let x=o.rng>>>0; x^=x<<13;x^=x>>>17;x^=x<<5;
  o.rng=x>>>0;return o.rng/4294967296;
}
function hashSeed(seed){let h=2166136261;for(const c of String(seed)){h=Math.imul(h^c.codePointAt(0),16777619)>>>0;}return h||1;}
const pick=(arr,o)=>arr.length?arr[Math.floor(random(o)*arr.length)]:null;
const petPool=(t,exact=false)=>Object.keys(PETS).filter(k=>PETS[k].tier>0&&(exact?PETS[k].tier===t:PETS[k].tier<=t));
const foodPool=t=>Object.keys(FOODS).filter(k=>FOODS[k].tier<=t);
function activePets(s,t,exact=false){
  const all=petPool(t,exact), filtered=s.pack?all.filter(id=>s.pack.pets.includes(id)):all;
  return filtered.length?filtered:all;
}
function activeFoods(s,t){
  const all=foodPool(t), filtered=s.pack?all.filter(id=>s.pack.foods.includes(id)):all;
  return filtered.length?filtered:all;
}
export function validatePack(pack){
  if(!pack||!Array.isArray(pack.pets)||!Array.isArray(pack.foods))return false;
  if(new Set(pack.pets).size!==pack.pets.length||new Set(pack.foods).size!==pack.foods.length)return false;
  if(pack.pets.some(k=>typeof k!=='string'||!Object.hasOwn(PETS,k)||!PETS[k].tier)||
     pack.foods.some(k=>typeof k!=='string'||!Object.hasOwn(FOODS,k)))return false;
  return [1,2,3,4,5,6].every(t=>pack.pets.some(k=>PETS[k].tier===t)&&pack.foods.some(k=>FOODS[k].tier===t));
}
export function weeklyPack(key){
  const o={rng:hashSeed('weekly:'+key)}, pets=[],foods=[];
  for(let tier=1;tier<=6;tier++){
    const ps=petPool(tier,true);
    const remove=tier<5&&ps.length>3?pick(ps,o):null;
    pets.push(...ps.filter(k=>k!==remove));
    const fs=Object.keys(FOODS).filter(k=>FOODS[k].tier===tier);
    foods.push(...fs);
  }
  return {pets,foods};
}
const make=(id,uid)=>({id,uid,atk:PETS[id].atk,hp:PETS[id].hp,xp:0,gear:null});
const shopEntry=(pool,o)=>({id:pick(pool,o),frozen:false});
const add=(p,a,h)=>{p.atk=nstat(p.atk+a);p.hp=nstat(p.hp+h);};
function reroll(s){
  const pc=s.tier>=5?5:s.tier>=3?4:3, fc=s.tier>=2?2:1;
  s.shop=Array.from({length:pc},(_,i)=>s.shop[i]?.frozen?s.shop[i]:shopEntry(activePets(s,s.tier),s));
  s.food=Array.from({length:fc},(_,i)=>s.food[i]?.frozen?s.food[i]:shopEntry(activeFoods(s,s.tier),s));
}
export function createRun(seed='woodland',mode='arena',pack=null){
  if(!['arena','hard'].includes(mode))throw Error('알 수 없는 모드');
  if(pack&&!validatePack(pack))throw Error('모든 티어에서 동물과 음식을 적어도 하나씩 골라 주세요.');
  const s={v:1,seed:String(seed).slice(0,72),rng:hashSeed(seed),mode,pack:pack?cp(pack):null,round:1,tier:1,gold:10,wins:0,losses:0,draws:0,lives:mode==='hard'?4:5,slots:Array(MAX_TEAM).fill(null),shop:[],food:[],offers:[],free:0,nextId:1,phase:'shop',history:[],lastBattle:null};
  if(mode==='hard')s.challengeRevision=2;
  reroll(s);return s;
}
function xp(s,u,more){
  const was=level(u.xp);u.xp=Math.min(5,u.xp+more);
  for(let i=was;i<level(u.xp);i++){
    const pool=activePets(s,Math.min(6,s.tier+1),true);
    const a=pick(pool,s), b=pick(pool.filter(q=>q!==a),s)||a;
    if(a)s.offers.push([a,b]);
  }
}
function afterBuy(s,u){if(PETS[u.id].hook==='scout')s.free++;}
function merge(s,from,to){
  const was=to.xp;if(was>=5)throw Error('이미 최고 레벨입니다.');
  to.atk=nstat(Math.max(to.atk,from.atk)+1);to.hp=nstat(Math.max(to.hp,from.hp)+1);
  if(!to.gear)to.gear=from.gear;
  xp(s,to,1+from.xp);
}
const idx=(x,len)=>Number.isInteger(x)&&x>=0&&x<len;
function line(s){return s.slots.filter(Boolean);}
export function legalActions(s){
  if(s.phase==='result')return [{type:'continue'}];
  if(s.phase!=='shop')return [];
  const a=[];
  const size=s.slots.filter(Boolean).length;
  for(const [tactic,rule] of Object.entries(TACTICS)){
    if(size>=rule.minimum)a.push({type:'tactic',tactic});
  }
  if(s.gold>=1||s.free)a.push({type:'roll'});
  for(const [area,arr] of [['shop',s.shop],['food',s.food]])arr.forEach((q,i)=>{if(q)a.push({type:'freeze',area,i});});
  s.slots.forEach((u,i)=>{
    if(!u)return;
    a.push({type:'sell',i});
    for(let j=0;j<MAX_TEAM;j++)if(i!==j){
      a.push({type:'move',i,to:j});
      if(s.slots[j]?.id===u.id&&s.slots[j].xp<5)a.push({type:'merge',i,to:j});
    }
  });
  if(s.gold>=3){
    const targets=(id)=>s.slots.flatMap((q,to)=>!q||(q.id===id&&q.xp<5)?[to]:[]);
    s.shop.forEach((q,i)=>{if(q)for(const to of targets(q.id))a.push({type:'buy',i,to});});
    (s.offers[0]||[]).forEach((id,i)=>{for(const to of targets(id))a.push({type:'offer',i,to});});
    s.food.forEach((q,i)=>{if(!q)return;
      const t=s.slots.flatMap((u,to)=>u&&(q.id!=='dew'||u.xp<5)?[to]:[]);
      for(const to of t)a.push({type:'feed',i,to});
    });
  }
  if(s.offers.length)a.push({type:'skipOffer'});
  if(size)a.push({type:'battle'});
  return a;
}
const canonical=o=>JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a],[b])=>a<b?-1:a>b?1:0)));
export function step(old,action){
  const match=legalActions(old).some(a=>canonical(a)===canonical(action));
  if(!match)throw Error('지금은 할 수 없는 행동입니다.');
  const s=cp(old),{type,i,to,area}=action;
  const wallet=(n)=>{s.gold-=n;};
  if(type==='tactic')s.tactic=s.tactic===action.tactic?null:action.tactic;
  if(type==='roll'){if(s.free)s.free--;else wallet(1);reroll(s);}
  if(type==='freeze')s[area][i].frozen=!s[area][i].frozen;
  if(type==='skipOffer')s.offers.shift();
  if(type==='move')[s.slots[i],s.slots[to]]=[s.slots[to],s.slots[i]];
  if(type==='merge'){merge(s,s.slots[i],s.slots[to]);s.slots[i]=null;}
  if(type==='sell'){s.gold+=level(s.slots[i].xp);s.slots[i]=null;}
  if(s.tactic&&line(s).length<TACTICS[s.tactic].minimum)s.tactic=null;
  if(type==='buy'||type==='offer'){
    const id=type==='buy'?s.shop[i].id:s.offers[0][i], u=make(id,'P'+s.nextId++);
    if(s.slots[to])merge(s,u,s.slots[to]);else s.slots[to]=u;
    wallet(3);afterBuy(s,u);
    if(type==='buy')s.shop[i]=null;else s.offers.shift();
  }
  if(type==='feed'){
    const id=s.food[i].id;wallet(3);s.food[i]=null;
    const team=line(s);let selected=[s.slots[to]];
    if(id==='stew'||id==='ember'){
      selected=[];const candidates=team.slice();
      while(candidates.length&&selected.length<(id==='stew'?2:3)){
        const ix=Math.floor(random(s)*candidates.length);selected.push(candidates.splice(ix,1)[0]);
      }
    }
    for(const u of selected){
      if(['shell','blossom','clay'].includes(id))u.gear=id;
      else if(id==='dew')xp(s,u,1);
      else {const buffs={berry:[1,1],root:[2,0],pear:[2,2],stew:[2,2],moon:[3,3],ember:[3,2]};add(u,...buffs[id]);}
      for(const r of team.filter(r=>PETS[r.id].hook==='grow'))add(u,0,level(r.xp));
    }
  }
  if(type==='battle'){
    const t=line(s);
    t.forEach((u,j)=>{
      const h=PETS[u.id].hook;
      if(h==='builder'&&t[j+1])add(t[j+1],0,level(u.xp));
      if(h==='extra'){const leader=t.find(x=>x.uid!==u.uid);if(leader)add(leader,2*level(u.xp),0);}
    });
    const rival=makeOpponent(s);
    s.lastBattle=fight(t,rival.team,hashSeed(s.seed+'#fight:'+s.round),s.tactic);
    s.lastBattle.enemyName=rival.name;
    const r=s.lastBattle.result;
    if(r==='win')s.wins++;else if(r==='loss'){s.losses++;s.lives--;}else s.draws++;
    s.history.push({round:s.round,rival:rival.name,result:r,wins:s.wins,lives:s.lives});
    s.phase='result';
  }
  if(type==='continue'){
    if(s.wins>=WIN_TARGET||s.lives<=0||s.round>=MAX_ROUNDS)s.phase='ended';
    else{
      s.round++;s.tier=tierFor(s.round);s.gold=10;s.offers=[];
      if(s.tactic)s.tactic=null;
      reroll(s);s.phase='shop';s.lastBattle=null;
    }
  }
  return s;
}
const BOT_NAMES=['솔바람 초소','밤의 여울','고사리 길드','별빛 마루','새벽 숲지기','은빛 갈대'];
export function makeOpponent(s){
  const o={rng:hashSeed(s.seed+'#opponent:'+s.round+':'+s.mode)};
  const goal=Math.min(5,2+Math.floor(s.round/2));
  const rt=Math.max(1,s.tier-1);const team=[];
  for(let j=0;j<goal;j++){
    const bias=random(o),tier=bias<.43?s.tier:rt;
    const id=pick(activePets(s,tier),o);const u=make(id,'E'+j);
    u.xp=s.round>=12&&random(o)<.23?5:s.round>=4&&random(o)<Math.min(.78,s.round*.036)?2:0;
    const boost=Math.floor((s.round-1)/(s.mode==='hard'?2:3))+level(u.xp)-1;
    add(u,Math.floor(random(o)*(boost+1)),Math.floor(random(o)*(boost+1)));
    if(s.challengeRevision===2&&s.round>=3)add(u,1,1);
    if(s.round>=3&&random(o)<.24)u.gear=random(o)<.55?'shell':'blossom';
    team.push(u);
  }
  const name=pick(BOT_NAMES,o);
  if(random(o)<.55)team.sort((a,b)=>b.hp-a.hp);
  return {name,team};
}
function applyTactic(team,tactic){
  if(!Object.hasOwn(TACTICS,tactic)||team.length<TACTICS[tactic].minimum)return null;
  if(tactic==='hold'){
    team[0].shield+=2;
    return team[0];
  }
  if(tactic==='canopy'){
    const rear=team.at(-1);
    add(rear,2,0);
    return rear;
  }
  const weakest=team.reduce((lowest,unit)=>unit.hp<lowest.hp?unit:lowest);
  add(weakest,0,2);
  return weakest;
}
export function fight(friend,foe,seed=1,tactic=null){
  const r={rng:seed>>>0||1},frames=[], lines=[cp(friend),cp(foe)];let serial=0,capped=false;
  lines.forEach((arr,side)=>arr.forEach((u,j)=>{u.side=side;u.uid=String(u.uid??('U'+side+j));u.shield=u.gear==='clay'?6:u.gear==='shell'?3:0;}));
  const live=(side)=>lines[side].filter(u=>u.hp>0);
  const front=(side)=>live(side)[0];
  const snap=()=>lines.map(side=>side.map(u=>({id:u.id,uid:u.uid,atk:u.atk,hp:u.hp,xp:u.xp,gear:u.gear,shield:u.shield})));
  const name=u=>PETS[u.id].name;
  let heldSlots=null; // Cosmetic only; the rule state's lines remain compact.
  const emit=(text,ids=[],motion={kind:'support'})=>{
    if(heldSlots)motion={...motion,positions:heldSlots.map(side=>side.slice())};
    if(motion.kind==='finish'||frames.length<1999)frames.push({text,ids,motion,board:snap()});
    else capped=true;
  };
  const position=u=>heldSlots?.[u.side].indexOf(u.uid)??lines[u.side].indexOf(u);
  const locate=u=>({uid:u.uid,side:u.side,pos:Math.max(0,position(u))});
  const unitSnap=u=>({id:u.id,uid:u.uid,atk:u.atk,hp:u.hp,xp:u.xp,gear:u.gear,side:u.side});
  function damage(u,n){
    if(!u||u.hp<=0||n<1)return {damage:0,absorbed:0,shieldBroken:false};
    const absorbed=Math.min(u.shield,n);
    const damage=n-absorbed;
    u.shield-=absorbed;
    u.hp-=damage;
    return {damage,absorbed,shieldBroken:absorbed>0&&u.shield===0};
  }
  function hit(u,target,n,style='projectile'){
    if(!target||n<1)return 0;
    const from=locate(u),to=locate(target);
    const sourceVisible=lines[u.side].includes(u);
    const dash=style==='dash'&&sourceVisible, projectile=!dash&&sourceVisible;
    if(dash){
      const motion={from,to};
      emit(name(u)+' · 돌진 준비',[u.uid],{kind:'dashWindup',...motion});
      emit(name(u)+' · 돌진',[u.uid,target.uid],{kind:'dashRelease',...motion});
    }else if(projectile)emit(name(u)+' · 능력 발동',[u.uid,target.uid],{kind:'projectile',from,to});
    const hitResult=damage(target,n),d=hitResult.damage;
    emit(name(u)+' · '+name(target)+'에게 '+d+' 피해'+(hitResult.absorbed?' (방패 '+hitResult.absorbed+' 흡수)':''),[u.uid,target.uid],{kind:dash?'dashImpact':'abilityImpact',from,to,projectile,hits:[{...to,...hitResult}]});
    return d;
  }
  function spawn(owner,pos,n,cause='ability'){
    if(lines[owner.side].length>=MAX_TEAM)return;
    const u=make('pup','J'+serial++);u.side=owner.side;u.atk=u.hp=n;u.shield=0;
    lines[owner.side].splice(Math.min(pos,lines[owner.side].length),0,u);
    if(heldSlots){
      const slots=heldSlots[owner.side];
      const free=slots.map((uid,i)=>uid===null?i:-1).filter(i=>i>=0);
      free.sort((a,b)=>Math.abs(a-pos)-Math.abs(b-pos)||a-b);
      if(free.length)slots[free[0]]=u.uid;
    }
    emit(name(owner)+' · '+name(u)+' 소환'+(cause==='perk'?' (꽃꿀)':''),[u.uid],
      {kind:'summon',unit:unitSnap(u),pos:position(u),origin:pos,cause});
    for(const bee of live(owner.side).filter(p=>PETS[p.id].hook==='hive')){add(bee,level(bee.xp),0);emit(name(bee)+' · 소환 연계',[bee.uid]);}
  }
  function faint(){
    for(let count=0;count<70&&!capped;count++){
      const dead=[], before=lines.map(side=>side.map(u=>u.uid));
      lines.forEach((a,s)=>a.forEach((u,i)=>{if(u.hp<=0)dead.push({u,i,s,key:random(r)});}));
      if(!dead.length)return;
      dead.sort((a,b)=>b.u.atk-a.u.atk||a.key-b.key);
      for(const {u,s} of dead){const j=lines[s].indexOf(u);if(j>=0)lines[s].splice(j,1);}
      const removed=[new Set(),new Set()];
      for(const {u,s} of dead)removed[s].add(u.uid);
      heldSlots=before.map((slots,side)=>Array.from({length:MAX_TEAM},(_,i)=>{
        const uid=slots[i];
        return uid!=null&&!removed[side].has(uid)?uid:null;
      }));
      emit(dead.map(({u})=>name(u)).join(' · ')+' 기절',dead.map(({u})=>u.uid),
        {kind:'faint',knockouts:dead.map(({u,i})=>({unit:unitSnap(u),pos:i}))});
      for(const {u,i,s} of dead){
        const h=PETS[u.id].hook,lv=level(u.xp);
        if(h==='lastGift'){const a=pick(live(s),r);if(a){add(a,lv,lv);emit(name(a)+' · 마지막 응원',[a.uid]);}}
        if(h==='tumble')hit(u,front(1-s),2*lv);
        if(h==='stream')for(const a of live(s)){add(a,0,2*lv);emit(name(a)+' · 체력 회복',[a.uid]);}
        if(['brood','reinforce','revive'].includes(h))spawn(u,i,lv*(h==='brood'?1:h==='reinforce'?2:3));
        if(u.gear==='blossom')spawn(u,i,1,'perk');
      }
      const actors=[];
      lines.forEach((a,side)=>a.forEach((u,to)=>{
        const from=position(u);
        if(from>=0&&from!==to)actors.push({uid:u.uid,side,from,to});
      }));
      heldSlots=null;
      if(actors.length)emit('전열 재정렬',actors.map(a=>a.uid),{kind:'advance',actors});
    }
    if(lines.some(a=>a.some(u=>u.hp<=0)))capped=true;
  }
  emit('두 팀이 마주섰어요.',[],{kind:'intro'});
  const tacticalUnit=applyTactic(lines[0],tactic);
  if(tacticalUnit)emit(TACTICS[tactic].name+' · '+name(tacticalUnit),[tacticalUnit.uid],
    {kind:tactic==='hold'?'shield':'support'});
  // Apply defensive start effects before offensive/ally start hooks; use seeded tie breakers.
  const opening=lines.flat().map(u=>({u, k:random(r)})).sort((a,b)=>b.u.atk-a.u.atk||a.k-b.k);
  for(const {u} of opening)if(PETS[u.id].hook==='guard'){u.shield+=2*level(u.xp);emit(name(u)+' · 방패 준비',[u.uid],{kind:'shield'});}
  for(const {u} of opening){
    if(u.hp<=0)continue;
    const s=u.side,h=PETS[u.id].hook,lv=level(u.xp);
    if(h==='dash')hit(u,front(1-s),lv,'dash');
    if(h==='snipe')hit(u,live(1-s).at(-1),2*lv);
    if(h==='guide'){const a=live(s).find(x=>x!==u);if(a){add(a,3*lv,0);emit(name(a)+' · 선봉 강화',[a.uid]);}}
    if(h==='pack')for(const a of live(s).filter(a=>a!==u)){add(a,lv,0);emit(name(a)+' · 무리 강화',[a.uid]);}
  }
  faint();
  let clashes=0;
  for(;clashes<120&&!capped&&front(0)&&front(1);clashes++){
    let a=front(0),b=front(1);
    const pre=[a,b].map(u=>({u,k:random(r)})).sort((x,y)=>y.u.atk-x.u.atk||x.k-y.k);
    for(const {u} of pre)if(PETS[u.id].hook==='pierce')hit(u,live(1-u.side)[1],2*level(u.xp));
    faint();a=front(0);b=front(1);if(!a||!b)break;
    const actors=[locate(a),locate(b)];
    const ids=actors.map(x=>x.uid);
    emit('선두 대치',ids,{kind:'anticipation',actors});
    emit('공격 준비',ids,{kind:'windup',actors});
    emit('돌진',ids,{kind:'release',actors});
    const pa=a.atk,pb=b.atk, hitA=damage(a,pb),hitB=damage(b,pa),da=hitA.damage,db=hitB.damage;
    const hits=[{...actors[0],...hitA},{...actors[1],...hitB}];
    const blocked=hits.reduce((sum,hit)=>sum+hit.absorbed,0);
    const caption=name(a)+' '+db+' ↔ '+da+' '+name(b)+(blocked?' · 방패 '+blocked+' 흡수':'');
    emit(caption,ids,{kind:'impact',actors,hits});
    emit(caption,ids,{kind:'damageHold',hits});
    for(const [u,d,other] of [[a,da,b],[b,db,a]])if(u.hp>0){
      const h=PETS[u.id].hook,lv=level(u.xp);
      if(h==='rage'&&d){add(u,2*lv,0);emit(name(u)+' · 분노',[u.uid]);}
      if(h==='thorn'&&d)hit(u,front(1-u.side),lv);
      if(h==='predator'&&other.hp<=0){add(u,2*lv,0);emit(name(u)+' · 사냥 보상',[u.uid]);}
    }
    faint();
  }
  const result=capped||clashes>=120?'draw':front(0)&&!front(1)?'win':front(1)&&!front(0)?'loss':'draw';
  emit(result==='win'?'아군 승리':result==='loss'?'상대 승리':'무승부',[],{kind:'finish'});
  return {result,frames,clashes,capped:capped||clashes>=120};
}
export function greedy(s){
  const a=legalActions(s);const choose=t=>a.find(x=>x.type===t);
  if(s.phase==='result')return choose('continue');
  const purchase=a.filter(q=>q.type==='buy'||q.type==='offer');
  if(purchase.length){
    const value=q=>{const id=q.type==='buy'?s.shop[q.i].id:s.offers[0][q.i];return PETS[id].tier*4+PETS[id].atk+PETS[id].hp+(s.slots[q.to]?9:0)-q.to*.01;};
    purchase.sort((x,y)=>value(y)-value(x));return purchase[0];
  }
  const feed=choose('feed');if(feed)return feed;
  return choose('battle')||choose('roll')||a[0];
}
