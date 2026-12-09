/* Empire Forge - Supabase login / sign up + cloud save.
   Load AFTER the main game <script>, at the end of <body>. */
(function(){
const SB_URL='https://jpnpckeytfpjxkhokqmd.supabase.co';
const SB_KEY='sb_publishable_c5smsyOgGrTrpcN_eMjdOA_TU_68qF_';
const sb=window.supabase.createClient(SB_URL,SB_KEY);
const toEmail=id=>id.toLowerCase()+'@empireforge.game';   // Player ID -> internal email
let mode='login', user=null, playerId='', loaded=false, timer=null, saving=false, again=false;

// ---------- UI ----------
const css=document.createElement('style');
css.textContent=`
#auth-overlay{position:fixed;inset:0;background:#05060d;z-index:1000;display:flex;align-items:center;justify-content:center;padding:12px;overflow:hidden}
#auth-overlay::before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 35%,rgba(0,0,0,.8) 100%)}
.auth-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}
.auth-img{position:absolute;inset:-4%;background:#05060d url('login-bg.svg') center/cover no-repeat;animation:kenburns 28s ease-in-out infinite alternate}
@keyframes kenburns{from{transform:scale(1) translate(0,0)}to{transform:scale(1.08) translate(-1.5%,1%)}}
.auth-scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.2) 0 1px,transparent 1px 3px)}
.auth-flash{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 50% 85%,rgba(255,210,130,.6),rgba(255,120,40,.18) 50%,transparent 75%);animation:aflash 6s infinite}
@keyframes aflash{0%,88%,100%{opacity:0}89%{opacity:1}91%{opacity:.1}92%{opacity:.85}96%{opacity:0}}
.jet{position:absolute;left:0;top:var(--y);width:130px;height:40px;rotate:var(--rot,0deg);animation:jetfly var(--t) linear infinite;animation-delay:var(--d);filter:drop-shadow(0 0 7px #ff7a1a)}
.jet svg{position:absolute;left:0;top:0}
.jet::before{content:"";position:absolute;right:118px;top:18px;width:420px;height:3px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.6));filter:blur(1px)}
.jet.r{animation-name:jetflyr}
.jet.r svg{transform:scaleX(-1)}
.jet.r::before{right:auto;left:118px;background:linear-gradient(270deg,transparent,rgba(255,255,255,.6))}
@keyframes jetfly{from{transform:translateX(-650px)}to{transform:translateX(calc(100vw + 250px))}}
@keyframes jetflyr{from{transform:translateX(calc(100vw + 650px))}to{transform:translateX(-300px)}}
.bomb{position:absolute;left:var(--x);top:-30px;width:8px;height:22px;border-radius:4px 4px 2px 2px;background:linear-gradient(#666,#222);opacity:0;animation:bombdrop var(--t) cubic-bezier(.5,0,1,.7) infinite;animation-delay:var(--d)}
.bomb::after{content:"";position:absolute;left:3px;bottom:100%;width:2px;height:90px;background:linear-gradient(transparent,rgba(255,160,60,.8))}
@keyframes bombdrop{0%{opacity:1;transform:translateY(0) rotate(6deg)}32%{opacity:1;transform:translateY(82vh) rotate(6deg)}33%,100%{opacity:0;transform:translateY(82vh)}}
.boom{position:absolute;left:var(--x);top:82vh;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;opacity:0;background:radial-gradient(circle,#fff 0,#ffd24a 30%,#ff5a1a 60%,transparent 72%);animation:boom var(--t) ease-out infinite;animation-delay:var(--d)}
.boom::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:1px solid rgba(255,210,140,.85)}
@keyframes boom{0%,32%{opacity:0;transform:scale(0)}33%{opacity:1;transform:scale(2)}48%{opacity:.9;transform:scale(16)}62%,100%{opacity:0;transform:scale(24)}}
.ember{position:absolute;bottom:-10px;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;background:#ff9a3c;box-shadow:0 0 6px #ff6a1a;opacity:0;animation:rise var(--t) linear infinite;animation-delay:var(--d)}
@keyframes rise{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-90vh)}}

.auth-box{position:relative;z-index:5;width:100%;max-width:360px;padding:26px 22px 20px;display:flex;flex-direction:column;gap:12px;
 background:linear-gradient(160deg,rgba(34,34,40,.82),rgba(12,12,16,.9));backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
 border:1px solid rgba(234,179,8,.45);box-shadow:0 0 0 1px #000,0 0 40px rgba(234,120,8,.35),0 20px 60px rgba(0,0,0,.8);animation:boxin .8s ease-out}
@keyframes boxin{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}
.auth-box::before,.auth-box::after{content:"";position:absolute;width:18px;height:18px;border:2px solid #eab308}
.auth-box::before{top:-1px;left:-1px;border-right:0;border-bottom:0}
.auth-box::after{bottom:-1px;right:-1px;border-left:0;border-top:0}
.auth-box h1{font:normal 36px Impact,Haettenschweiler,'Arial Narrow Bold',sans-serif;letter-spacing:6px;text-transform:uppercase;text-align:center;
 background:linear-gradient(#fff3b0,#eab308 55%,#b45309);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(234,120,8,.65))}
.auth-sub{text-align:center;font-size:10px;letter-spacing:5px;color:#9ca3af;text-transform:uppercase;margin-top:-8px}
.auth-box label{display:flex;flex-direction:column;gap:4px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#b8b8b8}
.auth-box input{background:rgba(0,0,0,.55);border:1px solid #555;color:#fff;padding:9px;font-size:14px;outline:none;transition:border-color .2s,box-shadow .2s}
.auth-box input:focus{border-color:#eab308;box-shadow:0 0 10px rgba(234,179,8,.45)}
.auth-tabs{display:flex;gap:4px}
.auth-tabs button{flex:1;background:rgba(0,0,0,.5);border:1px solid #555;color:#aaa;padding:8px;cursor:pointer;font-weight:bold;text-transform:uppercase;font-size:12px;letter-spacing:1px;transition:all .2s}
.auth-tabs button:hover{color:#fff;border-color:#888}
.auth-tabs button.active{background:rgba(234,179,8,.15);color:#eab308;border-color:#eab308;box-shadow:inset 0 2px 0 #eab308}
#auth-msg{min-height:16px;font-size:12px;color:#ef4444}
#auth-msg.ok{color:#22c55e}
#auth-go{position:relative;overflow:hidden;background:linear-gradient(#dc2626,#991b1b);border:1px solid #f87171;color:#fff;padding:11px;font-weight:bold;letter-spacing:3px;cursor:pointer;text-transform:uppercase;box-shadow:0 0 18px rgba(220,38,38,.55);transition:transform .15s,box-shadow .2s}
#auth-go:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 0 28px rgba(255,80,40,.85)}
#auth-go::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);transform:skewX(-20deg);animation:sheen 3s infinite}
@keyframes sheen{0%{left:-60%}60%,100%{left:130%}}
#auth-go:disabled{opacity:.5;cursor:wait}
.user-chip{background:#222;border:1px solid #444;padding:4px 10px;font-size:12px;display:flex;gap:8px;align-items:center}
.user-chip .save-state{font-size:10px;color:#9ca3af}`;
document.head.appendChild(css);

// animated war scenery layered over login-bg.svg: jets, falling bombs, explosions, embers, flashes
const R=(a,b)=>a+Math.random()*(b-a);
const JET='<svg width="130" height="40" viewBox="-70 -20 140 40"><path d="M70,0 L36,-4 L-6,-5 L-34,-17 L-44,-17 L-34,-4 L-52,-3 L-52,3 L-34,4 L-44,17 L-34,17 L-6,5 L36,4Z" fill="#0b0b10"/><ellipse cx="-56" cy="0" rx="12" ry="3" fill="#ffb347"/></svg>';
let fx='<div class="auth-img"></div><div class="auth-flash"></div>';
for(let i=0;i<4;i++) fx+=`<div class="jet${i%2?' r':''}" style="--y:${Math.round(R(4,42))}%;--t:${R(9,17).toFixed(1)}s;--d:${(i*3.2).toFixed(1)}s;--rot:${i%2?-4:3}deg">${JET}</div>`;
for(let i=0;i<10;i++){ const v=`--x:${R(4,96).toFixed(1)}%;--t:${R(4,8).toFixed(1)}s;--d:${R(0,6).toFixed(1)}s`; fx+=`<i class="bomb" style="${v}"></i><i class="boom" style="${v}"></i>`; }
for(let i=0;i<30;i++) fx+=`<i class="ember" style="--x:${R(0,100).toFixed(1)}%;--s:${R(2,5).toFixed(1)}px;--t:${R(5,11).toFixed(1)}s;--d:${R(0,10).toFixed(1)}s;--dx:${Math.round(R(-120,120))}px"></i>`;
fx+='<div class="auth-scan"></div>';

const ov=document.createElement('div'); ov.id='auth-overlay';
ov.innerHTML=`<div class="auth-bg">${fx}</div>
<div class="auth-box"><h1>Empire Forge</h1><div class="auth-sub">Modern Warfare Strategy</div>
 <div class="auth-tabs"><button id="at-login" class="active">Log in</button><button id="at-signup">Sign up</button></div>
 <label>Player ID<input id="auth-id" autocomplete="username" maxlength="20" placeholder="3-20 letters, numbers, _"></label>
 <label>Password<input id="auth-pw" type="password" autocomplete="current-password" placeholder="min 6 characters"></label>
 <label id="auth-pw2-wrap" style="display:none">Confirm password<input id="auth-pw2" type="password" autocomplete="new-password"></label>
 <div id="auth-msg"></div><button id="auth-go">Log in</button></div>`;
document.body.appendChild(ov);
const $=id=>document.getElementById(id);
const msg=(t,ok)=>{ const m=$('auth-msg'); m.textContent=t||''; m.className=ok?'ok':''; };

function setMode(m){
  mode=m; msg('');
  $('at-login').classList.toggle('active',m==='login'); $('at-signup').classList.toggle('active',m==='signup');
  $('auth-pw2-wrap').style.display=m==='signup'?'flex':'none';
  $('auth-go').textContent=m==='signup'?'Create account':'Log in';
  $('auth-pw').autocomplete=m==='signup'?'new-password':'current-password';
}
$('at-login').onclick=()=>setMode('login'); $('at-signup').onclick=()=>setMode('signup');
$('auth-go').onclick=submit;
ov.addEventListener('keydown',e=>{ if(e.key==='Enter') submit(); });

const chip=document.createElement('div'); chip.className='user-chip'; chip.style.display='none';
chip.innerHTML=`<span id="chip-name"></span><span class="save-state" id="chip-save"></span><button class="btn small" id="chip-out">Log out</button>`;
const td=document.querySelector('.turn-display'); td.parentNode.insertBefore(chip,td);
$('chip-out').onclick=async()=>{ if(timer){ clearTimeout(timer); await saveNow(); } await sb.auth.signOut(); location.reload(); };
const status=t=>{ $('chip-save').textContent=t; };

// ---------- auth ----------
async function submit(){
  const id=$('auth-id').value.trim(), pw=$('auth-pw').value;
  if(!/^[A-Za-z0-9_]{3,20}$/.test(id)) return msg('Player ID: 3-20 letters, numbers or _ only.');
  if(pw.length<6) return msg('Password must be at least 6 characters.');
  if(mode==='signup'&&pw!==$('auth-pw2').value) return msg('Passwords do not match.');
  $('auth-go').disabled=true; msg('Please wait...',true);
  try{
    if(mode==='signup'){
      const {data,error}=await sb.auth.signUp({email:toEmail(id),password:pw,options:{data:{player_id:id}}});
      if(error) throw error;
      if(!data.session) throw new Error('Supabase still requires email confirmation. Turn off "Confirm email" in Authentication > Providers > Email.');
      await begin(data.user,true);
    } else {
      const {data,error}=await sb.auth.signInWithPassword({email:toEmail(id),password:pw});
      if(error) throw new Error(/invalid/i.test(error.message)?'Wrong Player ID or password.':error.message);
      await begin(data.user,false);
    }
  }catch(e){
    msg(/already registered|already exists/i.test(e.message)?'That Player ID is taken.':e.message);
  }finally{ $('auth-go').disabled=false; }
}

// ---------- save / load ----------
function snapshot(){
  const copy=Object.assign({},state,{
    otherCities:state.otherCities.filter(c=>!c.remote),
    alliances:Object.fromEntries(Object.entries(state.alliances).filter(([k,a])=>!a.remote))
  });
  const s=JSON.parse(JSON.stringify(copy));
  Object.values(s.alliances).forEach(a=>{ if(a.diplomacy) Object.keys(a.diplomacy).forEach(k=>{ if(k.startsWith('p_')) delete a.diplomacy[k]; }); });
  delete s.mapView; delete s.mapNat; delete s.lastReport;
  s._nextRoleId=nextRoleId; s._proposalIdCounter=proposalIdCounter; s._townIdCounter=townIdCounter; s._flightIdCounter=flightIdCounter;
  return s;
}
function applySave(s){
  nextRoleId=s._nextRoleId||nextRoleId; proposalIdCounter=s._proposalIdCounter||proposalIdCounter;
  const tid=s._townIdCounter||1, fid=s._flightIdCounter||1;
  delete s._nextRoleId; delete s._proposalIdCounter; delete s._townIdCounter; delete s._flightIdCounter;
  Object.assign(state,s);
  let mx=0;
  [...state.cities,...state.otherCities].forEach(c=>(c.towns||[]).forEach(t=>{ if(t.est===undefined) t.est=0; const n=+String(t.id).replace(/\D/g,''); if(n>mx) mx=n; }));
  townIdCounter=Math.max(tid,mx+1); flightIdCounter=Math.max(fid,flightIdCounter);
  state.mapView={zoom:1,panX:0,panY:0,initialized:false};
  state.activeCityIndex=Math.min(state.activeCityIndex||0,state.cities.length-1);
  [...state.cities,...state.otherCities].forEach(c=>{ while(c.plots.length<30) c.plots.push(null); });
  state.occupations=state.occupations||[];
  state.lastReport=null;
}
async function begin(u,isNew){
  user=u; playerId=(u.user_metadata&&u.user_metadata.player_id)||'Player';
  if(!isNew){
    const {data,error}=await sb.from('game_saves').select('state').eq('user_id',u.id).maybeSingle();
    if(error) throw error;
    if(data&&data.state) applySave(data.state); else isNew=true;
  }
  await loadWorld();
  if(isNew) setupNewPlayer();
  loaded=true;
  if(isNew){
    for(let i=0;i<6;i++){
      const err=await publishWorld(true);
      if(!err) break;
      if(err.code==='23505'){ await loadWorld(); const p=pickSpawn(); if(p) relocateCapital(p[0],p[1]); }
      else { console.error(err); break; }
    }
    await saveNow();
  } else { publishWorld(true).then(e=>{ if(e) console.error(e); }); }
  $('chip-name').textContent=playerId; chip.style.display='flex'; status('Saved');
  ov.style.display='none'; renderAll();
  setInterval(poll,20000);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) poll(); });
}
async function saveNow(){
  if(!user||!loaded) return;
  if(saving){ again=true; return; }
  saving=true; status('Saving...');
  const snap=snapshot();
  const {error}=await sb.from('game_saves').upsert({user_id:user.id,state:snap,turn:snap.turn,updated_at:new Date().toISOString()},{onConflict:'user_id'});
  saving=false; status(error?'Save failed!':'Saved');
  publishWorld(false).then(e=>{ if(e) console.error(e); });
  if(error) console.error(error);
  if(again){ again=false; saveNow(); }
}
function scheduleSave(){ if(!loaded) return; status('Unsaved...'); clearTimeout(timer); timer=setTimeout(()=>{ timer=null; saveNow(); },1200); }

