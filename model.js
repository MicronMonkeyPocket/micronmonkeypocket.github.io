// 計算：全部是純函式，資料放在 S。月份以整數表示：年*12+月-1
const S={months:{},years:{},fixed:{},big:{},cards:{},todos:{},tx:{},settings:{},holdings:{},taxes:{},grants:{},loans:{},props:{},sells:{}};
const QUOTE={map:{}},SNAP={list:[]},MARK={map:{}},SHOT={can:false,list:[]},PUSH={on:false},HIST={map:{},divs:{},ready:false},TARGET={list:[]};
// 盤中價：日期比收盤價新，或同一天但比較晚，才蓋上去。原本的收盤價留在 base
function overlay(l){let ch=false;for(const x of l){const k=x.market+':'+x.symbol,c=QUOTE.map[k],q=c?.base||c;if(!q)continue;const up=x.d>q.d||x.d===q.d&&Date.parse(x.at)>Date.parse(q.updated_at),n=up?{...q,close:+x.price,prev:x.prev!=null?+x.prev:q.d<x.d?q.close:q.prev,d:x.d,at:x.at,base:q}:q;if(n.close!==c.close||n.at!==c.at){QUOTE.map[k]=n;ch=true}}return ch}
// 市場現在有沒有開盤（當地時間，不看國定假日）
const mktOpen=m=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:m==='TW'?'Asia/Taipei':'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value])),t=+p.hour*60+ +p.minute;return!/^S/.test(p.weekday)&&(m==='TW'?t>=540&&t<=835:t>=570&&t<=985)};
const now=new Date();
const ix=s=>{const m=/^(\d{4})-(\d{1,2})/.exec(s||'');return m?m[1]*12+ +m[2]-1:null};
const key=t=>Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0');
const yr=t=>Math.floor(t/12),mo=t=>t%12+1,lab=t=>yr(t)+'/'+mo(t);
const thisM=now.getFullYear()*12+now.getMonth(),doneM=thisM-1;
const num=x=>typeof x==='number'&&isFinite(x)?x:null;
const list=c=>Object.entries(S[c]).map(([id,d])=>({id,...d}));
const cards=()=>list('cards').filter(c=>!c.off).sort((a,b)=>(a.order||0)-(b.order||0));
// 卡費：有分卡就加總，沒有就用一個總數
const cardSum=d=>{const v=Object.values(d?.cards||{}).filter(x=>num(x)!=null);return v.length?v.reduce((a,b)=>a+b,0):num(d?.cardAll)};
const M=t=>S.months[key(t)]||{};
const allM=()=>Object.keys(S.months).map(ix).filter(t=>t!=null).sort((a,b)=>a-b);
const company=()=>S.settings.app?.company||'MU';
// 持股：市值 = 股數 × 最近收盤價（美股再乘匯率）
const fxq=()=>QUOTE.map['FX:USDTWD'],fxNow=()=>fxq()?.close??num(S.years[now.getFullYear()]?.fx)??32;
function hold(h){const f=fxNow(),pf=fxq()?.prev??f;if(h.market==='USD')return{h,px:1,v:h.shares*f,chg:0,fxc:h.shares*(f-pf),pct:null};
 const q=QUOTE.map[h.market+':'+h.symbol];if(!q)return{h,q:null,v:null,chg:0,fxc:0,pct:null};const us=h.market==='US',p=q.prev??q.close,k=us?f:1;
 return{h,q,px:q.close,v:h.shares*q.close*k,chg:h.shares*(q.close-p)*(us?pf:1),fxc:us?h.shares*q.close*(f-pf):0,pct:q.prev?(q.close/q.prev-1)*100:null,cost:num(h.cost)!=null?h.shares*h.cost*k:null}}
// 外幣現金：每個帳戶記原幣金額（h：月份→金額），用當時的匯率換算。沒填開始月份的，當作一直都有
const CUR={USD:'美金',JPY:'日圓',GBP:'英鎊',EUR:'歐元',CNY:'人民幣',HKD:'港幣',AUD:'澳幣',CAD:'加幣',SGD:'新加坡幣',CHF:'瑞士法郎',NZD:'紐幣',KRW:'韓元',THB:'泰銖',MYR:'馬來幣',VND:'越南盾'};
const fcash=()=>(S.settings.fcash?.items||[]).filter(x=>CUR[x.cur]),fcQ=c=>QUOTE.map['FX:'+c+'TWD'];
const fcAmt=(x,t=thisM)=>{if(x.from&&t<ix(x.from))return 0;const k=Object.keys(x.h||{}).sort(),b=k.filter(m=>ix(m)<=t).at(-1)??k[0];return num(x.h?.[b])??0};
const fcRate=(c,t=thisM)=>t>=thisM?fcQ(c)?.close??(c==='USD'?fxNow():null):pxOn('FX:'+c+'TWD',Date.UTC(yr(t),mo(t),0)/864e5)??fcRate(c);
const fcVal=(x,t)=>{const a=fcAmt(x,t),r=fcRate(x.cur,t);return a===0?0:r==null?null:a*r},fcAt=t=>sum(fcash(),x=>fcVal(x,t));
const fcChg=()=>sum(fcash(),x=>{const q=fcQ(x.cur);return q?.prev?fcAmt(x)*(q.close-q.prev):0});
const cashPlus=(v,t)=>fcash().length?(v||0)+fcAt(t):v;
const holds=()=>list('holdings').filter(h=>num(h.shares)).map(hold);
function live(){const a=holds();if(!a.length)return null;const g=f=>a.filter(x=>f(x.h.market)),tw=g(m=>m==='TW'),us=g(m=>m!=='TW');return{a,tw:tw.some(x=>x.v!=null)?sum(tw,x=>x.v):null,us:us.some(x=>x.v!=null)?sum(us,x=>x.v):null,twc:sum(tw,x=>x.chg),usc:sum(us,x=>x.chg),fxc:sum(a,x=>x.fxc),miss:a.filter(x=>x.v==null)}}
// 以前的存款不可考：從哪個月開始才可靠。更早的月份用那個月的數字代替，走勢才不會憑空跳一段
const cashFrom=()=>{const t=ix(S.settings.app?.cashFrom);return t!=null&&num(M(t).cash)!=null?t:null};
// 連續 3 個月以上都是同一個整數，最近才變：多半是暫填的
const cashFake=()=>{if(cashFrom()!=null)return null;const a=Object.keys(S.months).map(ix).filter(t=>t!=null&&num(M(t).cash)!=null).sort((x,y)=>x-y),t=a.pop();if(t==null||a.length<3)return null;const v=M(a.at(-1)).cash;let n=0;while(a.length&&M(a.pop()).cash===v)n++;return n>=3&&v!==M(t).cash&&v>0&&v%1e4===0?{t,n,v}:null};
const get=(t,k)=>{if(k==='card')return cardSum(M(t));if(k==='cash'){const f=cashFrom();if(f!=null&&t<f)return M(f).cash}const v=num(M(t)[k]);if(k!=='tw'&&k!=='us')return v;if(t===thisM){const l=live();if(l&&l[k]!=null)return l[k]}if(v!=null)return v;const s=SNAP.list.filter(x=>x.d.startsWith(key(t))).at(-1);return s&&+s[k]>0?+s[k]:null};
const lastOf=(k,max=thisM)=>{const a=allM().filter(t=>t<=max);if(max>=thisM&&!a.includes(thisM))a.push(thisM);return a.filter(t=>get(t,k)!=null).at(-1)??null};
// ---- 貸款：從最近一次知道的餘額往後推；有寬限期就先只繳利息
const loans=()=>list('loans');
function loanWalk(l,until){const s=ix(l.start)??0,g=num(l.grace)||0,n=num(l.months),rl=(l.rates||[]).filter(x=>ix(x.ym)!=null&&num(x.rate)!=null).sort((a,b)=>ix(a.ym)-ix(b.ym)),rAt=t=>{let v=num(l.rate)||0;for(const x of rl)if(ix(x.ym)<=t)v=num(x.rate);return v/1200},known=num(l.bal)!=null&&ix(l.balYm)!=null,t0=known?ix(l.balYm):s-1;let r=rAt(t0),chg=false,b=known?l.bal:num(l.amount),pay=0;const an=(p,k)=>!p||k<=0?0:r?p*r/(1-(1+r)**-k):p/k;let fixedPay=null;
 if(b==null){const last=n?s+n-1:Infinity;pay=until>=s&&until<=last?(until<s+g?num(l.gracePay)??num(l.pay)??0:num(l.pay)??0):0;return{bal:null,pay}}
 if(until<=t0){const k=until-s;return{bal:until<s?0:known&&until===t0?l.bal:null,pay:until>=s&&!(known&&until===t0&&l.bal<=0)?(k<g?num(l.gracePay)??num(l.pay)??0:num(l.pay)??0):0}}
 for(let t=t0+1;t<=until;t++){if(t<s){pay=0;continue}if(b<=0){pay=0;b=0;continue}const k=t-s,r1=rAt(t);if(r1!==r){r=r1;fixedPay=null;chg=true}const it=b*r;if(k<g)pay=chg?it:num(l.gracePay)??it;else{if(num(l.pay)!=null&&!(chg&&n))pay=l.pay;else{fixedPay??=n?an(b,n-k):0;pay=fixedPay}}pay=Math.min(pay,b+it);b=b+it-pay;if(b<.5)b=0}
 return{bal:until>=s-1?b:0,pay}}
