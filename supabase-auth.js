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
  const s=JSON.parse(JSON.stringify(state));
  delete s.mapView; delete s.mapNat; delete s.lastReport;
  s._nextRoleId=nextRoleId; s._proposalIdCounter=proposalIdCounter;
  return s;
}
function applySave(s){
  nextRoleId=s._nextRoleId||nextRoleId; proposalIdCounter=s._proposalIdCounter||proposalIdCounter;
  delete s._nextRoleId; delete s._proposalIdCounter;
  Object.assign(state,s);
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
  loaded=true;
  if(isNew){ state.playerMemberName=playerId; await saveNow(); }
  $('chip-name').textContent=playerId; chip.style.display='flex'; status('Saved');
  ov.style.display='none'; renderAll();
}
async function saveNow(){
  if(!user||!loaded) return;
  if(saving){ again=true; return; }
  saving=true; status('Saving...');
  const snap=snapshot();
  const {error}=await sb.from('game_saves').upsert({user_id:user.id,state:snap,turn:snap.turn,updated_at:new Date().toISOString()},{onConflict:'user_id'});
  saving=false; status(error?'Save failed!':'Saved');
  if(error) console.error(error);
  if(again){ again=false; saveNow(); }
}
function scheduleSave(){ if(!loaded) return; status('Unsaved...'); clearTimeout(timer); timer=setTimeout(()=>{ timer=null; saveNow(); },1200); }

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
