// 資料存取：每個人只讀得到自己的紀錄（由資料庫強制）
const DB=(()=>{const sb=supabase.createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=obj(b[k])&&obj(o[k])?merge(o[k],b[k]):b[k];return o};
const ok=({data,error})=>{if(error)throw error;return data};
let q=Promise.resolve();const line=f=>{const p=q.then(f);q=p.catch(()=>{});return p};
async function page(t,sel,ord){const all=[];for(let i=0;;i+=1000){let r=sb.from(t).select(sel);for(const o of ord)r=r.order(o);const d=ok(await r.range(i,i+999));all.push(...d);if(d.length<1000)return all}}
return{sb,merge,
 async load(){const since=new Date(Date.now()-400*864e5).toISOString().slice(0,10),[rows,snaps,can]=await Promise.all([page('records','kind,id,data',['kind','id']),sb.from('snapshots').select('d,tw,us,fx,missing').gte('d',since).order('d').then(ok),sb.rpc('can_inbox').then(r=>r.data===true,()=>false)]);
  for(const k in S)S[k]={};for(const r of rows)if(S[r.kind])S[r.kind][r.id]=r.data;SNAP.list=snaps;SHOT.can=can;await Promise.all([DB.quotes(),DB.drafts()])},
 async quotes(){const s=[...new Set([...Object.values(S.holdings).map(h=>h.symbol),company(),'USDTWD'].filter(Boolean))];const d=ok(await sb.from('quotes').select().in('symbol',s));QUOTE.map={};for(const x of d)QUOTE.map[x.market+':'+x.symbol]=x;MARK.map={};if(company())for(const x of ok(await sb.from('marks').select().in('symbol',[company(),'USDTWD']).limit(1000)))MARK.map[x.symbol+':'+x.m]=x},
 async drafts(){SHOT.list=SHOT.can?ok(await sb.from('drafts').select('id,status,shots,data,created_at').order('created_at')):[]},
 put:(kind,id,patch)=>line(async()=>{const data=merge(S[kind][id]||{},patch);ok(await sb.from('records').upsert({kind,id,data,updated_at:new Date().toISOString()},{onConflict:'user_id,kind,id'}));S[kind][id]=data}),
 del:(kind,id)=>line(async()=>{ok(await sb.from('records').delete().eq('kind',kind).eq('id',id));delete S[kind][id]}),
 bulk:rows=>line(async()=>{for(let i=0;i<rows.length;i+=200)ok(await sb.from('records').upsert(rows.slice(i,i+200).map(({kind,id,data})=>({kind,id,data})),{onConflict:'user_id,kind,id'}))}),
 async find(market,s,history){if(market==='TW')return ok(await sb.from('quotes').select().eq('market','TW').eq('symbol',s).maybeSingle());const{data,error}=await sb.functions.invoke('quotes',{body:{symbol:s,history}});if(error){if(error.context?.status===404)return null;throw error}return data},
 async send(images){const id=crypto.randomUUID();for(const image of images)ok(await sb.from('shots').insert({batch:id,mime:'image/jpeg',image}));ok(await sb.from('drafts').insert({id,shots:images.length}))},
 async drop(id){ok(await sb.from('shots').delete().eq('batch',id));ok(await sb.from('drafts').delete().eq('id',id))}}})();