const loanBal=(l,t)=>loanWalk(l,t).bal,loanPayOf=(l,t)=>loanWalk(l,t).pay;
// 還有欠款卻算不出每月還多少
const loanNoPay=l=>num(l.pay)==null&&!num(l.months)&&(loanBal(l,thisM)||0)>0;
const loanAt=t=>{const a=loans().filter(l=>t>=(ix(l.start)??0)).map(l=>loanBal(l,t)).filter(x=>x!=null);return a.length?a.reduce((x,y)=>x+y,0):null};
const loanPay=t=>loans().reduce((s,l)=>s+(loanPayOf(l,t)||0),0);
const loanEndOf=l=>{const s=Math.max(thisM,ix(l.start)??0);if(num(l.bal)==null&&num(l.amount)==null)return num(l.months)?ix(l.start)+l.months-1:null;for(let t=s;t<s+480;t++)if(loanBal(l,t)===0)return t;return null};
const fixedAt=t=>list('fixed').filter(f=>num(f.amount)!=null&&t>=(ix(f.from)??0)&&(!f.to||t<=ix(f.to))&&(f.freq!=='y'||mo(t)===(num(f.month)||1)));
const perYear=f=>(num(f.amount)||0)*(f.freq==='y'?1:12),fixedNow=()=>list('fixed').filter(f=>num(f.amount)!=null&&thisM>=(ix(f.from)??0)&&(!f.to||thisM<=ix(f.to)));
const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+(f(x)||0),0);
const bigAt=t=>list('big').filter(b=>ix(b.ym)===t);
const near=(k,t)=>{const a=lastOf(k,t);return a!=null&&t-a<=6?get(a,k):null};
function flow(t){const pay=get(t,'pay'),espp=get(t,'espp'),card=get(t,'card'),misc=get(t,'misc'),fx=fixedAt(t),live=sum(fx.filter(f=>f.kind!=='invest'),f=>f.amount),inv=sum(fx.filter(f=>f.kind==='invest'),f=>f.amount),loan=loanPay(t),big=sum(bigAt(t),b=>b.amount);
 const ok=pay!=null&&card!=null,qps=qCash(t),inc=(pay||0)+qps,out=(card||0)+(misc||0)+live+loan+big;return{t,pay,espp,qps,card,misc,live,inv,loan,big,inc,out,ok,net:inc-out-inv}}
function worth(t){const tw=near('tw',t),us=near('us',t),cash=cashPlus(near('cash',t),t),loan=loanAt(t);if(tw==null&&cash==null&&!propAt(t))return null;return{t,tw,us,cash,loan,liq:(tw||0)+(us||0)+(cash||0),prop:propAt(t),net:(tw||0)+(us||0)+(cash||0)+propAt(t)-(loan||0)}}
// 有房貸卻沒記房子，淨資產會低很多
const needHouse=()=>loans().some(l=>l.type==='house'&&(loanBal(l,thisM)||0)>0)&&!list('props').some(p=>(p.type==='house'||p.type==='presale')&&(propVal(p)||0)>0);
const housePaid=p=>sum(list('big').filter(b=>b.prop===p.id&&b.paid),b=>b.amount),propVal=p=>num(p.value)??(p.type==='presale'?housePaid(p):null),propSum=()=>sum(list('props'),propVal);
// 某個月的不動產：預售屋用到那時已付的錢，其他用現值，還沒取得的不算
const propAt=t=>sum(list('props'),p=>{const v=num(p.value);if(v!=null)return t<thisM&&p.type!=='presale'&&ix(p.ym)!=null&&t<ix(p.ym)?0:v;return p.type==='presale'?sum(list('big').filter(b=>b.prop===p.id&&b.paid&&(t>=thisM||ix(b.ym)<=t)),b=>b.amount):0});
const worthLast=()=>{const t=lastOf('tw')??lastOf('cash')??(fcash().length||propSum()>0?thisM:null);return t==null?null:worth(t)};
const worthSeries=()=>{const a=[...new Set([...allM(),thisM])].sort((x,y)=>x-y).filter(t=>t<=thisM&&get(t,'tw')!=null),f=a.find(t=>near('cash',t)!=null);return a.filter(t=>f==null||t>=f).map(worth)};
// ---- 用現在的庫存回推：現在的股數 × 當天的收盤價。上市前用第一天的價格
const dayNo=d=>Math.floor(d.getTime()/864e5),today0=()=>Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/864e5);
function pxOn(k,day){const a=HIST.map[k],q=QUOTE.map[k];if(q&&day>=Date.parse(q.d+'T00:00:00Z')/864e5)return q.close;if(!a?.length)return null;let l=0,h=a.length-1;if(day<=a[0][0])return a[0][1];while(l<h){const c=(l+h+1)>>1;a[c][0]<=day?l=c:h=c-1}return a[l][1]}
const fxOn=day=>pxOn('FX:USDTWD',day)??fxNow();
// 一檔在某天的市值和盈虧（台幣）
function holdOn(h,day){if(h.market==='USD')return{v:h.shares*fxOn(day),g:null};const p=pxOn(h.market+':'+h.symbol,day);if(p==null)return null;const f=h.market==='US'?fxOn(day):1;return{v:h.shares*p*f,g:num(h.cost)!=null?h.shares*(p-h.cost)*f:null}}
// 持股分類：公司股票、台股、美股（公司股票以外）
const isCo=x=>x.market==='US'&&x.symbol===company(),HG={all:()=>true,co:isCo,TW:x=>x.market==='TW',US:x=>x.market!=='TW'&&!isCo(x)};
// 手上的公司股票拆成 RSU 和 ESPP：假設先拿到的先賣，成本是拿到那天的股價
// 每次拿到的公司股票：RSU（含季分潤成權的股票）和 ESPP
function lotsOf(k){const td=isoToday(),q='US:'+company();return k==='RSU'?vests().filter(v=>v.d<=td).map(v=>({d:v.d,shares:v.shares,px:num(v.price)??pxOn(q,dms(v.d)),k:'RSU'})).concat(Array.from({length:Math.max(0,now.getFullYear()-2027)},(_,i)=>qStk(2027+i)).filter(s=>s&&qDay(s.vt)<=td).map(s=>({d:qDay(s.vt),shares:s.sh,px:s.px,k:'季分潤',est:!s.own}))):esppList().filter(p=>p.done).map(p=>({d:esppDay(p.z).replaceAll('/','-'),shares:p.sh,px:p.price,mk:p.last,k:'ESPP',est:!p.fixed}))}
// 到帳了、但還沒加進持股的。改過股數那天以前的，當作已經有算
const LOT0='2026-12-27',arrivals=()=>{const h=list('holdings').find(isCo),f=[LOT0,S.settings.app?.lotTo,h?.at].filter(Boolean).sort().at(-1);return company()?[...lotsOf('RSU'),...lotsOf('ESPP')].filter(x=>x.d>f&&x.shares>0).sort((a,b)=>a.d<b.d?-1:1):[]};
// 這筆賣出照「先拿到先賣」算的成本；有一批查不到股價就不算
let lfC=null;const lotFifo=(lot,f='px')=>{if(!lfC){lfC={};queueMicrotask(()=>lfC=null)}return lfC[lot+f]??=lotFifo0(lot,f)},lotFifo0=(lot,f)=>{const l=lotsOf(lot).map(x=>({...x,px:x[f]??x.px}));return l.length&&!l.some(x=>x.px==null)?new Map(SETUP.fifo(l,list('sells').filter(x=>isCo(x)&&x.lot===lot)).out.map(o=>[o.id,o.cost])):new Map()},lotCost=id=>S.sells[id]?.lot?lotFifo(S.sells[id].lot).get(id)??null:null;
function coLots(){const c=company(),h=list('holdings').find(x=>isCo(x)&&num(x.shares));if(!h)return null;const ss=sells().filter(isCo),rl=lotsOf('RSU'),el=lotsOf('ESPP'),n=l=>sum(l,x=>x.shares),r=SETUP.fifo(rl,ss.filter(x=>x.lot==='RSU')).left,e=SETUP.fifo(el,ss.filter(x=>x.lot==='ESPP')).left,q=quoteNow(),fx=fxNow(),has=rl.length>0,rn=has?Math.min(h.shares,n(r)):0,en=Math.max(0,h.shares-rn),avg=l=>{const y=l.filter(x=>x.px!=null);return y.length?sum(y,x=>x.shares*x.px)/n(y):null},mk=(shares,cost,tax)=>({shares,cost,tc:tax!=null?shares*tax*fx:null,v:q!=null?shares*q*fx:null,c:cost!=null?shares*cost*fx:null});
 return{h,has,q,rsu:mk(rn,avg(r)),espp:mk(en<.5?0:en,avg(e),avg(e.map(x=>({...x,px:x.mk})))),lots:r,lotsE:e,got:n(rl),gotE:n(el),off:has?n(r)-h.shares:0,sold:l=>ss.filter(x=>x.lot===l)}}
