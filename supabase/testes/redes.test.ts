// Testa a função "redes" com Instagram, TikTok e Supabase simulados. Rodar: deno run -A --no-check supabase/testes/redes.test.ts
const UID="11111111-1111-1111-1111-111111111111";
Deno.env.set("SUPABASE_URL","http://sb.local");Deno.env.set("SUPABASE_SERVICE_ROLE_KEY","svc");
for(const [k,v] of Object.entries({IG_CLIENT_ID:"igid",IG_CLIENT_SECRET:"igsec",TT_CLIENT_KEY:"ttkey",TT_CLIENT_SECRET:"ttsec",REDES_CRON:"cronseg"}))Deno.env.set(k,v);
const T:Record<string,any[]>={redes_contas:[],redes_midias:[],redes_seguidores:[]};
const PK:Record<string,string[]>={redes_contas:["user_id","rede"],redes_midias:["user_id","rede","midia_id"],redes_seguidores:["user_id","rede","dia"]};
const log:string[]=[];
const now=Date.now(),iso=(h:number)=>new Date(now-h*3600e3).toISOString();
let igMedia=[
 {id:"r1",caption:"Reel novo",media_type:"VIDEO",media_product_type:"REELS",permalink:"https://www.instagram.com/reel/R1/",timestamp:iso(26),like_count:10,comments_count:2},
 {id:"f1",caption:"Feed",media_type:"CAROUSEL_ALBUM",media_product_type:"FEED",permalink:"https://www.instagram.com/p/F1/",timestamp:iso(100),like_count:5,comments_count:1},
];
function filt(rows:any[],u:URL){let r=rows;for(const [k,v] of u.searchParams){if(["select","on_conflict","order","limit"].includes(k))continue;
  if(v.startsWith("eq."))r=r.filter(x=>String(x[k])===v.slice(3));else if(v.startsWith("in.(")){const vs=v.slice(4,-1).split(",").map(s=>s.replace(/^"|"$/g,""));r=r.filter(x=>vs.includes(String(x[k])))}}return r}
