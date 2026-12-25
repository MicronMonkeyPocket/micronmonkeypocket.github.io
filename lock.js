// 開啟時上鎖：密碼（必要）加 Face ID／指紋（選用）。設定只存在這台裝置。
// 這是防止別人拿到手機時看到畫面，不是加密；真正的資料由帳號密碼和資料庫規則保護
const LOCK=(()=>{const K='mgg-lock',te=new TextEncoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 let cfg=null,away=0,bad=0,forgot=()=>{};try{cfg=JSON.parse(localStorage.getItem(K))}catch{}
 const save=()=>{cfg?localStorage.setItem(K,JSON.stringify(cfg)):localStorage.removeItem(K)},hash=async(pin,salt)=>b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:un(salt),iterations:150000},await crypto.subtle.importKey('raw',te.encode(pin),'PBKDF2',false,['deriveBits']),256));
 const box=document.getElementById('lock'),msg=t=>{box.querySelector('#lk-m').textContent=t},open=()=>document.documentElement.classList.contains('locked');
 const unlock=()=>{bad=0;document.documentElement.classList.remove('locked');if(box.open)box.close()};
 async function tryPin(){const i=box.querySelector('#lk-p'),v=i.value;if(!cfg||v.length<cfg.n)return;i.value='';if(await hash(v,cfg.salt)===cfg.hash)return unlock();bad++;if(bad>=5){msg('錯太多次，已登出，請重新登入。');LOCK.clear();unlock();return forgot()}msg(`密碼不對，還可以試 ${5-bad} 次`)}
 async function face(){try{await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:un(cfg.face),transports:['internal']}],userVerification:'required',timeout:60000}});unlock()}catch{msg('沒有辨識成功，請再試一次或輸入密碼')}}
 function show(){if(!cfg)return;document.documentElement.classList.add('locked');box.innerHTML=`<div class="lkb"><img src="icons/monkey.svg" alt="" width="92" height="92"><h2>MONEY光光</h2><label><span class="sr">開啟密碼</span><input id="lk-p" type="password" inputmode="numeric" autocomplete="off" maxlength="${cfg.n}" placeholder="輸入 ${cfg.n} 位數密碼"></label><p id="lk-m" role="alert"></p>${cfg.face?'<button class="btn pri" id="lk-f">用 Face ID 或指紋解鎖</button>':''}<button class="lk" id="lk-x">忘記密碼，登出重新登入</button></div>`;
  box.querySelector('#lk-p').oninput=tryPin;const f=box.querySelector('#lk-f');if(f)f.onclick=face;box.querySelector('#lk-x').onclick=()=>{LOCK.clear();unlock();forgot()};if(!box.open)box.showModal();if(!cfg.face)box.querySelector('#lk-p').focus()}
 box.addEventListener('cancel',e=>e.preventDefault());box.addEventListener('close',()=>{if(open()&&cfg)setTimeout(()=>box.open||box.showModal(),0)});
 // 切到別的 App 時先遮住；離開超過 3 分鐘要重新解鎖
 document.addEventListener('visibilitychange',()=>{if(!cfg)return;if(document.hidden){away=Date.now();document.documentElement.classList.add('veil')}else{document.documentElement.classList.remove('veil');if(!open()&&Date.now()-away>18e4)show()}});
 return{get on(){return!!cfg},get face(){return!!cfg?.face},show,hide:unlock,clear(){cfg=null;save()},onForgot(f){forgot=f},
  async set(pin){const salt=b64(crypto.getRandomValues(new Uint8Array(16)));cfg={n:pin.length,salt,hash:await hash(pin,salt),face:cfg?.face};save()},
  async canFace(){try{return!!self.PublicKeyCredential&&location.protocol==='https:'&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()}catch{return false}},
  async addFace(){const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'MONEY光光'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'MONEY光光',displayName:'MONEY光光'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});cfg.face=b64(c.rawId);save()},dropFace(){delete cfg.face;save()}}})();
if(LOCK.on)LOCK.show();
