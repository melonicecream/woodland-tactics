import {PETS,FOODS,TACTICS,createRun,step,legalActions,level,WIN_TARGET,MAX_ROUNDS,validatePack,weeklyPack} from './engine.mjs';
import {frameDuration,makeTracks,effects,throwKeyframes,projectileKeyframes} from './motion.mjs';
import {openSave} from './persistence.mjs';
const $=s=>document.querySelector(s), app=$('#screen'), scene=$('#scene'), hud=$('#hud'), dialog=$('#dialog'), body=$('#dialog-body'), notice=$('#notice');
const saveSlot=openSave({
 getItem:key=>localStorage.getItem(key),
 setItem:(key,value)=>localStorage.setItem(key,value)
});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const randomSeed=()=>Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>x.toString(16).padStart(2,'0')).join('');
const allPets=Object.keys(PETS).filter(id=>PETS[id].tier>0), allFoods=Object.keys(FOODS);
const art=(id,fallback)=>'<span class="pet"><img class="pixel" src="art/'+esc(id)+'.png" alt="" draggable="false"><span class="emoji" aria-hidden="true">'+fallback+'</span></span>';
function artErr(e){if(e.target.matches?.('img.pixel'))e.target.parentElement.classList.add('missing');}
document.addEventListener('error',artErr,true);
const restored=saveSlot.load();
let s=restored.run, view='home', packReturn='home',selected=null, timer=null, index=0, paused=false, speed=1, autoplay=false, suppressUntil=0, gesture=null;
let cursor=0, startedAt=null, animationHandles=[];
const msg=x=>{notice.textContent=x??'';};
const save=()=>msg(saveSlot.store(s)?'':'진행을 저장할 수 없어요. 이 화면을 닫으면 최근 변경을 잃을 수 있어요.');
function clear(){
  clearTimeout(timer);timer=null;
  if(startedAt!==null){cursor+=(performance.now()-startedAt)*speed;startedAt=null;}
  for(const a of animationHandles)a.pause();
}
function resetCursor(){clear();cursor=0;}
function weekKey(now=new Date()){const x=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+6)%7));return x.toISOString().slice(0,10);}
const hudIcon=id=>'<img class="hud-pixel" src="art/hud-'+id+'.png" alt="" draggable="false">';
const tool=(label,content,cmd)=>'<button class="tool" type="button" aria-label="'+label+'" data-cmd="'+cmd+'">'+content+'</button>';
const btn=(text,cmd,opts={})=>'<button type="button" class="'+(opts.cls||'slab')+'" data-cmd="'+cmd+'"'+(opts.disabled?' disabled':'')+(opts.pressed==null?'':' aria-pressed="'+opts.pressed+'"')+'>'+text+'</button>';
const disp=(id)=>PETS[id]||FOODS[id];
function item(area,i){
 if(area==='team')return s.slots[i];
 if(area==='offer')return s.offers[0]?.[i]?{id:s.offers[0][i]}:null;
 return s[area]?.[i];
}
function target(from,i){
 if(!from)return null;
 const a={shop:'buy',food:'feed',offer:'offer'}[from.area];
 if(a)return {type:a,i:from.i,to:i};
 if(from.area==='team'&&from.i!==i){
  const u=s.slots[from.i], v=s.slots[i];
  return {type:u&&v&&u.id===v.id&&v.xp<5?'merge':'move',i:from.i,to:i};
 }
 return null;
}
function unit(a,i,area,{valid=false,hit=false}={}){
 const replay=area==='friendly'||area==='enemy', root=replay?'div':'button', isFood=area==='food';
 const meta=replay?(a?' data-uid="'+esc(a.uid)+'"':''):' data-area="'+area+'" data-i="'+i+'"'+(a?' aria-pressed="'+(selected?.area===area&&selected.i===i)+'"':'');
 const stone='<span class="stone" aria-hidden="true"></span>';
 if(!a){return '<'+root+' class="unit empty'+(valid?' valid':'')+'"'+meta+(replay?'':area==='team'?' aria-label="'+(i===0?'선두 · ':'')+'팀 슬롯 '+(i+1)+' 비어 있음"':' disabled')+'>'+stone+(valid?'<span class="drop" aria-hidden="true">▼</span>':'')+'</'+root+'>';}
 const d=disp(a.id), lv=level(a.xp||0), gear=a.gear?FOODS[a.gear]:null;
 const flag=selected?.area===area&&selected.i===i;
 const cls=['unit',flag?'sel':'',a.frozen?'frozen':'',valid?'valid':'',hit?'hit':'',a.hp<=0?'faint':''].join(' ');
 const label=(area==='team'&&i===0?'선두 · ':'')+d.name+(isFood?'':' '+(area==='team'||replay?'레벨 '+lv:'티어 '+d.tier)+' 공격 '+(a.atk??d.atk)+' 체력 '+Math.max(0,a.hp??d.hp))+(a.frozen?' · 얼림':'');
 return '<'+root+' class="'+cls+'"'+meta+(replay?'':' aria-label="'+esc(label)+'"')+' title="'+esc(d.tip)+'">'+stone
 + '<span class="lv">'+(isFood||!['team','friendly','enemy'].includes(area)?'T'+d.tier:'Lv '+lv+(a.xp&&lv<3?' · '+a.xp:'') )+'</span>'
 + (a.frozen?'<span class="ice" aria-label="얼림">'+hudIcon('freeze')+'</span>':'')+(gear?'<span class="gear" title="'+esc(gear.name)+'">'+gear.icon+'</span>':'')
 + (replay&&a.shield>0?'<span class="battle-shield" aria-label="방패 '+esc(a.shield)+'">⬟ '+esc(a.shield)+'</span>':'')
 + (valid?'<span class="drop" aria-hidden="true">▼</span>':'')+art(a.id,d.icon)
 + (isFood?'<span class="item-space"></span>':'<span class="stats"><b class="stat-chip">'+(a.atk??d.atk)+'</b><b class="stat-chip h">'+Math.max(0,a.hp??d.hp)+'</b></span>')
 + '</'+root+'>';
}
function renderHUD(){
 if(view==='pack'){hud.innerHTML='';return;}
 const show=view==='game'&&s?.phase==='shop';
 const meter=show?'<div class="meters">'+[['gold',s.gold,'골드'],['heart',s.lives,'체력'],['win',s.wins+'/'+WIN_TARGET,'승리'],['turn',s.round,'턴']].map(([x,y,z])=>'<span class="meter" aria-label="'+z+' '+y+'"><span aria-hidden="true">'+hudIcon(x)+'</span><b>'+y+'</b></span>').join('')+'</div>':'<span></span>';
 hud.innerHTML=meter+'<div class="hud-tools">'+tool('동물 도감',hudIcon('paw'),'catalog')+tool('메뉴',hudIcon('menu'),'menu')+'</div>';
}
function home(){
 clear();app.className='screen home';
 scene.innerHTML='<section class="overlay" aria-label="메인 메뉴"><div><div class="sublogo">WOODLAND TACTICS</div><h1 class="center-logo">숲속 전술단</h1><p>동물을 골라 팀을 만들고, 자동 전투에서 승리를 모으세요.</p><div class="buttonrow">'+btn('아레나','arena')+btn('나만의 팩','pack',{cls:'slab alt'})+(s?btn(s.phase==='ended'?'지난 결과':'이어하기','resume'):'')+'</div></div></section>';
}
function shop(){
 app.className='screen shop';
 const selectedItem=selected?item(selected.area,selected.i):null;
 const d=selectedItem?disp(selectedItem.id):null;
 const scheme=[4,3,2,1,0];
 const available=legalActions(s);
 const legal=a=>a&&available.some(x=>x.type===a.type&&x.i===a.i&&x.to===a.to&&x.area===a.area&&x.tactic===a.tactic);
 const rows='<div class="shop-board">'
 +'<section class="formation board-row" aria-label="나의 팀"><header><h2>나의 전열</h2><span>선두 →</span></header><div class="line team-line">'+scheme.map(i=>unit(s.slots[i],i,'team',{valid:legal(target(selected,i))})).join('')+'</div></section>'
 +'<section class="market board-row" aria-label="상점"><header><h2>숲속 시장</h2><span>동물·음식 3 G</span></header><div class="market-shelves"><div class="line shop-line" aria-label="동물 상점">'+Array.from({length:5},(_,i)=>unit(s.shop[i]||null,i,'shop')).join('')+'</div><div class="line food-line" aria-label="음식 상점">'+Array.from({length:2},(_,i)=>unit(s.food[i]||null,i,'food')).join('')+'</div></div></section>'
 +'</div>';
 const tactics='<section class="tactic-panel" aria-label="숲길 전술"><h2>숲길 전술</h2><div class="tactic-list">'+Object.entries(TACTICS).map(([id,rule])=>
   '<button type="button" class="tactic" data-cmd="tactic" data-tactic="'+id+'" aria-pressed="'+(s.tactic===id)+'"'
   +(legal({type:'tactic',tactic:id})?'':' disabled')+'>'
   +'<strong>'+rule.name+'</strong><span>'+rule.tip+(rule.minimum>1?' · '+rule.minimum+'마리부터':'')+'</span></button>').join('')+'</div></section>';
 const detail='<div class="cardtip" aria-live="polite">'+(d?'<h3>'+esc(d.name)+' <b>'+(selected.area==='team'?'Lv '+level(selectedItem.xp):'3 G')+'</b></h3><p>'+esc(d.tip)+'</p>':'<p>동물을 선택한 뒤 전열에 놓으세요.</p>')+'</div>';
 const offers=s.offers.length?'<section class="offer-choice"><h3>레벨업 선택 · 3 G</h3><div class="line">'+s.offers[0].map((id,i)=>unit({id},i,'offer')).join('')+'</div>'+btn('건너뛰기','skipOffer')+'</section>':'';
 scene.innerHTML='<div class="shop-layout">'+rows+'<aside class="field-notes">'+detail+(offers||tactics)+'</aside>'
 +'<div class="shop-actions"><div class="buttonrow">'+btn(s.free?'리롤 · 무료':'리롤 · 1 G','roll',{disabled:!legal({type:'roll'})})+btn(selectedItem?.frozen?'얼림 해제':'얼리기','freeze',{cls:'slab alt',disabled:!selectedItem||!['shop','food'].includes(selected.area)})+btn('판매'+(selectedItem&&selected?.area==='team'?' · '+level(selectedItem.xp)+' G':''),'sell',{cls:'slab warn',disabled:!selectedItem||selected?.area!=='team'})+'</div>'+btn('전투 시작','battle',{disabled:!legal({type:'battle'})})+'</div></div>';
}
function outcome(){return {win:'승리',loss:'패배',draw:'무승부'}[s.lastBattle.result];}
function isOver(){return s.wins>=WIN_TARGET||s.lives<=0||s.round>=MAX_ROUNDS;}
const replayControl=(label,icon,id,opts={})=>'<button type="button" class="replay-button" data-cmd="'+id+'"'+(opts.disabled?' disabled':'')+(opts.pressed==null?'':' aria-pressed="'+opts.pressed+'"')+'>'+label+'<b aria-hidden="true">'+icon+'</b></button>';
function replay(){
 for(const a of animationHandles)a.cancel();
 animationHandles=[];
 app.className='screen combat';
 const b=s.lastBattle, f=b.frames[index], last=index>=b.frames.length-1;
 const pin=(side)=>{
   if(f.motion?.positions){
     const ordering=f.motion.positions[side],by=new Map(f.board[side].map(u=>[u.uid,u]));
     return Array.from({length:5},(_,i)=>by.get(ordering[i])||null);
   }
   return Array.from({length:5},(_,i)=>f.board[side][i]||null);
 };
 const ally=pin(0).reverse(), enemy=pin(1);
 const c=(q,i,a)=>unit(q,i,a,{hit:q&&f.ids.includes(q.uid)&&!f.motion});
 const focus=scene.contains(document.activeElement)?document.activeElement.dataset.cmd:null;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const fx=effects(f).filter(q=>!reduced||q.type==='damage'||q.type==='blockText');
 const isSprite=q=>q.type==='ghost'||q.type==='throw';
 const paintEffects=fx.map((q,i)=>{
   const position='left:'+(q.x*100)+'%;top:'+(q.y*100)+'%';
   const bit=q.type==='damage'?esc(q.value):q.type==='blockText'?'⬟ '+esc(q.value):isSprite(q)?art(q.unit.id,PETS[q.unit.id].icon):q.type==='star'?'✦':q.type==='flash'?'✦':'';
   return '<span class="fx-piece fx-'+q.type+(isSprite(q)&&q.unit.side===1?' enemy-ghost':'')+'" aria-hidden="true" data-fx="'+i+'" style="'+position+'">'+bit+'</span>';
 }).join('');
 scene.innerHTML='<div class="replay-controls" aria-label="전투 재생 조작">'
 +replayControl('되감기','⏮','rewind',{disabled:index===0})
 +replayControl(paused?'재생':'일시정지',paused?'▶':'Ⅱ','pause',{disabled:last,pressed:paused})
 +replayControl('자동재생','∞','autoplay',{pressed:autoplay})
 +replayControl('빠르게','⏩','speed',{pressed:speed>1})
 +replayControl('건너뛰기','⏭','skip',{disabled:last})+'</div>'
 +'<div class="battle-stage"><div class="battle-names"><span>나의 팀</span><span>'+esc(b.enemyName)+'</span></div>'
 +'<section class="line battle-friendly" aria-label="아군 전열">'+ally.map((q,i)=>c(q,i,'friendly')).join('')+'</section>'
 +'<section class="line battle-enemy" aria-label="상대 전열">'+enemy.map((q,i)=>c(q,i,'enemy')).join('')+'</section>'
 +'<div class="fx-layer">'+paintEffects+'</div></div>'
 +'<div class="battle-line"><span>'+esc(last?outcome():f.text)+'</span><small>'+(index+1)+' / '+b.frames.length+'</small></div>'
 +(last?'<div class="next-action">'+btn(isOver()?'탐험 결과':'다음 턴','continue')+'</div>':'');
 if(focus)(scene.querySelector('[data-cmd="'+focus+'"]:not(:disabled)')||
   scene.querySelector('[data-cmd="continue"]'))?.focus({preventScroll:true});
 const animated=(node,frames,options)=>{
  if(!node||!frames.length)return;
  const a=node.animate(frames,{fill:'both',...options});
  a.playbackRate=speed;a.currentTime=Math.max(0,cursor);
  if(paused)a.pause();animationHandles.push(a);
 };
 if(!reduced){
   if(f.motion?.kind==='throw'&&f.motion.unit?.uid){
     const source=scene.querySelector('[data-uid="'+CSS.escape(f.motion.unit.uid)+'"] .pet');
     if(source)source.style.visibility='hidden';
   }
   for(const t of makeTracks(f)){
     const unit=scene.querySelector('[data-uid="'+CSS.escape(t.id)+'"]');
     animated(t.className==='slot'?unit:unit?.querySelector('.pet'),t.frames,{duration:t.duration,easing:t.easing??'ease-in-out'});
   }
 }
 if(reduced)return;
 fx.forEach((q,i)=>{
  let k=[],options={duration:q.d,delay:q.delay||0};
  const target=scene.querySelector('[data-fx="'+i+'"]');
  const slide=(x,y=0,rot=0,scale=1)=>`translate(-50%,-50%) translate(${x}cqw,${y}cqw) rotate(${rot}deg) scale(${scale})`;
  if(q.type==='projectile')k=projectileKeyframes(q);
  if(q.type==='projectileContact'){
   k=[{transform:slide(0,0,0,.4),opacity:1},{transform:slide(0,0,15,1),opacity:.9,offset:.3},{transform:slide(0,0,30,1.35),opacity:0}];
  }
  if(q.type==='damage')k=[{transform:slide(0,0,0,1.15),opacity:1},{transform:slide(0,-2),opacity:1,offset:.58},{transform:slide(0,-3),opacity:0}];
  if(q.type==='flash')k=[{transform:slide(0,0,0,.8),opacity:1},{transform:slide(0,0,0,1.4),opacity:.88,offset:.32},{transform:slide(0,0,0,2),opacity:0}];
  if(q.type==='blockText')k=[{transform:slide(0),opacity:1},{transform:slide(0,-1.4),opacity:1,offset:.65},{transform:slide(0,-2),opacity:0}];
  if(q.type==='shieldPulse'||q.type==='shieldBreak'){
   const broken=q.type==='shieldBreak', max=broken?1.28:1.09;
   k=[{transform:slide(0,0,0,.8),opacity:1},{transform:slide(0,0,broken?9:0,max),opacity:1,offset:.34},{transform:slide(0,0,broken?21:0,max+.13),opacity:0}];
  }
  if(q.type==='ghost'){
   k=[{transform:slide(0),opacity:1},{transform:slide(.22*q.dx,.68*q.dy,-80*Math.sign(q.dx),1),opacity:1,offset:.24},{transform:slide(q.dx,q.dy,q.rotation,.86),opacity:1,offset:.83},{transform:slide(q.dx,q.dy,q.rotation,.7),opacity:0}];
   options.duration=q.d;
  }
  if(q.type==='summonLand')k=[{transform:slide(0,0,0,.45),opacity:0},{transform:slide(0,0,0,.92),opacity:.8,offset:.27},{transform:slide(0,-.25,0,1.36),opacity:0}];
  if(q.type==='throw')k=throwKeyframes(q);
  if(q.type==='star'){k=[{transform:slide(0,0,0,.65),opacity:0},{transform:slide(0,0,25,1.04),opacity:1,offset:.35},{transform:slide(0,-2,50,.8),opacity:0}];}
  if(q.type==='smoke'){k=[{transform:slide(0,0,0,.65),opacity:0},{transform:slide(.03*q.dx,-.7,0,1.04),opacity:.77,offset:.24},{transform:slide(.22*q.dx,-2.5,0,1.6),opacity:0}];}
  animated(target,k,options);
 });
}
function schedule(){
 clearTimeout(timer);timer=null;
 if(view!=='game'||s?.phase!=='result'||paused||dialog.open)return;
 const f=s.lastBattle.frames[index];
 if(index<s.lastBattle.frames.length-1){
  startedAt=performance.now();
  timer=setTimeout(()=>{startedAt=null;index++;cursor=0;replay();schedule();},Math.max(0,(frameDuration(f)-cursor)/speed));
 }else if(autoplay)timer=setTimeout(()=>act({type:'continue'}),700);
}
function end(){
 app.className='screen home';
 scene.innerHTML='<section class="overlay result" aria-label="탐험 결과"><div><h2>'+(s.wins>=10?'🏆 10승 달성':'탐험 종료')+'</h2><p>'+s.wins+'승 '+s.losses+'패 '+s.draws+'무 · '+s.round+'턴</p><div class="buttonrow">'+btn('다시 시작','arena')+btn('메인 메뉴','home',{cls:'slab alt'})+'</div></div></section>';
}
function draw(){
 const previous=document.activeElement;
 const focused=app.contains(previous)?previous.dataset:null;
 renderHUD();
 if(view==='home')home();
 else if(view==='pack')pack();
 else if(s.phase==='shop')shop();
 else if(s.phase==='result')replay();
 else end();
 if(!focused)return;
 const {cmd,area,i,tactic}=focused;
 const buttons=app.querySelectorAll('button:not(:disabled)');
 const next=Array.from(buttons).find(b=>b.dataset.cmd===cmd&&b.dataset.area===area&&
   b.dataset.i===i&&b.dataset.tactic===tactic);
 if(next)next.focus({preventScroll:true});
 else app.querySelector('[data-cmd="continue"], [data-cmd="battle"]:not(:disabled), [data-cmd="roll"]:not(:disabled)')?.focus({preventScroll:true});
}
function act(a){
 try{s=step(s,a);}catch(e){msg(e.message);return false;}
 save();selected=null;clear();
 if(a.type==='battle'){index=0;cursor=0;paused=false;draw();schedule();}
 else draw();
 return true;
}
function choose(area,i){
 if(view!=='game'||s.phase!=='shop')return;
 if(area==='team'&&selected){
  if(selected.area==='team'&&selected.i===i){selected=null;draw();return;}
  const a=target(selected,i);if(a){act(a);return;}
 }
 if(!item(area,i))return;
 if(selected?.area===area&&selected.i===i)selected=null;else selected={area,i};
 msg('');draw();
 scene.querySelector('[data-area="'+area+'"][data-i="'+i+'"]')?.focus({preventScroll:true});
}
const db=(name,cmd)=>'<button type="button" class="dlg-btn" data-cmd="'+cmd+'">'+name+'</button>';
function show(html){
 clear();
 body.innerHTML=html;
 body.querySelector('h2').id='dialog-title';
 if(!dialog.open)dialog.showModal();
 body.querySelector('button, select, input')?.focus({preventScroll:true});
}
dialog.addEventListener('close',()=>{
 if(view==='game'&&s?.phase==='result'&&timer===null&&!dialog.open){replay();schedule();}
});
function arena(){
 const hasActiveRun=s&&s.phase!=='ended';
 show('<h2>아레나</h2><p>10승에 도전하세요. 상대는 기기에서 생성됩니다.</p>'
 +'<form id="start-run"><label class="form-label">팩<select name="pack"><option value="standard">기본 팩</option><option value="weekly">주간 팩</option><option value="custom">나만의 팩</option></select></label><label class="form-label">난이도<select name="mode"><option value="arena">기본</option><option value="hard">도전</option></select></label><label class="form-label">시드 (선택)<input name="seed" maxlength="72" autocomplete="off"></label>'
 +(hasActiveRun?'<p>새 아레나를 시작하면 기존 진행을 새 탐험으로 바꿉니다.</p>':'')
 +'<button class="dlg-btn" type="submit">'+(hasActiveRun?'기존 진행 교체 후 시작':'시작')+'</button></form>');
 body.querySelector('form').addEventListener('submit',e=>{
  e.preventDefault();const x=new FormData(e.currentTarget), p=x.get('pack');
  s=createRun(String(x.get('seed')).trim()||randomSeed(),x.get('mode'),p==='custom'?saveSlot.loadPack():p==='weekly'?weeklyPack(weekKey()):null);
  view='game';index=0;cursor=0;paused=false;selected=null;save();dialog.close();draw();
  scene.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
 });
}
function menu(){
 show('<h2>메뉴</h2><p>가로 전체 화면을 선택하면 게임판이 더 크게 보입니다.</p><div class="modal-actions">'+db('메인 메뉴','home')+db('새 아레나','arena')+db('나만의 팩','pack')+db('동물 도감','catalog')+db('가로 전체 화면','fullscreen')+'</div><p>구매: 상점 → 팀. 합치기: 같은 동물 위로. 팀의 오른쪽이 선두입니다.</p>');
}
function catalog(){
 const row=(id)=>{const a=disp(id);return '<div class="pack-item selected" title="'+esc(a.tip)+'">'+art(id,a.icon)+'<b>'+esc(a.name)+'</b></div>';};
 show('<h2>동물과 음식 도감</h2>'+[1,2,3,4,5,6].map(t=>'<section class="pack-tier"><h3>티어 '+t+'</h3><div class="pack-pets">'+[...allPets,...allFoods].filter(k=>disp(k).tier===t).map(row).join('')+'</div></section>').join(''));
}
let draft=null;
function pack(reset=false){
 if(reset||!draft)draft=saveSlot.loadPack();
 const row=(id,type)=>{const a=disp(id),included=draft[type].includes(id);return '<button type="button" class="pack-item'+(included?' selected':'')+'" data-pack-type="'+type+'" data-id="'+id+'" aria-label="'+esc(a.name)+'" aria-pressed="'+included+'" title="'+esc(a.tip)+'">'+art(id,a.icon)+'<b>'+esc(a.name)+'</b></button>';};
 const group=(t,type,list,label)=>{
   const ids=list.filter(k=>disp(k).tier===t), chosen=ids.filter(k=>draft[type].includes(k)).length;
   return '<section class="pack-tier"><h3><span aria-hidden="true">'+(chosen===ids.length?'☑':'□')+'</span> 티어 '+t+' '+label+' ('+chosen+' / '+ids.length+')</h3><div class="pack-pets">'+ids.map(k=>row(k,type)).join('')+'</div></section>';
 };
 const top=scene.querySelector('.pack-scroll')?.scrollTop||0;
 app.className='screen packview';
 scene.innerHTML='<section class="pack-screen" aria-label="나만의 팩"><h1>나만의 팩</h1><div class="pack-scroll">'+[1,2,3,4,5,6].map(t=>group(t,'pets',allPets,'동물')+group(t,'foods',allFoods,'음식')).join('')+'</div><div class="pack-actions">'+btn('뒤로','packBack',{cls:'slab alt'})+'<span>티어마다 동물과 음식을 하나 이상 골라 주세요.</span>'+btn('팩 저장','savePack',{disabled:!validatePack(draft)})+'</div></section>';
 scene.querySelector('.pack-scroll').scrollTop=top;
}
async function fullscreen(){
 try{
  if(!document.fullscreenElement){await $('#app').requestFullscreen?.();await screen.orientation?.lock?.('landscape');}else await document.exitFullscreen?.();
 }catch{msg('기기를 옆으로 돌리면 가로 게임판을 볼 수 있어요.');}
}
function command(type,button){
 if(type==='menu'){menu();return;}
 if(type==='arena'){arena();return;}
 if(type==='catalog'){catalog();return;}
 if(type==='pack'){if(dialog.open)dialog.close();packReturn=view;view='pack';clear();draft=null;draw();scene.querySelector('[data-cmd="packBack"]').focus();return;}
 if(type==='packBack'){view=packReturn;draw();if(s?.phase==='result')schedule();return;}
 if(type==='savePack'&&validatePack(draft)){
  if(!saveSlot.storePack(draft)){msg('팩을 저장할 수 없어요. 편집 내용은 이 화면에 남아 있어요.');return;}
  view=packReturn;draw();msg('팩을 저장했어요.');if(s?.phase==='result')schedule();return;
 }
 if(type==='fullscreen'){if(dialog.open)dialog.close();fullscreen();return;}
 if(type==='home'){if(dialog.open)dialog.close();selected=null;view='home';draw();return;}
 if(type==='resume'&&s){view='game';if(s.phase==='result'){index=s.lastBattle.frames.length-1;cursor=0;}draw();return;}
 if(view!=='game')return;
 if(type==='rewind'){resetCursor();index=0;replay();schedule();return;}
 if(type==='pause'){clear();paused=!paused;replay();schedule();return;}
 if(type==='autoplay'){clear();autoplay=!autoplay;replay();schedule();return;}
 if(type==='speed'){clear();speed=speed===1?2:1;replay();schedule();return;}
 if(type==='skip'){resetCursor();index=s.lastBattle.frames.length-1;replay();schedule();return;}
 if(type==='tactic'){act({type,tactic:button.dataset.tactic});return;}
 if(type==='freeze'&&selected){act({type,area:selected.area,i:selected.i});return;}
 if(type==='sell'&&selected){act({type,i:selected.i});return;}
 act({type});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(e.detail>0&&scene.contains(b)&&performance.now()<suppressUntil)return;
 if(b.dataset.packType){
  const from=draft[b.dataset.packType], i=from.indexOf(b.dataset.id);
  if(i>=0)from.splice(i,1);else from.push(b.dataset.id);
  pack();
  scene.querySelector('[data-id="'+b.dataset.id+'"]')?.focus({preventScroll:true});
  return;
 }
 if(b.dataset.cmd){command(b.dataset.cmd,b);return;}
 if(b.dataset.area)choose(b.dataset.area,Number(b.dataset.i));
});
scene.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button[data-area]');
 if(!b||b.disabled||view!=='game'||s.phase!=='shop'||e.button!==0)return;
 const area=b.dataset.area, i=Number(b.dataset.i);
 if(!item(area,i))return;
 gesture={id:e.pointerId,area,i,x:e.clientX,y:e.clientY};
});
window.addEventListener('pointerup',e=>{
 if(!gesture||gesture.id!==e.pointerId)return;
 const g=gesture;gesture=null;
 if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;
 suppressUntil=performance.now()+180;
 const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');
 if(t?.dataset.area==='team'){
  const a=target(g,Number(t.dataset.i));if(a){act(a);return;}
 }
 if(t?.dataset.cmd==='sell'&&g.area==='team'){act({type:'sell',i:g.i});return;}
 if(t?.dataset.cmd==='freeze'&&['shop','food'].includes(g.area)){act({type:'freeze',i:g.i,area:g.area});return;}
 selected={area:g.area,i:g.i};draw();
});
window.addEventListener('pointercancel',()=>{gesture=null;});
$('#rotate').onclick=fullscreen;
draw();
msg({
 recovered:'이전 자동 저장에서 진행을 복구했어요.',
 damaged:'저장 파일이 손상되어 이전 진행을 열 수 없어요.',
 unavailable:'이 브라우저에서 자동 저장을 사용할 수 없어요.'
}[restored.status]);