const J=(o:unknown,s=200,h:Record<string,string>={})=>new Response(o===undefined?null:JSON.stringify(o),{status:s,headers:{"Content-Type":"application/json",...h}});
globalThis.fetch=async(input:any,init?:any)=>{
  const req=input instanceof Request?input:new Request(input,init);const u=new URL(req.url);const body=req.method!=="GET"&&req.method!=="HEAD"?await req.text():"";
  log.push(req.method+" "+u.host+u.pathname);
  if(u.host==="sb.local"){
    if(u.pathname==="/auth/v1/user"){return (req.headers.get("Authorization")==="Bearer userjwt")?J({id:UID,aud:"authenticated",email:"b@x"}):J({msg:"bad jwt"},401)}
    const t=u.pathname.split("/").pop()!;const rows=T[t];
    if(req.method==="GET"||req.method==="HEAD"){const r=filt(rows,u);return J(req.method==="HEAD"?undefined:r,200,{"content-range":`0-${r.length}/${r.length}`})}
    if(req.method==="POST"){const arr=[].concat(JSON.parse(body));for(const o of arr){const i=rows.findIndex(x=>PK[t].every(k=>x[k]===o[k]));if(i>=0)rows[i]={...rows[i],...o};else rows.push(o)}return J(undefined,201)}
    if(req.method==="PATCH"){const o=JSON.parse(body);for(const x of filt(rows,u))Object.assign(x,o);return J(undefined,204)}
    if(req.method==="DELETE"){const del=filt(rows,u);T[t]=rows.filter(x=>!del.includes(x));return J(undefined,204)}
  }
  if(u.host==="api.instagram.com"){const p=new URLSearchParams(body);if(p.get("code")!=="IGCODE")return J({error_type:"OAuthException",code:400,error_message:"code inválido"},400);if(p.get("redirect_uri")!=="https://biasobrinho.github.io/ugc-management/")return J({error_message:"redirect"},400);return J({access_token:"short",user_id:999})}
  if(u.host==="graph.instagram.com"){
    if(u.pathname==="/access_token")return J({access_token:"long1",token_type:"bearer",expires_in:5184000});
    if(u.pathname==="/refresh_access_token")return J({access_token:"long2",expires_in:5184000});
    if(u.searchParams.get("access_token")==="dead")return J({error:{message:"Error validating access token",type:"OAuthException",code:190}},400);
    if(u.pathname==="/me")return J({user_id:"999",username:"biasobrinho",followers_count:4321});
    if(u.pathname==="/me/media")return J({data:igMedia,paging:{}});
    const m=u.pathname.match(/^\/(\w+)\/insights$/);if(m){const ms=u.searchParams.get("metric")!.split(",");
      if(m[1]==="f1"&&ms.includes("views"))return J({error:{message:"views not supported",code:100}},400);
      if(ms.includes("reels_skip_rate"))return J({error:{message:"not available",code:100}},400);
      const val:any={reach:800,views:1200,likes:11,comments:3,saved:9,shares:4,ig_reels_avg_watch_time:6450,profile_visits:22,follows:2};
      return J({data:ms.map(n=>n==="profile_visits"?{name:n,total_value:{value:val[n]}}:{name:n,period:"lifetime",values:[{value:val[n]}]})})}
  }
  if(u.host==="open.tiktokapis.com"){
    if(u.pathname==="/v2/oauth/token/"){const p=new URLSearchParams(body);if(p.get("client_secret")!=="ttsec")return J({error:"invalid_client"},400);
      return J({access_token:p.get("grant_type")==="refresh_token"?"tt2":"tt1",refresh_token:"ttr",open_id:"oid",expires_in:86400,refresh_expires_in:31536000})}
    if(u.pathname==="/v2/user/info/")return J({data:{user:{open_id:"oid",display_name:"Bia",follower_count:777}},error:{code:"ok",message:""}});
    if(u.pathname==="/v2/video/list/"){const b=JSON.parse(body);
      if(!b.cursor)return J({data:{videos:[{id:"7301",title:"Video 1",create_time:Math.floor((now-50*3600e3)/1000),share_url:"https://www.tiktok.com/@bia/video/7301",duration:30,view_count:500,like_count:40,comment_count:3,share_count:2}],cursor:111,has_more:true},error:{code:"ok"}});
      return J({data:{videos:[{id:"7200",title:"Velho",create_time:Math.floor((now-60*864e5)/1000),duration:10,view_count:9,like_count:1,comment_count:0,share_count:0}],cursor:222,has_more:false},error:{code:"ok"}})}
  }
  return J({erro:"sem mock "+req.url},404);
};
let handler:any;(Deno as any).serve=(h:any)=>{handler=h};
await import(new URL("../functions/redes/index.ts", import.meta.url).href);
const call=(o:any,h:Record<string,string>={Authorization:"Bearer userjwt"})=>handler(new Request("http://f/redes",{method:"POST",headers:{"Content-Type":"application/json",...h},body:JSON.stringify(o)})).then(async(r:Response)=>({s:r.status,b:await r.json()}));
let fail=0;const ok=(c:any,m:string)=>{console.log((c?"PASS ":"FAIL ")+m);if(!c)fail++};

