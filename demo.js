// 預覽模式：不用登入，資料全部在這裡用固定的亂數產生，和任何人的資料無關。
// 只放在記憶體，不連資料庫、不存到裝置，重新整理就消失。
const DEMO=(()=>{let seed=20471;const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rn=(a,b,s=1)=>Math.round((a+R()*(b-a))/s)*s,N=()=>Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.28318*R());
const D=t=>new Date(Date.UTC(yr(t),mo(t)-1,1)),ds=n=>new Date(n*864e5).toISOString().slice(0,10),day=(t,d)=>`${key(t)}-${String(d).padStart(2,'0')}`,T0=today0();
// 五年多的虛構收盤價：從起點隨機走到終點
function walk(a,b,vol,dp){const days=[];for(let n=T0-1930;n<=T0;n++){const w=new Date(n*864e5).getUTCDay();if(w&&w<6)days.push(n)}const k=days.length-1,x=[0];for(let i=1;i<=k;i++)x.push(x[i-1]+N()*vol);const e=x[k];return days.map((n,i)=>[n,+(a*(b/a)**(i/k)*Math.exp(x[i]-e*i/k)).toFixed(dp)])}
const PX={'TW:0050':['元大台灣50',31,58.4,.010,2],'TW:2330':['台積電',540,1085,.016,0],'TW:00878':['國泰永續高股息',16.8,22.6,.007,2],'US:MU':['Micron Technology',68,412.6,.026,2],'US:VOO':['Vanguard S&P 500 ETF',352,588.2,.009,2],'FX:USDTWD':['美元',28.4,31.65,.003,3],'FX:JPYTWD':['日圓',.262,.2061,.004,5],'FX:GBPTWD':['英鎊',38.6,41.8,.004,3],'FX:EURTWD':['歐元',33.5,35.1,.003,3],'FX:CNYTWD':['人民幣',4.35,4.42,.002,4]},H={},Q={},M={},V={};
for(const k in PX){const[n,a,b,v,d]=PX[k],h=H[k]=walk(a,b,v,d),[market,symbol]=k.split(':'),z=h.at(-1),p=h.at(-2);Q[k]={market,symbol,name:n,close:z[1],prev:p[1],d:ds(z[0])};V[k]=[];if(symbol==='MU'||symbol==='USDTWD')for(const[t,c]of h){const m=symbol+':'+ds(t).slice(0,7);(M[m]??={symbol,m:m.slice(-7),first:c,last:c}).last=c}}
for(let i=0;i<20;i++){const n=T0-40-i*91;V['TW:00878'].push([n,.32]);V['TW:2330'].push([n+9,4.5]);V['US:VOO'].push([n+4,1.72]);V['US:MU'].push([n+15,.115]);if(i%2)V['TW:0050'].push([n+20,.55])}
const px=(k,n)=>pxAt(H[k],n);function pxAt(h,n){let r=h[0][1];for(const[d,c]of h){if(d>n)break;r=c}return r}
const dn=s=>Math.floor(Date.parse(s+'T00:00:00Z')/864e5);
const TG=[['A',560,3,'買進'],['B',455,5,'買進'],['C',430,5,'中立'],['D',520,6,'加碼'],['E',480,6,'買進'],['F',390,12,'中立'],['G',500,13,'買進'],['H',470,20,'加碼'],['I',610,27,'買進'],['J',360,34,'減碼'],['K',495,41,'買進']].map(([f,price,n,rating])=>({firm:'虛構機構 '+f,price,d:ds(T0-n),rating,source:'範例'}));TG.push({firm:'*',price:488,d:ds(T0),rating:'28',source:'範例'});
function fill(){for(const k in S)S[k]={};const y=now.getFullYear(),t1=doneM-1,t0=thisM-32,put=(k,i,d)=>{S[k][i]=d};
 put('settings','app',{company:'MU'});put('settings','espp',{on:true,pct:10,disc:15,start:2});put('settings','accts',{items:[{id:'a1',name:'玉山薪轉'},{id:'a2',name:'台新數位帳戶'}]});put('settings','fcash',{items:[{id:'x1',cur:'JPY',name:'日本旅遊基金',from:null,h:{[key(thisM)]:120000}}]});put('settings','goal',{amount:8000000,year:y+5});
 const B={[y-4]:56000,[y-3]:59400,[y-2]:64200,[y-1]:75800,[y]:80300},G={[y-4]:'E1',[y-3]:'E1',[y-2]:'E2',[y-1]:'E2',[y]:'E2'};for(const k in B)put('years',k,{base:B[k],grade:G[k],ipp:Math.round(B[k]*(1.4+R()*.5))});S.years[y-1].ups=[{k:'y',m:null,base:67900},{k:'s',m:8,base:75800}];
 put('cards','c1',{bank:'cathay',name:'國泰世華',close:8,due:23,auto:true,sure:true,use:'日常消費',order:1});put('cards','c2',{bank:'esun',name:'玉山',close:18,due:3,auto:false,sure:true,use:'網購、訂閱',order:2});
 [['房租',14000,'home','m'],['孝親費',6000,'family','m'],['手機和網路',1198,'sub','m'],['醫療險',19600,'ins','y',3],['車險',22400,'ins','y',6],['牌照稅',7120,'car','y',4],['定期定額',8000,'invest','m']].forEach(([name,amount,cat,freq,month],i)=>put('fixed','f'+i,{name,amount,cat,freq,...(month?{month}:{}),kind:cat==='invest'?'invest':'live',from:key(t0-12),order:i}));
 put('loans','l1',{type:'car',name:'車貸',start:key(thisM-20),amount:420000,rate:3.2,months:60,pay:7585,bal:287000,balYm:key(thisM)});put('loans','l2',{type:'house',name:'房貸',start:key(thisM+27),amount:7800000,rate:2.2,months:360,grace:24});
 put('props','p1',{type:'presale',name:'預售屋',ym:key(thisM+26)});[['簽約金',200000,-18,1],['開工款',150000,-9,1],['工程款',120000,-3,1],['工程款',180000,8,0],['工程款',180000,16,0],['交屋款',420000,26,0]].forEach(([name,amount,o,p],i)=>put('big','b'+i,{name:name==='工程款'?`第 ${i-1} 期工程款`:name,amount,ym:key(thisM+o),paid:!!p,prop:'p1',note:''}));
 // RSU：四份授予，各分四年
 [[-41,56],[-30,44],[-16,64],[-5,72]].forEach(([o,n],i)=>put('grants','g'+i,{date:day(thisM+o,15),shares:n,plan:'y4',note:'',vests:[12,24,36,48].map(a=>({d:day(thisM+o+a,15),shares:n/4,price:null}))}));
 const sell=(id,lot,sym,market,o,n,cd,name)=>{let q=T0+o;while([0,6].includes(new Date(q*864e5).getUTCDay()))q--;const k=market+':'+sym;put('sells',id,{market,symbol:sym,name,...(lot?{lot}:{}),d:ds(q),shares:n,price:px(k,q),cost:cd<0?px(k,T0+cd):cd,fee:market==='US'?5:Math.round(n*px(k,q)*.0044),fx:market==='US'?px('FX:USDTWD',q):1})};
 sell('s3','','2330','TW',-110,100,612,'台積電');sell('s4','','00878','TW',-400,2000,18.6,'國泰永續高股息');
 // 每月收支，存款由收支推出來
 let cash=720000;for(let t=t0;t<=t1;t++){const b=baseM(t),pay=Math.round(b*.93-b*.1)+(mo(t)===1?Math.round((S.years[yr(t)]?.ipp||0)*.9):0),c1=rn(6500,12500,10),c2=rn(2800,mo(t)===11?14000:6800,10),misc=rn(2500,5200,100);put('months',key(t),{pay,espp:Math.round(b*.1),cards:{c1,c2},misc});const f=flow(t);cash+=pay-c1-c2-misc-f.live-f.loan-f.big-f.inv+sum(sells().filter(z=>z.market==='TW'&&ix(z.d)===t),z=>z.proceeds)+rn(-1500,1500,100);cash=Math.max(60000,Math.round(cash));const a1=Math.round(cash*.35/100)*100;Object.assign(S.months[key(t)],{cash,accts:{a1,a2:cash-a1}})}
 // 賣過一些股票，剩下的就是現在持股
 const past=vests().filter(v=>v.d<=isoToday()),rs=sum(past,v=>v.shares),es=esppList().filter(p=>p.done),en=sum(es,p=>p.sh),e0=Math.floor(en*.6);sell('s1','RSU','MU','US',-250,18,-790,'美光');sell('s2','ESPP','MU','US',-170,e0,Math.round((es[0]?.last||90)*100)/100,'美光');
 const hold=(id,o)=>put('holdings',id,o);hold('US-MU',{market:'US',symbol:'MU',name:'美光',shares:rs-18+en-e0,cost:null});hold('US-VOO',{market:'US',symbol:'VOO',name:'標普 500 ETF',shares:14,cost:436.2});hold('USD-CASH',{market:'USD',symbol:'USD',name:'美金現金',shares:820});hold('TW-0050',{market:'TW',symbol:'0050',name:'元大台灣50',shares:6000,cost:38.7});hold('TW-2330',{market:'TW',symbol:'2330',name:'台積電',shares:230,cost:612});hold('TW-00878',{market:'TW',symbol:'00878',name:'國泰永續高股息',shares:8000,cost:18.9});
 HIST.map=H;HIST.divs=V;const o=coLots();if(o?.rsu.cost!=null)S.holdings['US-MU'].cost=Math.round((o.rsu.shares*o.rsu.cost+o.espp.shares*(o.espp.cost||0))/(o.rsu.shares+o.espp.shares)*100)/100;
 for(const[k,net,tax,rate,w]of[[y-2,498000,24900,5,21300],[y-1,742000,46340,12,33800]])put('taxes',String(k),{gross:net+424000,net,tax,rate,withheld:w,due:tax-w,paidOn:`${k+1}-05-18`})}
let done=false;const mem={
 async load(){QUOTE.map=Q;MARK.map=M;TARGET.list=TG;SNAP.list=[];SHOT.can=false;SHOT.list=[];PUSH.on=false;HIST.map=H;HIST.divs=V;if(!done){done=true;fill()}},
 async quotes(){},async hist(){HIST.ready=true},async drafts(){},async pushSub(){return null},async pushState(){PUSH.on=false},async pushOff(){},async backups(){return[]},async drop(){},
 async put(k,i,p){S[k][i]=DB.merge(S[k][i]||{},p)},async del(k,i){delete S[k][i]},async delMany(k,l){for(const i of l)delete S[k][i]},async putMany(k,r){for(const[i,p]of r)S[k][i]=DB.merge(S[k][i]||{},p)},async bulk(r){for(const x of r)S[x.kind][x.id]=x.data},
 async find(m,s){return Q[m+':'+s]||null}};
for(const k of['send','pushOn','pushTest','backup','rollback'])mem[k]=async()=>{throw new Error('demo')};
// 換掉所有會連線的方法；離開預覽是重新載入網頁，就會恢復
return{start(){const no=()=>{throw new Error('demo')};Object.assign(DB,mem,{sb:{auth:{signOut:async()=>{},updateUser:async()=>({error:{}})},from:no,rpc:async()=>({error:{}}),functions:{invoke:no}}})}}})();