// ---------- multiplayer world ----------
let worldSig='', worldRemoteSig='';
function pickSpawn(){
  const mine=state.cities[0], others=state.otherCities;
  for(const gap of [8,7,5]){
    const cands=[];
    for(let x=-CX0;x<=CX0;x++) for(let y=-CY0;y<=CY0;y++){
      if(terrainAt(x,y)!=='land') continue;
      if(others.some(o=>Math.max(Math.abs(o.x-x),Math.abs(o.y-y))<gap)) continue;
      let land=0; for(let dx=-3;dx<=3;dx++) for(let dy=-3;dy<=3;dy++) if(terrainAt(x+dx,y+dy)==='land') land++;
      if(land>=30) cands.push([x,y]);
    }
    if(cands.length) return cands[Math.floor(Math.random()*cands.length)];
  }
  return null;
}
function relocateCapital(x,y){
  const c=state.cities[0];
  c.x=x; c.y=y; c.isCoastal=isCoastalCell(x,y); c.name=playerId+"'s Capital";
  c.towns=[]; spawnProvinceTowns(c,INIT_PROVINCE_TOWNS);
}
function setupNewPlayer(){
  const c=state.cities[0], a=state.alliances[state.playerAllianceId];
  state.playerMemberName=playerId;
  a.memberRoles={[playerId]:'r1'};
  a.name=playerId+"'s Dominion";
  a.ticker=(playerId.replace(/[^A-Za-z0-9]/g,'').slice(0,3).toUpperCase())||'YOU';
  const tooClose=state.otherCities.some(o=>Math.max(Math.abs(o.x-c.x),Math.abs(o.y-c.y))<8);
  if(tooClose){ const p=pickSpawn(); if(p) relocateCapital(p[0],p[1]); else alert('The world is full near spawn.'); }
}
async function publishWorld(force){
  if(!user||!loaded) return null;
  const a=state.alliances[state.playerAllianceId];
  const rows=state.cities.map(c=>({user_id:user.id,city_id:c.id,player_id:playerId,name:c.name,x:c.x,y:c.y,
    alliance_name:a.name,ticker:a.ticker,color:a.color,
    towns:(c.towns||[]).map(t=>({n:t.name,x:t.x,y:t.y,est:t.est||0}))}));
  const sig=JSON.stringify(rows);
  if(!force&&sig===worldSig) return null;
  const {error}=await sb.from('world_cities').upsert(rows,{onConflict:'user_id,city_id'});
  if(error) return error;
  worldSig=sig;
  await sb.from('world_cities').delete().eq('user_id',user.id).not('city_id','in','('+rows.map(r=>r.city_id).join(',')+')');
  return null;
}
async function loadWorld(){
  const {data,error}=await sb.from('world_cities').select('*').neq('user_id',user.id);
  if(error){ console.error(error); return false; }
  const sig=JSON.stringify(data);
  if(sig===worldRemoteSig) return false;
  worldRemoteSig=sig;
  state.otherCities=state.otherCities.filter(c=>!c.remote);
  Object.keys(state.alliances).forEach(k=>{ if(state.alliances[k].remote) delete state.alliances[k]; });
  const snapTaken=[...START_TAKEN], snapId=townIdCounter;
  data.forEach(r=>{
    const aid='p_'+r.user_id.slice(0,8), cid='u'+r.user_id.slice(0,8)+'_'+r.city_id;
    let al=state.alliances[aid];
    if(!al) al=state.alliances[aid]={id:aid,name:r.alliance_name||r.player_id,ticker:r.ticker||'???',color:r.color||'#888888',isPlayer:false,remote:true,desc:'',diplomacy:{},members:[]};
    const c=makeTown(cid,r.name,r.x,r.y,false,aid);
    c.towns=(r.towns||[]).map((t,i)=>({id:'rt_'+cid+'_'+i,cityId:cid,name:t.n,x:t.x,y:t.y,est:t.est||0,plots:Array(7).fill(null),constructionQueue:[],jets:0,jetFuel:0,wingFuel:0,remote:true}));
    c.remote=true; c.ownerName=r.player_id; c.maxDef=c.defense=500;
    al.members.push(cid);
    state.otherCities.push(c);
  });
  START_TAKEN.clear(); snapTaken.forEach(k=>START_TAKEN.add(k)); townIdCounter=snapId;
  return true;
}
async function poll(){
  if(!user||!loaded||document.hidden) return;
  const changed=await loadWorld();
  if(changed&&!document.getElementById('alliance-desc-editor')) origRenderAll();
}

// Every change in the game already calls renderAll(), so hook saving there.
const origRenderAll=renderAll;
renderAll=function(){ origRenderAll(); scheduleSave(); };
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&timer){ clearTimeout(timer); timer=null; saveNow(); } });

// ---------- restore existing session ----------
(async()=>{
  const {data}=await sb.auth.getSession();
  if(data.session){ try{ await begin(data.session.user,false); }catch(e){ console.error(e); msg('Could not load your save: '+e.message); } }
})();
})();