ok((await call({acao:"iniciar",rede:"instagram"},{})).s===401,"sem login é recusado");
const ini=await call({acao:"iniciar",rede:"instagram"});const au=new URL(ini.b.url);
ok(au.host==="www.instagram.com"&&au.searchParams.get("scope")==="instagram_business_basic,instagram_business_manage_insights","URL de login do Instagram");
const state=au.searchParams.get("state")!;
ok((await call({acao:"conectar",code:"IGCODE#_",state:state.replace(/.$/,"x")})).s===400,"state adulterado é recusado");
const con=await call({acao:"conectar",code:"IGCODE#_",state});
ok(con.s===200&&con.b.usuario==="@biasobrinho"&&con.b.coleta.ok,"conecta e coleta Instagram "+JSON.stringify(con.b));
const c=T.redes_contas[0];ok(c.access_token==="long1"&&c.seguidores===4321,"token longo salvo");
const r1=T.redes_midias.find(x=>x.midia_id==="r1"),f1=T.redes_midias.find(x=>x.midia_id==="f1");
ok(r1&&r1.fotos["24 horas"]&&r1.fotos["24 horas"].alcance===800&&r1.fotos["24 horas"].tempoMedio===6.5&&r1.tipo==="Reels","Reel de 26h ganha medição de 24h com tempo médio em s");
ok(f1&&f1.fotos["inicial"]&&f1.fotos["inicial"].dias===4&&f1.fotos.inicial.visitas===22&&f1.fotos.inicial.seguidores===2&&f1.metricas.alcance===800&&f1.metricas.views===undefined&&f1.tipo==="Carrossel","post fora das janelas ganha leitura inicial (views indisponível tratado) "+JSON.stringify(f1?.fotos));
ok(T.redes_seguidores.length===1&&T.redes_seguidores[0].total===4321,"seguidores do dia");
// segunda coleta 0h depois: não duplica fotos e não cria 'inicial' de novo
const antes=JSON.stringify(T.redes_midias.map(x=>x.fotos));
ok((await call({acao:"coleta"},{"x-redes-cron":"errado"})).s===401,"cron com segredo errado recusado");
const col=await call({acao:"coleta"},{"x-redes-cron":"cronseg"});ok(col.s===200&&col.b.resultado[0].ok,"cron coleta");
ok(JSON.stringify(T.redes_midias.map(x=>x.fotos))===antes,"coleta repetida não muda as medições");
// token perto de expirar é renovado
T.redes_contas[0].expira_em=new Date(now+5*864e5).toISOString();await call({acao:"atualizar"});
ok(T.redes_contas[0].access_token==="long2","token do Instagram renovado quando faltam menos de 15 dias");
// token morto: erro registrado
T.redes_contas[0].access_token="dead";T.redes_contas[0].expira_em=new Date(now+50*864e5).toISOString();
const at=await call({acao:"atualizar"});ok(at.b.resultado[0].ok===false&&/validating/.test(T.redes_contas[0].ultimo_erro),"erro do Instagram fica registrado");
// TikTok
const ti=await call({acao:"iniciar",rede:"tiktok"});const tu=new URL(ti.b.url);ok(tu.searchParams.get("client_key")==="ttkey","URL de login do TikTok");
const tc=await call({acao:"conectar",code:"TT%2ACODE",state:tu.searchParams.get("state")});
ok(tc.s===200&&tc.b.coleta.ok,"conecta TikTok "+JSON.stringify(tc.b));
const v1=T.redes_midias.find(x=>x.midia_id==="7301"),v0=T.redes_midias.find(x=>x.midia_id==="7200");
ok(v1&&v1.fotos["48 horas"]&&v1.fotos["48 horas"].views===500&&v1.duracao===30&&!v1.fotos["24 horas"],"vídeo de 50h ganha só a medição de 48h");
ok(v0&&v0.fotos.inicial&&v0.fotos.inicial.dias===60,"primeira conexão traz vídeo antigo com leitura inicial");
T.redes_contas.find(x=>x.rede==="tiktok").expira_em=new Date(now+60e3).toISOString();
T.redes_contas.find(x=>x.rede==="instagram").access_token="long2";
const at2=await call({acao:"atualizar"});ok(at2.b.resultado.every((x:any)=>x.ok)&&T.redes_contas.find(x=>x.rede==="tiktok").access_token==="tt2","TikTok renova token de 24h");
ok(!JSON.stringify(at2.b).includes("tt2")&&!JSON.stringify(con.b).includes("long1"),"tokens nunca voltam para o app");
ok((await call({acao:"desconectar",rede:"tiktok"})).s===200&&!T.redes_contas.some(x=>x.rede==="tiktok"),"desconectar apaga o token");
console.log(fail?`${fail} falha(s)`:"tudo certo");