const heldAll=()=>list('holdings').filter(h=>num(h.shares)),histOk=()=>{const h=heldAll().filter(x=>x.market!=='USD');return h.length>0&&h.every(x=>HIST.map[x.market+':'+x.symbol]||!QUOTE.map[x.market+':'+x.symbol])};
// 趨勢圖的日期：近三個月和一年用每日，更久用每週
function trend(hs,days){const z=today0(),s=new Set([z]);for(const h of hs)for(const[d]of HIST.map[h.market+':'+h.symbol]||[])if(d>=z-days)s.add(d);return[...s].sort((a,b)=>a-b).map(t=>{let v=0,g=0;for(const h of hs){const x=holdOn(h,t);if(x){v+=x.v;g+=x.g||0}}return{t,v,g}})}
// 每日損益：前一個交易日收盤時手上的股數 × 當天漲跌（美股含匯率），當天賣掉的用賣價算，除息的股利加回來
// 股數從現在往回推：賣出紀錄、RSU 和 ESPP 到帳有日期，其他買進沒有日期，當作一直持有
function dayPL(hs,days){const z=today0(),out=new Map(),late=new Set(arrivals().map(x=>x.k+x.d)),lots=company()?[...lotsOf('RSU'),...lotsOf('ESPP')].filter(x=>!late.has(x.k+x.d)).map(x=>({d:dms(x.d),n:x.shares})):[],all=sells().filter(x=>x.cut!==false);
 for(const h of hs){if(h.market==='USD')continue;const k=h.market+':'+h.symbol,q=QUOTE.map[k],b=q?.base,us=h.market==='US',qd=q?dms(q.d):null,p=(HIST.map[k]||[]).filter(x=>x[0]>=z-days-20&&(qd==null||x[0]<qd));if(!p.length)continue;if(b&&dms(b.d)>p.at(-1)[0]&&dms(b.d)<qd)p.push([dms(b.d),b.close]);if(q)p.push([qd,q.close]);
  const ss=all.filter(x=>x.market===h.market&&x.symbol===h.symbol).map(x=>({d:dms(x.d),n:x.shares,p:x.price})),ls=isCo(h)?lots:[],dv=HIST.divs[k]||[];
  for(let i=1;i<p.length;i++){const[t,p1]=p[i];if(t<z-days)continue;let p0=p[i-1][1];const div=sum(dv.filter(x=>x[0]>p[i-1][0]&&x[0]<=t),x=>x[1]);
   // 中間缺了幾天的收盤價：最後一天改用報價附的前一日價格，才不會把好幾天的漲跌算成一天
   if(i===p.length-1&&q?.prev&&!div&&t-p[i-1][0]>1&&Math.abs(q.prev/p0-1)>.005)p0=+q.prev;
   const n=Math.max(0,h.shares+sum(ss.filter(x=>x.d>=t),x=>x.n)-sum(ls.filter(x=>x.d>=t),x=>x.n));if(!n)continue;
   const f1=us?fxOn(t):1,f0=us?fxOn(p[i-1][0]):1,so=ss.filter(x=>x.d===t),v=n*(p1*f1-p0*f0)-sum(so,x=>x.n*(p1-x.p))*f1+n*div*f1;
   let o=out.get(t);if(!o)out.set(t,o={t,v:0,b:0,tw:0,us:0,it:[]});o.v+=v;o.b+=n*p0*f0;o[us?'us':'tw']+=v;o.it.push({h,n,v,p:p1,pct:((p1+div)/p0-1)*100,div:n*div*f1,sold:sum(so,x=>x.n)})}}
 return[...out.values()].sort((x,y)=>x.t-y.t)}
function backSeries(n=60){if(!histOk())return[];const hs=heldAll(),w=worthLast(),c0=lastOf('cash'),out=[];const cashAt=t=>{const v=near('cash',t);if(v!=null)return v;const k=[...allM(),thisM].filter(x=>get(x,'cash')!=null);if(!k.length)return null;return get(k.reduce((m,x)=>Math.abs(x-t)<Math.abs(m-t)?x:m),'cash')};
 const first=Math.min(...hs.flatMap(h=>HIST.map[h.market+':'+h.symbol]?.[0]?.[0]??[]));for(let t=thisM-n;t<thisM;t++){const day=Math.floor(Date.UTC(yr(t),mo(t),0)/864e5);if(day<first)continue;let tw=0,us=0;for(const h of hs){const x=holdOn(h,day);if(x)h.market==='TW'?tw+=x.v:us+=x.v}const cash=cashPlus(cashAt(t),t),loan=loanAt(t);const prop=propAt(t);out.push({t,tw,us,cash,loan,prop,liq:tw+us+(cash||0),net:tw+us+(cash||0)+prop-(loan||0)})}
 if(w)out.push({...w,tw:w.tw??0,us:w.us??0});return out}
