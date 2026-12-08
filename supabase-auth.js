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
#auth-overlay{position:fixed;inset:0;background:#141414;z-index:1000;display:flex;align-items:center;justify-content:center;padding:12px}
.auth-box{background:#2a2a2a;border:1px solid #444;width:100%;max-width:340px;padding:18px;display:flex;flex-direction:column;gap:10px}
.auth-box h1{font:normal 24px Georgia,serif;color:#eab308;text-align:center}
.auth-box label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#aaa}
.auth-box input{background:#222;border:1px solid #444;color:#fff;padding:7px;font-size:14px}
.auth-tabs{display:flex;gap:4px}
.auth-tabs button{flex:1;background:#1e1e1e;border:1px solid #444;color:#aaa;padding:7px;cursor:pointer;font-weight:bold;text-transform:uppercase;font-size:12px}
.auth-tabs button.active{background:#333;color:#eab308;border-top:2px solid #eab308}
#auth-msg{min-height:16px;font-size:12px;color:#ef4444}
#auth-msg.ok{color:#22c55e}
#auth-go{background:#2563eb;border:1px solid #1d4ed8;color:#fff;padding:9px;font-weight:bold;cursor:pointer;text-transform:uppercase}
#auth-go:disabled{opacity:.5;cursor:wait}
.user-chip{background:#222;border:1px solid #444;padding:4px 10px;font-size:12px;display:flex;gap:8px;align-items:center}
.user-chip .save-state{font-size:10px;color:#9ca3af}`;
document.head.appendChild(css);

const ov=document.createElement('div'); ov.id='auth-overlay';
ov.innerHTML=`<div class="auth-box"><h1>Empire Forge</h1>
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
