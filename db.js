// 資料存取：每個人只讀得到自己的紀錄（由資料庫強制）
const DB=(()=>{const sb=supabase.createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=obj(b[k])&&obj(o[k])?merge(o[k],b[k]):b[k];return o};
const ok=({data,error})=>{if(error)throw error;return data};
let q=Promise.resolve();const line=f=>{const p=q.then(f);q=p.catch(()=>{});return p};
async function page(t,sel,ord){const all=[];for(let i=0;;i+=1000){let r=sb.from(t).select(sel);for(const o of ord)r=r.order(o);const d=ok(await r.range(i,i+999));all.push(...d);if(d.length<1000)return all}}
return{sb,merge,
 async load(){const since=new Date(Date.now()-400*864e5).toISOString().slice(0,10),[rows,snaps,can]=await Promise.all([page('records','kind,id,data',['kind','id']),sb.from('snapshots').select('d,tw,us,fx,missing').gte('d',since).order('d').then(ok),sb.rpc('can_inbox').then(r=>r.data===true,()=>false)]);
  for(const k in S)S[k]={};for(const r of rows)if(S[r.kind])S[r.kind][r.id]=r.data;SNAP.list=rows.length?snaps:[];SHOT.can=can;await Promise.all([DB.quotes(),DB.drafts(),DB.pushState().catch(()=>{})])},
 async quotes(){const s=[...new Set([...Object.values(S.holdings).map(h=>h.symbol),company(),...Object.keys(CUR).map(c=>c+'TWD')].filter(Boolean))];const d=ok(await sb.from('quotes').select().in('symbol',s));QUOTE.map={};if(company())TARGET.list=ok(await sb.from('targets').select('firm,price,d,rating,source,prev').eq('symbol',company()));for(const x of d)QUOTE.map[x.market+':'+x.symbol]=x;await DB.live().catch(()=>{});MARK.map={};if(company())for(const x of ok(await sb.from('marks').select().in('symbol',[company(),'USDTWD']).limit(1000)))MARK.map[x.symbol+':'+x.m]=x},
 // 盤中價（後端開盤時每 10 分鐘抓一次）
 async live(){const s=[...new Set([...Object.values(S.holdings).map(h=>h.symbol),company(),'USDTWD'].filter(Boolean))];return overlay(ok(await sb.from('live_quotes').select('market,symbol,price,prev,d,at').in('symbol',s)))},
 // 持股的歷史股價；第一次會請後端去抓
 async hist(){let old=false;const h=Object.values(S.holdings).filter(x=>x.market!=='USD'),need=[['FX','USDTWD'],...fcash().filter(x=>x.cur!=='USD').map(x=>['FX',x.cur+'TWD']),['TW','0050'],...(company()?[['US',company()]]:[]),...h.map(x=>[x.market,x.symbol])],read=async()=>{old=false;for(const x of ok(await sb.from('price_hist').select('market,symbol,data,divs').in('symbol',[...new Set(need.map(x=>x[1]))]))){const k=x.market+':'+x.symbol;HIST.map[k]=x.data;HIST.divs[k]=x.divs||[];if(!x.divs)old=true}},miss=()=>need.some(([m,s])=>!HIST.map[m+':'+s]);await read();if(miss()||old){const r=await sb.functions.invoke('quotes',{body:{hist:true}});if(!r.error&&r.data?.added)await read()}HIST.ready=true},
 async drafts(){SHOT.list=SHOT.can?ok(await sb.from('drafts').select('id,status,shots,data,created_at').order('created_at')):[]},
 put:(kind,id,patch)=>line(async()=>{const data=merge(S[kind][id]||{},patch);ok(await sb.from('records').upsert({kind,id,data,updated_at:new Date().toISOString()},{onConflict:'user_id,kind,id'}));S[kind][id]=data}),
 del:(kind,id)=>line(async()=>{ok(await sb.from('records').delete().eq('kind',kind).eq('id',id));delete S[kind][id]}),
 bulk:rows=>line(async()=>{for(let i=0;i<rows.length;i+=200)ok(await sb.from('records').upsert(rows.slice(i,i+200).map(({kind,id,data})=>({kind,id,data})),{onConflict:'user_id,kind,id'}))}),
 delMany:(kind,ids)=>line(async()=>{if(!ids.length)return;ok(await sb.from('records').delete().eq('kind',kind).in('id',ids));for(const i of ids)delete S[kind][i]}),
 putMany:(kind,rows)=>line(async()=>{if(!rows.length)return;const n=rows.map(([id,p])=>({kind,id,data:merge(S[kind][id]||{},p)}));ok(await sb.from('records').upsert(n,{onConflict:'user_id,kind,id'}));for(const x of n)S[kind][x.id]=x.data}),
 async names(l){return Object.fromEntries(ok(await sb.from('quotes').select('symbol,name').eq('market','TW').in('name',l)).map(x=>[x.name,x.symbol]))},
 async find(market,s,history){if(market==='TW')return ok(await sb.from('quotes').select().eq('market','TW').eq('symbol',s).maybeSingle());const{data,error}=await sb.functions.invoke('quotes',{body:{symbol:s,history}});if(error){if(error.context?.status===404)return null;throw error}return data},
 async send(images){const id=crypto.randomUUID();for(const image of images)ok(await sb.from('shots').insert({batch:id,mime:'image/jpeg',image}));ok(await sb.from('drafts').insert({id,shots:images.length}))},
// 手機通知：這台裝置有沒有開
 async pushSub(){const r=await navigator.serviceWorker?.getRegistration?.();return r?.pushManager?await r.pushManager.getSubscription():null},
 async pushState(){const s=await DB.pushSub().catch(()=>null);PUSH.on=false;if(s)PUSH.on=!!ok(await sb.from('push_subs').select('endpoint').eq('endpoint',s.endpoint).maybeSingle())},
 async pushOn(){const r=await navigator.serviceWorker.ready;const s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:CONFIG.push}),j=s.toJSON();ok(await sb.rpc('push_on',{e:s.endpoint,k:j.keys.p256dh,a:j.keys.auth}));PUSH.on=true},
 async pushTest(){const{data,error}=await sb.functions.invoke('notify',{body:{}});if(error)throw error;return data},
 async pushOff(){const s=await DB.pushSub();if(s){ok(await sb.from('push_subs').delete().eq('endpoint',s.endpoint));await s.unsubscribe()}PUSH.on=false},
 // 每月備份（後端自動存，留 12 份）
 async backups(){return ok(await sb.from('backups').select('id,m,n,created_at').order('created_at',{ascending:false}))},async backup(id){return ok(await sb.from('backups').select('data').eq('id',id).single()).data},async rollback(id){return ok(await sb.rpc('restore_backup',{bid:id}))},
 async drop(id){ok(await sb.from('shots').delete().eq('batch',id));ok(await sb.from('drafts').delete().eq('id',id))}}})();