const WK=[['tw','台股'],['us','美股'],['cash','現金']];
const drivers=(a,b)=>({d:[...WK.filter(([k])=>a[k]!=null&&b[k]!=null).map(([k,n])=>({n,v:b[k]-a[k]})),...((b.prop||0)!==(a.prop||0)?[{n:'不動產',v:(b.prop||0)-(a.prop||0)}]:[]),...(a.loan!=null&&b.loan!=null?[{n:'貸款',v:a.loan-b.loan}]:[])],nw:[...WK.filter(([k])=>a[k]==null&&b[k]!=null).map(([k,n])=>({n,v:b[k]})),...(a.loan==null&&b.loan?[{n:'貸款',v:-b.loan,old:loans().some(l=>ix(l.start)<b.t&&loanBal(l,b.t)>0)}]:[])]});
const NEED=[['pay','薪資'],['card','卡費'],['tw','台股'],['us','美股'],['cash','現金']];
const lacking=t=>NEED.filter(([k])=>get(t,k)==null).map(x=>x[1]);
function missing(){const o=[];const f=allM().find(t=>get(t,'pay')!=null||get(t,'card')!=null)??doneM;for(let t=Math.max(doneM-11,f);t<=doneM;t++){const l=lacking(t),core=l.filter(x=>x==='薪資'||x==='卡費');if(core.length)o.push({t,l})}return o}
const rsuYear=y=>shareY(+y)?rsuInc(+y).total:null;
const miscAvg=()=>{const a=allM().filter(t=>t<=thisM&&get(t,'misc')!=null).slice(-12);return a.length?sum(a,t=>get(t,'misc'))/a.length:0};
function avgCard(end,n){const v=[];for(let t=end;t>end-n;t--){const c=get(t,'card');if(c!=null)v.push(c)}return v.length?sum(v)/v.length:null}
const ymOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
function cardDue(c){const d=num(c.due);if(!d)return null;const x=nextDue(d);if(!x||c.paid!==ymOf(x))return x;const y=x.getFullYear(),n=x.getMonth()+1;return new Date(y,n,Math.min(d,new Date(y,n+1,0).getDate()))}
function nextDue(d){if(!d)return null;for(let k=0;k<2;k++){const y=now.getFullYear(),m=now.getMonth()+k,l=new Date(y,m+1,0).getDate(),x=new Date(y,m,Math.min(d,l));if(x>=new Date(y,now.getMonth(),now.getDate()))return x}return null}
// 試算
const base=()=>{const q=company()&&QUOTE.map['US:'+company()];return q?Math.round(q.close/10)*10:num(S.years[now.getFullYear()]?.price)??100};
// 假設選項：跌一半、維持現價，以及各機構目標價的最低、中位、最高
const PLAN0=()=>({price:base(),ret:5,raise:5}),r10=x=>Math.round(x/10)*10;
function PRE(){const o=outlook();if(!o.length)return[{k:'low',l:'保守',price:base(),ret:0,raise:0},{k:'flat',l:'一般',...PLAN0()},{k:'high',l:'樂觀',price:base(),ret:8,raise:5}];return o.map(([k,l,p])=>({k,l,price:k==='flat'?base():r10(p),ret:k==='half'?0:5,raise:k==='half'?0:5}))}
const isPre=(v,p)=>v.price===p.price&&v.ret===p.ret&&v.raise===p.raise;
const plan=()=>{const a=lastOf('card');return{...PLAN0(),card:Math.round((avgCard(a??thisM,12)||0)/1000)*1000,...(S.settings.app?.plan||{})}};
// 平常一個月實際入帳占月薪多少：看最近 14 個月的中位數，獎金月不算。沒有紀錄時當作 93% 再扣 ESPP
const payQ=()=>{const q=[];for(let t=thisM;t>thisM-14;t--){const b=baseM(t),v=num(M(t).pay);if(b&&v!=null&&v<b*1.05)q.push(v/b)}q.sort((a,b)=>a-b);return q.length?q[q.length>>1]:null};
// 沒填過 ESPP 的人：入帳比例很高，就當作沒有參加
const esppIn=()=>{const e=esppSet(),q=payQ();return e.on&&!(S.settings.espp?.pct==null&&q!=null&&q>.93-e.pct/200)?e.pct/100:0};
// 一次性獎金（稅前）：已經含在那個月的入帳裡，估以後的薪資時要拿掉。公司先扣約 7%
const onceOf=t=>num(M(t).once)||0,ONCE=.93;
// IPP：years[y] 記 ipp（稅前）和 ippT（哪個月發的）。以後每年在 ippMon 發，照最近一次的月數估
const ippMon=()=>num(S.settings.app?.ippMon)||11,ippAt=t=>{const d=S.years[yr(t)];return num(d?.ipp)&&d.ippT===mo(t)?d.ipp:0};
const ippGuess=(t,raise)=>{if(S.years[yr(t)]?.ippT)return ippAt(t);if(mo(t)!==ippMon()||t<thisM)return 0;for(let y=yr(t)-1;y>yr(t)-20;y--){const d=S.years[y];if(num(d?.ipp)&&d.ippT){const b=baseM(y*12+d.ippT-1);return b?d.ipp*baseM(t,raise)/b:d.ipp}}return 0};
// 某月薪資：有紀錄用紀錄，沒有就用最近一次同月份的數字乘上加薪，再沒有就用月薪估
function payAt(t,k,raise){const v=get(t,k);if(v!=null)return v;const some=lastOf(k)!=null;
 if(some)for(let r=t-12;r>t-12*45;r-=12){let x=get(r,k);if(x!=null){const b=baseM(t,raise),b0=baseM(r,raise),g=b&&b0?b/b0:(1+raise/100)**(yr(t)-yr(r));
  // ESPP：照設定的比例，去年同月因為獎金扣得特別多的，照去年
  if(k==='espp'){const p=esppIn();return b&&b0&&p&&x<b0*p*1.5?Math.round(b*p):x*g}
  if(k!=='pay')return x*g;const kn=onceOf(r)+ippAt(r);x=Math.max(0,x-kn*ONCE);const nm=b*(payQ()??.8),q=b&&b0&&(kn||x<b0*.5)?Math.max(nm,x*g):x*g,i=ippGuess(t,raise)*ONCE;return q+(b&&q>b*2.5&&!S.years[yr(t)]?.ippT?0:i)}}
 const f=raises()[0]?.t,b=f!=null&&(t>=f||t>=thisM-11)?baseM(t,raise):0,first=allM().find(z=>get(z,k)!=null);
 if(k==='espp')return some&&t<first?0:Math.round(b*esppIn());
 if(b)return Math.round(b*Math.min(1,Math.max(.5,payQ()??.93-esppIn())));
 if(!some||t<first)return 0;const z=allM().map(x=>get(x,'pay')).filter(x=>x!=null).sort((x,y)=>x-y);return z[z.length>>1]}
// 某一年的稅前薪資：入帳加回 ESPP 扣款，再用平常月份的比例加回稅和勞健保。有月薪的月份至少算月薪
function grossY(y,raise){let pay=0,espp=0,real=0;const at=t=>[payAt(t,'pay',raise),payAt(t,'espp',raise)],ms=Array.from({length:12},(_,i)=>y*12+i);let q=[];for(let z=y;z>y-4&&!q.length;z--)for(let i=0;i<12;i++){const t=z*12+i,b=baseM(t);if(!b||get(t,'pay')==null)continue;const v=sum(at(t));if(v<b*1.05&&v>b*.6)q.push(v/b)}
 q.sort((a,b)=>a-b);const ratio=q.length?Math.min(1,Math.max(.75,q[q.length>>1])):1,f=raises()[0]?.t,none=lastOf('pay')==null;let gross=0;for(const t of ms){const[p,e]=at(t);pay+=p;espp+=e;if(get(t,'pay')!=null)real++;const kn=none?0:onceOf(t)+(ippAt(t)||(get(t,'pay')==null?ippGuess(t,raise):0));gross+=kn+Math.max((p+e-kn*ONCE)/ratio,f!=null&&t>=f?baseM(t,raise):0)}
 if(none){const own=num(S.years[y]?.ipp),l=own==null&&y>=now.getFullYear()?Object.keys(S.years).map(Number).filter(k=>k<y&&k>=now.getFullYear()-1&&num(S.years[k].ipp)!=null).at(-1):null,ipp=own??(l?S.years[l].ipp*(baseM(y*12+9,raise)/(baseM(l*12+9,raise)||1)):0),x=ipp+sum(ms,onceOf);gross+=x;pay+=x*ONCE}
 return{pay,espp,gross,cut:Math.max(0,gross-pay-espp),ratio,real}}
// ---- RSU：每筆授予各自有歸屬日；年度資料的股數多出來的部分，平均分到各月
const vests=()=>list('grants').flatMap(g=>(g.vests||[]).filter(v=>v.d&&num(v.shares)).map(v=>({g,...v,t:ix(v.d)}))).sort((a,b)=>a.d<b.d?-1:1);
const grantY=y=>sum(vests().filter(v=>yr(v.t)===y),v=>v.shares),shareY=y=>Math.max(grantY(y),num(S.years[y]?.shares)||0);
const shareM=t=>sum(vests().filter(v=>v.t===t),v=>v.shares)+Math.max(0,shareY(yr(t))-grantY(yr(t)))/12;
const quoteNow=()=>QUOTE.map['US:'+company()]?.close??num(S.years[now.getFullYear()]?.price)??null;
// 目標價多半看 12 個月後：從現價直線走到目標價，之後持平
const pathAt=(t,target)=>{const c=quoteNow()??target;return c+(target-c)*Math.min(1,Math.max(0,(t-thisM)/12))};
// 目標價：後端每天自動更新。太舊的（比最新一份早 60 天以上）不列入
const dms=d=>Date.parse(d+'T00:00:00Z')/864e5;
function targets(){const a=TARGET.list.filter(x=>x.firm!=='*').map(x=>({...x,price:+x.price})),z=Math.max(...a.map(x=>dms(x.d)));return a.filter(x=>dms(x.d)>=z-60).sort((x,y)=>y.price-x.price)}
const market=()=>{const x=TARGET.list.find(x=>x.firm==='*');return x?{price:+x.price,n:+x.rating||null,d:x.d}:null};
function outlook(){const c=quoteNow();if(!c)return[];const a=targets().map(x=>x.price).sort((x,y)=>x-y),o=[['half','跌一半',c/2],['flat','維持現價',c]],mk=market();if(mk)o.push(['avg','市場平均',mk.price]);if(a.length){const k=a.length>>1;o.push(['low','機構最低',a[0]],['mid','機構中位',a.length%2?a[k]:(a[k-1]+a[k])/2],['high','機構最高',a.at(-1)])}return o}
// ---- ESPP：每期 6 個月，期初和期末取低價再打折；扣款金額有紀錄就用紀錄
const esppSet=()=>({on:true,pct:15,disc:15,start:2,...(S.settings.espp||{})});
const mark=(s,t)=>MARK.map[s+':'+key(t)];
// 調薪紀錄。years[y].base 是那年最後的月薪；一年調好幾次時，每次記在 ups：{k:'y' 年度|'s' 特殊, m:幾月開始（空白＝前一年 11 月）, base}
const upsOf=y=>{const d=S.years[y]||{},u=(d.ups||[]).filter(x=>num(x.base));return u.length?[...u].sort((a,b)=>(a.m||0)-(b.m||0)):num(d.base)?[{k:'y',m:null,base:d.base}]:[]};
// 換成時間軸：t 是生效月份。年度調薪每年 11/1 生效，所以沒寫月份的「y 年月薪」是前一年 11 月開始領的
const annT=y=>y*12+10;
let rC=[],rV=[];const raises=()=>{let k=0,ok=true;for(const y in S.years){const d=S.years[y];if(rC[k]!==y||rC[k+1]!==d.base||rC[k+2]!==d.ups){ok=false;break}k+=3}if(ok&&k===rC.length)return rV;rC=Object.entries(S.years).flatMap(([y,d])=>[y,d.base,d.ups]);let p=null;return rV=Object.keys(S.years).map(Number).flatMap(y=>upsOf(y).map((u,i)=>({y,i,...u,t:u.m?y*12+u.m-1:annT(y-1)}))).sort((a,b)=>a.t-b.t).map((u,i)=>{const o={...u,first:!i,prev:p,p:p?u.base/p-1:null};p=u.base;return o})};
const raiseNow=()=>{const r=raises();return r.filter(u=>u.t<=thisM).at(-1)||r[0]||null};
// 最近一次 11/1 已經過了，卻還沒填
const lastAnn=()=>mo(thisM)>=11?now.getFullYear():now.getFullYear()-1,raiseMiss=()=>{const r=raises(),y=lastAnn();return!r.length||r.some(u=>u.t>=annT(y))?null:y};
// 某個月的月薪。還沒發生的，每年 11 月用預估的加薪幅度往上加
const novs=(a,b)=>Math.floor((b-10)/12)-Math.floor((a-10)/12);
const baseM=(t,g)=>{const r=raises();if(!r.length)return 0;const x=r.filter(u=>u.t<=t).at(-1);if(!x)return r[0].base;if(x!==r.at(-1))return x.base;const a=Math.max(x.t,thisM);return x.base*(t>a?(1+(g??S.settings.app?.plan?.raise??PLAN0().raise)/100)**novs(a,t):1)};
function esppPay(t){const v=get(t,'espp');if(v!=null)return{v,est:false};return{v:lastOf('espp')!=null?payAt(t,'espp',plan().raise):Math.round(baseM(t)*esppSet().pct/100),est:true}}
// 空白格子裡的灰色數字：App 估算時真的用的那個
const guess=(t,k)=>{const v=k==='espp'?(esppIn()?payAt(t,k,plan().raise):0):payAt(t,k,plan().raise);return v>0?Math.round(v):null};
function esppList(target,ahead=3){const e=esppSet(),sy=company();if(!e.on||!sy)return[];const f=allM().find(t=>num(M(t).espp)>0)??thisM-6,s0=e.start-1,out=[];let t=f;while((t%12-s0+12)%6)t--;
 for(;t<=(now.getFullYear()+ahead)*12+11;t+=6){const z=t+5,done=z<thisM,ms=[0,1,2,3,4,5].map(i=>esppPay(t+i)),a=e.actual?.[key(t)]||{},pay=num(a.pay)??sum(ms,x=>x.v),px=u=>pathAt(u,target??quoteNow()??0),first=t<=thisM?mark(sy,t)?.first:px(t),last=done?mark(sy,z)?.last:px(z);if(!first||!last||!pay)continue;
  const fx=(done?mark('USDTWD',z)?.last:null)??fxNow(),price=num(a.price)??Math.min(first,last)*(1-e.disc/100),mk=num(a.last)??last,sh=num(a.shares)??Math.floor(pay/fx/price);out.push({t,z,done,pay,first,last:mk,fx,price,sh,gain:sh*(mk-price)*fx,est:!done||(a.pay==null&&ms.some(x=>x.est)),fixed:a.shares!=null})}
 return out}
// 買進日是推算的：每期最後一個月的最後一個交易日
function esppDay(t){const e=Date.UTC(yr(t),mo(t),0)/864e5,a=HIST.map['US:'+company()];let d=e;if(a){const x=a.filter(v=>v[0]<=e&&v[0]>e-10).at(-1);if(x&&t<thisM)d=x[0]}return new Date(d*864e5).toISOString().slice(0,10).replaceAll('-','/')}
const esppGain=(y,target)=>sum(esppList(target,Math.max(0,y-now.getFullYear())).filter(p=>yr(p.z)===y),p=>p.gain);
// ---- RSU 所得：知道歸屬日就用那天的收盤價和匯率；不知道日期的股數，用全年平均估
const isoToday=()=>now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
let yC={};function yearPx(y){const k='US:'+company(),a=HIST.map[k],f=HIST.map['FX:USDTWD'];if(!a?.length)return null;const id=k+y+a.length+(f?.length||0);if(yC[id]!==undefined)return yC[id];const d0=Date.UTC(y,0,1)/864e5,d1=Date.UTC(y+1,0,1)/864e5,v=a.filter(x=>x[0]>=d0&&x[0]<d1).map(([d,p])=>({d,p,x:fxOn(d)}));if(!v.length)return yC[id]=null;const by=v.map(o=>({...o,t:o.p*o.x})).sort((a,b)=>a.t-b.t);return yC[id]={p:sum(v,o=>o.p)/v.length,fx:sum(v,o=>o.x)/v.length,lo:by[0],hi:by.at(-1)}}
function rsuInc(y,price){const cy=now.getFullYear(),d=S.years[y]||{},k='US:'+company(),td=isoToday(),a=yearPx(y),q=quoteNow()??0,to=price??q;
 const rows=vests().filter(v=>yr(v.t)===y).map(v=>{const past=v.d<=td,h=past?pxOn(k,dms(v.d)):null,p=num(v.price)??h??(past?d.price??q:pathAt(v.t,to)),fx=past&&HIST.map['FX:USDTWD']?fxOn(dms(v.d)):past?d.fx||fxNow():fxNow();return{...v,past,p,fx,val:v.shares*p*fx,own:num(v.price)!=null}});
 const rest=Math.max(0,shareY(y)-grantY(y));let rp,rf;if(y<=cy){rp=a?.p??d.price??q;rf=a?.fx??(d.fx||fxNow())}else{rp=sum([...Array(12).keys()],i=>pathAt(y*12+i,to))/12;rf=fxNow()}
 const known=sum(rows,r=>r.val);return{rows,rest,rp,rf,known,total:known+rest*rp*rf,lo:a&&y<=cy?known+rest*a.lo.t:null,hi:a&&y<=cy?known+rest*a.hi.t:null}}
// ---- 季分潤：2027/1 起每季一次。第一次全現金，之後現金和股票各半。
// 股票不是每季給：同一財年各季的股票，10 月和最後一季的現金一起發放，隔年 10 月成權
const Q0=2027*12,qSet=()=>S.settings.qps||{},qOn=()=>company()==='MU',isQ=t=>t>=Q0&&(t-Q0)%3===0,qDay=t=>key(t)+'-30';
// 某一季填的數字；沒填時，用「後面都先用這個估」的金額
const qAt=t=>{if(!isQ(t)||!qOn())return null;const x=qSet().items?.[key(t)],e=qSet().est,own=num(x?.v)!=null,v=own?x.v:num(e?.v)!=null&&t>ix(e.from)?e.v:null;if(v==null)return null;const cash=t===Q0?v:Math.round(v/2);return{t,v,own,act:own&&!!x.act,cash,stock:v-cash}};
const qPx=(t,target)=>{const d=qDay(t),k='US:'+company(),past=d<=isoToday();return{p:past?pxOn(k,dms(d))??quoteNow()??0:pathAt(t,target??quoteNow()??0),fx:past?fxOn(dms(d)):fxNow()}};
const qList=(t0,t1)=>{const o=[];for(let t=Math.max(Q0,t0);t<=t1;t++){const q=qAt(t);if(q)o.push(q)}return o};
// y 年累積的股票：幾股、什麼時候發放和成權、成權時值多少。股數用發放時的股價換算，有填實際股數就用實際的
const qStk=(y,target)=>{const v=sum(qList(y*12,y*12+11),q=>q.stock);if(!v)return null;const gt=y*12+9,vt=gt+12,own=num(qSet().sh?.[y]),a=qPx(gt,target),b=qPx(vt,target),sh=own??(a.p?Math.round(v/a.p/a.fx*10)/10:0);return{y,v,gt,vt,own:own!=null,sh,px:b.p,val:sh*b.p*b.fx}};
// 某一年真正入帳的：當年的現金＋當年成權的股票（所得稅和總薪酬都用這個）
const qInc=(y,target)=>{const cash=sum(qList(y*12,y*12+11),q=>q.cash),stock=qStk(y-1,target)?.val||0;return{cash,stock,all:cash+stock}};
const qCash=t=>qAt(t)?.cash||0;
// 每年總薪酬：稅前、照錢進來的日期算（1 到 12 月）。ESPP 扣款已經在薪資裡，折扣價差算股票盈虧
function compY(y,target){let rsu=0;const{pay,espp,gross,cut}=grossY(y,plan().raise),gain=esppGain(y,target);
 const past=y<now.getFullYear();rsu=rsuInc(y,target).total;const q=qInc(y,target);return{y,gross,pay,espp,cut,rsu,gain,qps:q.all,all:gross+rsu+q.all,past}}
const hasPay=()=>lastOf('pay')!=null||raises().length>0;
// ---- 綜所稅。級距：[上限, 稅率, 累進差額]
const TAX={2025:{ex:97000,std:131000,sal:218000,b:[[590000,.05,0],[1330000,.12,41300],[2660000,.2,147700],[4980000,.3,413700],[Infinity,.4,911700]]},2026:{ex:101000,std:136000,sal:227000,b:[[610000,.05,0],[1380000,.12,42700],[2770000,.2,153100],[5190000,.3,430100],[Infinity,.4,949100]]}};
const taxRule=y=>TAX[y]||TAX[y<2025?2025:2026];
const bracket=(n,r)=>r.b.find(x=>n<=x[0]),taxOn=(n,r)=>{const b=bracket(n,r);return Math.max(0,Math.round(n*b[1]-b[2]))};
function taxGuess(y,p){const{gross,ratio,real}=grossY(y,p.raise);return{salary:Math.round(gross/1e3)*1e3,ratio,real,rsu:Math.round(rsuInc(y,p.price).total/1e3)*1e3,other:Math.round(esppGain(y,p.price)/1e3)*1e3,qps:Math.round(qInc(y,p.price).all/1e3)*1e3,dividend:Math.round(divGuess(y,'TW')),overseas:Math.round(overseasGuess(y))}}
function taxCalc(y,i){const r=taxRule(y),n=k=>num(i[k])||0,mar=i.married?1:0,sal=n('salary'),sp=mar?n('spouse'):0,div=n('dividend'),int=n('interest'),
 inc=sal+sp+n('rsu')+n('other')+n('qps')+int,ex=r.ex*(1+mar+n('dep'))+r.ex*1.5*n('elder'),ded=Math.max(r.std*(1+mar),n('itemized')),sd=Math.min(sal,r.sal)+Math.min(sp,r.sal),idd=Math.min(int,270000);
 const run=(sep)=>{let net=Math.max(0,inc+(sep?0:div)-ex-ded-sd-idd),rent=Math.min(n('rent'),180000);if(rent&&!sep&&bracket(Math.max(0,net-rent),r)[1]<.2)net=Math.max(0,net-rent);else rent=0;const t=taxOn(net,r),cr=sep?0:Math.min(80000,Math.round(div*.085)),reg=t+(sep?Math.round(div*.28):0)-cr,bi=net+(n('overseas')>=1e6?n('overseas'):0)+(sep?div:0),bt=Math.max(0,Math.round((bi-7.5e6)*.2)),amt=Math.max(0,bt-Math.max(0,reg));return{sep,net,rent,t,cr,rate:bracket(net,r)[1],reg,amt,tax:reg+amt}};
 const a=run(false),b=run(true),z=div&&b.tax<a.tax?b:a;return{...z,inc:inc+div,ex,ded,sd,idd,div,withheld:n('withheld'),due:z.tax-n('withheld'),r}}
const taxSaved=y=>S.settings['tax-'+y]||{};
function taxOf(y,p=plan()){const g=taxGuess(y,p),s=taxSaved(y),i={...s,salary:s.salary??g.salary,rsu:s.rsu??g.rsu,other:s.other??g.other,qps:g.qps,dividend:s.dividend??g.dividend,overseas:s.overseas??g.overseas};return{y,g,s,i,...taxCalc(y,i)}}
const taxYear=()=>{let y=now.getMonth()<=4?now.getFullYear()-1:now.getFullYear();return S.taxes[y]?.paidOn?y+1:y};
const taxBill=(y,p)=>{const r=S.taxes[y];if(r?.paidOn)return 0;return Math.max(0,num(r?.due)??taxOf(y,p).due)};
// 手上的公司股票，還有追蹤它的倍數型 ETF（名稱有「2 倍」就用漲跌幅的次方粗估）
const levOf=h=>{const x=/(\d(?:\.\d)?)\s*(?:倍|[xX])/.exec(h.name||'');return x?+x[1]:1};
const coHold=()=>{const c=company();return c?holds().filter(x=>x.v&&x.h.market==='US'&&(x.h.symbol===c||x.h.tracks===c)).map(x=>({v:x.v,k:x.h.symbol===c?1:levOf(x.h)})):[]};
const coVal=price=>{const q=quoteNow();return q?sum(coHold(),x=>x.v*(price/q)**x.k):0};
const rsuOf=(y,price)=>{let v=0;for(let i=0;i<12;i++){const t=y*12+i;v+=shareM(t)*pathAt(t,price)}return v*(S.years[y]?.fx||fxNow())};
function simulate(p,years=5){const w=worthLast();if(!w)return[];const end=(now.getFullYear()+years)*12+11,out=[{t:w.t,liq:w.liq}],hp=hasPay();const q=quoteNow(),ch=q&&w.t===thisM?coHold():[],co=t=>sum(ch,x=>x.v*(pathAt(t,p.price)/q)**x.k);let cash=w.cash||0,keep=1,stk=w.liq-cash-sum(ch,x=>x.v);
 const late=sum(list('big').filter(b=>!b.paid&&ix(b.ym)<=w.t),b=>b.amount);
 const gn={};for(const e of esppList(p.price,years))gn[e.z]=e.gain;for(const q of qList(w.t,end))gn[q.t]=(gn[q.t]||0)+q.cash;for(let y=yr(w.t)-1;y<=yr(end);y++){const s=qStk(y,p.price);if(s)gn[s.vt]=(gn[s.vt]||0)+s.val}
 for(let t=w.t+1;t<=end;t++){const d=S.years[yr(t)]||{};let inc=payAt(t,'pay',p.raise)+payAt(t,'espp',p.raise)+shareM(t)*pathAt(t,p.price)*(d.fx||fxNow());const tax=mo(t)===5&&hp?taxBill(yr(t)-1,p):0;
  inc+=gn[t]||0;const c=get(t,'card')??p.card,mm=get(t,'misc')??miscAvg(),o=c+mm+sum(fixedAt(t).filter(f=>f.kind!=='invest'),f=>f.amount)+loanPay(t)+sum(bigAt(t),b=>b.paid?0:b.amount)+tax+(t===w.t+1?late:0);
  if(stk>0)stk*=1+p.ret/1200;stk+=inc-o;let cv=co(t)*keep;if(stk<0&&cv>0){const s=Math.min(cv,-stk);keep*=1-s/cv;stk+=s;cv-=s}out.push({t,liq:stk+cash+cv,co:cv,inc,out:o,tax})}
 return out}
function yearNeed(y,p=plan()){const v={loan:0,big:0,mort:0,tax:hasPay()&&y*12+4>=thisM?taxBill(y-1,p):0};for(let t=y*12;t<y*12+12;t++){for(const l of loans())v[l.type==='house'?'mort':'loan']+=loanPayOf(l,t)||0;v.big+=sum(bigAt(t),b=>b.paid?0:b.amount)}v.all=v.loan+v.big+v.mort+v.tax;return v}
// ---- 存款分帳戶
const accts=()=>S.settings.accts?.items||[];
const acctLast=(id,t)=>{for(let z=t;z>t-36;z--){const v=num(M(z).accts?.[id]);if(v!=null)return{v,t:z}}return null};
// 對帳：上月存款＋薪資－支出，應該等於這個月的存款
function recon(t){const a=M(t-1),b=M(t),cf=cashFrom();if(cf!=null&&t<=cf)return null;if(num(a.cash)==null||num(b.cash)==null||num(b.pay)==null||cardSum(b)==null)return null;const f=flow(t),sell=sum(sells().filter(x=>(x.market==='TW'?x.to!=='':/^(cash$|acc:)/.test(x.to||''))&&ix(x.d)===t),x=>x.proceeds),exp=a.cash+f.pay+f.qps-f.out-f.inv+sell,diff=b.cash-exp;return{t,a:a.cash,b:b.cash,pay:f.pay,out:f.out,inv:f.inv,sell,exp,diff,bad:!b.recOk&&(a.cash!==b.cash||t>=thisM-1)&&Math.abs(diff)>Math.max(20000,f.pay*.2)}}
const reconBad=()=>{for(let t=thisM;t>=thisM-3;t--){const r=recon(t);if(r)return r.bad?r:null}return null};
// ---- 賣出和已實現損益（台幣）
// ESPP：盈虧用打折後的買價算；報稅用買進那天的市價（折扣價差已經算其他所得，不能再算一次）。
// 以前記的成本是市價，和市價差不多的就換回買價
const sells=()=>{const l=list('sells'),es=l.some(x=>isCo(x)&&x.lot==='ESPP'),pd=es?lotFifo('ESPP'):null,mk=es?lotFifo('ESPP','mk'):null;return l.map(x=>{const fx=x.market==='US'?num(x.fx)??fxOn(dms(x.d)):1,net=x.shares*x.price-(num(x.fee)||0),e=es&&isCo(x)&&x.lot==='ESPP',p=e?pd.get(x.id):null,k=e?mk.get(x.id):null;let cost=num(x.cost),tc=cost;if(cost!=null&&p&&k){if(Math.abs(cost/k-1)<Math.min(.07,(1-p/k)/2)||x.est&&cost>(p+k)/2)cost=Math.round(cost*p/k*100)/100;else tc=Math.max(cost,k)}const g=c=>c!=null?(net-x.shares*c)*fx:null;return{...x,cost,fx,proceeds:net*fx,gain:g(cost),tgain:g(tc)}}).sort((a,b)=>a.d<b.d?1:-1)};
// 台股手續費 0.1425%（最低 20 元）；證交稅股票 0.3%、ETF 0.1%
const sellFee=(market,symbol,shares,price)=>{if(market!=='TW')return 0;const v=shares*price;return v>0?Math.max(20,Math.round(v*.001425))+Math.round(v*(/^00/.test(symbol)?.001:.003)):0};
// 海外所得：賣美股的淨獲利＋美股股利。沒有成本的，用賣出金額的 20% 當獲利；虧損只能抵同一年賣股的獲利
const overseasOf=y=>{const l=sells().filter(x=>x.market==='US'&&x.d.startsWith(y+'-')),a=l.filter(x=>x.tgain!=null),b=l.filter(x=>x.tgain==null),real=sum(a,x=>x.tgain),est=sum(b,x=>x.proceeds*.2);return{n:l.length,real,est,miss:b.length,gain:Math.max(0,real+est),div:divGuess(y,'US')}};
const overseasGuess=y=>{const o=overseasOf(y);return o.gain+o.div};
// ---- 股利：用現在的股數 × 每次除息的金額
function divList(from,to){const o=[];for(const h of heldAll()){for(const[d,a]of HIST.divs[h.market+':'+h.symbol]||[])if(d>=from&&d<=to)o.push({h,d,a,v:h.shares*a*(h.market==='US'?fxOn(d):1)})}return o.sort((a,b)=>b.d-a.d)}
const dYear=y=>[Date.UTC(y,0,1)/864e5,Date.UTC(y,11,31)/864e5];
// 某年的股利：今年以前用實際除息，之後用最近 12 個月估
const divGuess=(y,mk)=>{const z=today0(),l=y>now.getFullYear()?divList(z-364,z):divList(...dYear(y));return sum(l.filter(x=>x.h.market===mk),x=>x.v)};
// ---- 和 0050 比：同一天起算的報酬率（含股利，不再投入）
function versus(hs,days){const s=trend(hs,days),A=s[0];if(!A||!A.v||!HIST.map['TW:0050'])return[];const dv=hs.flatMap(h=>(HIST.divs[h.market+':'+h.symbol]||[]).filter(x=>x[0]>A.t).map(([d,a])=>[d,h.shares*a*(h.market==='US'?fxOn(d):1)])),bd=(HIST.divs['TW:0050']||[]).filter(x=>x[0]>A.t),p0=pxOn('TW:0050',A.t);
 return s.map(x=>({t:x.t,a:((x.v+sum(dv.filter(d=>d[0]<=x.t),d=>d[1]))/A.v-1)*100,b:((pxOn('TW:0050',x.t)+sum(bd.filter(d=>d[0]<=x.t),d=>d[1]))/p0-1)*100}))}
// ---- 一句話說明這個月的變化
function monthSay(s){const nw=x=>{const l=x.nw.filter(y=>Math.abs(y.v)>Math.max(5e5,Math.abs(s.at(-1).net)*.1));return l.length?`另外，${l.map(y=>`${y.n} ${wan(Math.abs(y.v))}`).join('、')}${l.every(y=>y.old)?'之前沒有餘額紀錄':'是這個月才開始記的'}，沒算在變化裡。`:''};const B=s.at(-1),A=s.at(-2);if(!A||B.t-A.t!==1)return'';const q=drivers(A,B),tot=sum(q.d,x=>x.v),up=tot>=0,w=x=>x.n==='貸款'?(x.v>0?'還貸款 ':'多借了 ')+wan(Math.abs(x.v)):x.n+(x.n==='現金'||x.n==='不動產'?(x.v>0?'多 ':'少 '):x.v>0?'漲 ':'跌 ')+wan(Math.abs(x.v)),z=[...q.d].sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)),main=z.find(x=>x.v>=0===up&&x.v),ot=z.find(x=>x.v&&x.v>0!==up);
 if(Math.abs(tot)<Math.max(1e4,B.net*.003))return`和上個月底差不多。${ot&&main&&Math.abs(ot.v)>5e4?`${w(main)}，${w(ot)}，互相抵掉了。`:''}${nw(q)}`;return`這個月${up?'多了':'少了'} ${wan(Math.abs(tot))}，主要是${main?w(main):'小幅變動'}${ot&&Math.abs(ot.v)>Math.abs(tot)*.15?`，${w(ot)}${up?'拉低了一些':'補回一部分'}`:''}。${nw(q)}`}
// ---- 貸款負擔：現在、每次貸款開始、寬限期結束、還完
function burdens(){let pay=0;for(let i=0;i<12;i++)pay+=payAt(thisM-i,'pay',0)/12;if(!pay)return null;const card=avgCard(lastOf('card')??thisM,12)||0,misc=miscAvg(),fixAt=t=>sum(list('fixed').filter(f=>f.kind!=='invest'&&num(f.amount)!=null&&t>=(ix(f.from)??0)&&(!f.to||t<=ix(f.to))),f=>perYear(f)/12),ev=new Map([[thisM,'現在']]);
 for(const l of loans()){const s=ix(l.start),e=loanEndOf(l);if(s>thisM)ev.set(s,l.name+'開始');if(l.grace&&s+l.grace>thisM)ev.set(s+l.grace,l.name+'寬限期結束');if(e&&e>=thisM&&e<thisM+240)ev.set(e+1,l.name+'還完')}
 return{pay,rows:[...ev].sort((a,b)=>a[0]-b[0]).map(([t,n])=>{const loan=loanPay(t),up=sum(loans().filter(l=>l.type==='house'&&num(l.rate)!=null&&num(l.amount)!=null&&t>=ix(l.start)),l=>(loanPayOf({...l,rate:l.rate+1,pay:null,gracePay:null},t)||0)-(loanPayOf({...l,pay:null,gracePay:null},t)||0)),live=fixAt(t)+card+misc;return{t,n,loan,live,left:pay-loan-live,pct:loan/pay*100,up}})}}
// ---- 存錢目標
const goal=()=>S.settings.goal?.amount?S.settings.goal:null;
function goalAt(p,amt){const s=simulate(p,30).filter(x=>x.t>=thisM),i=s.findIndex(x=>x.liq>=amt);return{s,t:i<0?null:s[i].t}}
const goalMore=(s,p,amt,t)=>{const x=s.find(x=>x.t===t),n=t-thisM,r=p.ret/1200;if(!x||n<=0)return null;const g=amt-x.liq;return g<=0?0:r?g*r/((1+r)**n-1):g/n};
// ---- 財務健檢：門檻是常見的參考值
// 分散型 ETF 不算「單一股票」；槓桿、反向的除外
const US_ETF=new Set('SPY VOO IVV VTI VT VEA VWO VXUS QQQ QQQM DIA IWM SCHD SCHB SCHX VYM VUG VTV BND AGG TLT VIG SPLG ITOT ACWI'.split(' ')),isFund=h=>!h.tracks&&(h.market==='TW'?/^00\d+[A-KM-QS-Z]?$/.test(h.symbol):US_ETF.has(h.symbol));
function health(){const w=worthLast();if(!w)return[];const o=[],add=(k,lv,v,s,go)=>o.push({k,lv,v,s,go}),lp=hasPay()?1:null,lc=lastOf('card'),mth=sum(fixedNow().filter(f=>f.kind!=='invest'),f=>perYear(f)/12)+loanPay(thisM)+(lc!=null?avgCard(lc,12)||0:0)+miscAvg();
 let inc=0;if(lp!=null)for(let i=0;i<12;i++)inc+=payAt(thisM-i,'pay',plan().raise);
 if(mth&&w.cash==null)add('緊急預備金',1,'沒有存款紀錄','填銀行存款後，會算出能撐幾個月','assets/cash');else if(mth){const c=w.cash/mth;add('緊急預備金',c>=6?0:c>=3?1:2,c.toFixed(1)+' 個月','現金能撐幾個月的支出，至少 6 個月比較安心','assets/cash')}
 const bill=sum(list('big').filter(b=>!b.paid&&ix(b.ym)<=thisM+12),b=>b.amount)+(lp!=null?taxBill(taxYear(),plan()):0);if(bill)add('一年內大額付款',(w.cash||0)>=bill?0:w.liq>=bill*2?1:2,wan(bill),(w.cash||0)>=bill?'現金夠付':`現金還差 ${wan(bill-(w.cash||0))}，要先規劃賣股`,'plan');
 const L=live();if(L&&w.liq){const g={};for(const x of L.a)if(x.v&&x.h.market!=='USD'&&!isFund(x.h)){const k=x.h.tracks||x.h.symbol;g[k]=(g[k]||0)+x.v}const t=Object.entries(g).sort((a,b)=>b[1]-a[1])[0];if(t){const p=t[1]/w.liq*100;add('單一股票比重',p<25?0:p<50?1:2,Math.round(p)+'%',t[0]===company()?`${t[0]} 相關占股票加現金的比例。薪水也來自公司，風險會疊在一起`:`${t[0]} 相關占股票加現金的比例，它跌的時候影響最大`,'assets/hold')}}
 if(inc){const p=loanPay(thisM)*12/inc*100;if(p)add('還款占收入',p<30?0:p<40?1:2,Math.round(p)+'%','一年還款 ÷ 實發薪資，30% 以下比較輕鬆','assets/loan')}
 if(inc){const s=(inc-mth*12)/inc*100;add('儲蓄率',s>=20?0:s>=5?1:2,Math.round(s)+'%','薪資扣掉支出後剩下的比例，不含 RSU','flow/sum')}
 const ins=sum(fixedNow().filter(f=>f.cat==='ins'),perYear);if(inc)add('保費占收入',!ins?1:ins/inc<=.1?0:1,ins?(ins/inc*100).toFixed(1)+'%':'沒有紀錄',ins?'常見參考是收入的 10% 上下，保障內容也要一起看':'把保單記下來，才知道保障夠不夠','flow/fixed');
 return o.sort((a,b)=>b.lv-a.lv)}



// ---- 年度回顧：只比兩邊都有紀錄的項目，避免新加入的資產被當成成長
function recap(y){const t0=y*12-1,t1=Math.min(thisM,y*12+11),bs=backSeries(Math.max(1,thisM-t0)).filter(x=>x.t>=t0&&x.t<=t1),back=bs.length>1&&bs[0].t<=y*12,a=back?bs[0]:worth(t0)||worth(y*12),b=back?bs.at(-1):worth(t1);if(!a||!b||a.t>=b.t)return null;const ks=['tw','us','cash'].filter(k=>a[k]!=null&&b[k]!=null),nw=['tw','us','cash'].filter(k=>a[k]==null&&b[k]!=null),v=(w)=>sum(ks,k=>w[k])+(w.prop||0)-(w.loan||0),pts=[];
 if(back)for(const w of bs)pts.push({t:w.t,v:v(w)});else for(let t=a.t;t<=b.t;t++){const w=worth(t);if(w&&ks.every(k=>w[k]!=null))pts.push({t,v:v(w)})}
 let pay=0;for(let i=0;i<12;i++)if(y*12+i<=thisM)pay+=payAt(y*12+i,'pay',plan().raise);let paid=0;for(let t=a.t+1;t<=b.t;t++)paid+=loanPay(t);const big=sum(list('big').filter(x=>x.paid&&yr(ix(x.ym))===y),x=>x.amount);
 return{y,a,b,back,from:v(a),to:v(b),diff:v(b)-v(a),pct:v(a)>0?(v(b)/v(a)-1)*100:null,ks,nw,nv:sum(nw,k=>b[k]),pts,pay,rsu:compY(y).rsu,gain:esppGain(y),paid,big,top:pts.reduce((m,p)=>!m||p.v>m.v?p:m,null)}}
