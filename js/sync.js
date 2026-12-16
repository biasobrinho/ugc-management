/* sync.js — login e sincronização entre aparelhos (Supabase, via REST, sem biblioteca externa).
   Cada aparelho continua salvando localmente; a nuvem guarda uma cópia que é juntada registro a registro
   (o mais recente vence; registros apagados viram lápides para não voltarem). */
import {COLS,syncSnapshot,applySynced,setAfterSave} from './core.js';
import {SUPABASE_URL,SUPABASE_KEY} from './config.js';

const SK='ugcm-sess';
let sess=null,running=null,again=false,applying=false,timer=null,statusCb=()=>{},last={t:0,msg:'',bad:false};
try{sess=JSON.parse(localStorage.getItem(SK)||'null')}catch(e){}
const saveSess=s=>{sess=s;try{s?localStorage.setItem(SK,JSON.stringify(s)):localStorage.removeItem(SK)}catch(e){}};

export const syncConfigured=()=>!!(SUPABASE_URL&&SUPABASE_KEY);
export const syncUser=()=>sess?sess.email:'';
export const syncState=()=>last;
export const onSyncStatus=f=>{statusCb=f;f(last)};
function status(msg,bad=false){last={t:Date.now(),msg,bad};statusCb(last)}
const hora=()=>new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});

/* ---------- junção (pura, testável) ---------- */
const ver=r=>+r.upd||+r.criado||0;
export function mergeSnaps(L,R){
  const del={...(R.del||{})};
  for(const k in (L.del||{}))if(!(del[k]>=L.del[k]))del[k]=L.del[k];
  const lc=L.cfg||{},rc=R.cfg||{};
  const out={cfg:(+lc.cfgUpd||0)>=(+rc.cfgUpd||0)?lc:rc,del};
  for(const c of COLS){
    const m={};
    for(const r of (R[c]||[]))if(r&&r.id)m[r.id]=r;
    for(const r of (L[c]||[]))if(r&&r.id&&(!m[r.id]||ver(r)>=ver(m[r.id])))m[r.id]=r;
    out[c]=Object.values(m).filter(r=>!(del[c+':'+r.id]>=ver(r)));
  }
  return out;
}
const canon=s=>{const o={cfg:s.cfg,del:s.del};for(const c of COLS)o[c]=(s[c]||[]).slice().sort((a,b)=>a.id<b.id?-1:1);return JSON.stringify(o)};

/* ---------- HTTP ---------- */
async function call(path,opt={},auth=true){
  const h={apikey:SUPABASE_KEY,'Content-Type':'application/json',...(opt.headers||{})};
  if(auth&&sess)h.Authorization='Bearer '+sess.access_token;
  const r=await fetch(SUPABASE_URL.replace(/\/$/,'')+path,{...opt,headers:h});
  let body=null;try{body=await r.json()}catch(e){}
  if(!r.ok){const e=new Error(body?.erro||body?.msg||body?.error_description||body?.message||('HTTP '+r.status));e.status=r.status;throw e}
  return body;
}
function keep(b){saveSess({access_token:b.access_token,refresh_token:b.refresh_token,expires_at:Date.now()+(b.expires_in||3600)*1000,email:b.user?.email||sess?.email||'',uid:b.user?.id||sess?.uid})}
async function fresh(force){
  if(!sess)throw Object.assign(new Error('sem login'),{status:401});
  if(!force&&sess.expires_at-Date.now()>60e3)return;
  try{keep(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:sess.refresh_token})},false))}
  catch(e){if(e.status>=400&&e.status<500){saveSess(null);status('Sessão expirada: entre de novo em Configurações para sincronizar.',true)}throw e}
}

/* chamada autenticada para outras partes do app (tabelas e funções do Supabase) */
export async function supa(path,opt={}){
  if(!syncConfigured()||!sess)throw new Error('Entre com o login da Bia em Configurações.');
  await fresh(false);
  try{return await call(path,opt)}
  catch(e){if(e.status===401){await fresh(true);return call(path,opt)}throw e}
}

export async function login(email,senha){
  if(!syncConfigured())throw new Error('Sincronização ainda não configurada neste app.');
  let b;
  try{b=await call('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password:senha})},false)}
  catch(e){throw new Error(e.status===400?'E-mail ou senha incorretos.':'Sem conexão com o servidor. Tente de novo.')}
  keep(b);await syncNow();return sess.email;
}
export async function logout(){
  try{if(sess)await call('/auth/v1/logout',{method:'POST'})}catch(e){}
  saveSess(null);status('Salvo só neste aparelho (sem login)');
}

/* ---------- ciclo de sincronização ---------- */
/* não troca a tela embaixo de quem está digitando: tenta de novo em 5 s */
const editando=()=>{const a=document.activeElement;return !!(a&&a.matches('input:not([type=search]),textarea,select')&&a.closest('#view'))};
async function once(){
  await fresh(false);
  let rows;
  try{rows=await call(`/rest/v1/app_state?select=data,updated_at&user_id=eq.${sess.uid}`)}
  catch(e){if(e.status===401){await fresh(true);rows=await call(`/rest/v1/app_state?select=data,updated_at&user_id=eq.${sess.uid}`)}else throw e}
  const L=syncSnapshot(),R=rows&&rows[0]?rows[0].data:null;
  const M=R?mergeSnaps(L,R):L;
  if(canon(M)!==canon(L)&&editando()){clearTimeout(timer);timer=setTimeout(syncNow,5000);return}
  if(canon(M)!==canon(L)){applying=true;try{applySynced(M)}finally{applying=false}}
  if(!R||canon(M)!==canon(R)){
    await call('/rest/v1/app_state?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:sess.uid,data:M,updated_at:new Date().toISOString()})});
  }
}
export function syncNow(){
  if(!syncConfigured()||!sess)return Promise.resolve();
  if(running){again=true;return running}
  running=(async()=>{
    do{again=false;
      try{await once();status(`Sincronizado às ${hora()}`)}
      catch(e){console.warn('sync',e);if(sess)status(navigator.onLine===false?'Sem internet: salvo neste aparelho, sincroniza quando voltar.':'Não consegui sincronizar agora. Os dados estão salvos neste aparelho.',true);break}
    }while(again);
    running=null;
  })();
  return running;
}
export function initSync(){
  if(!syncConfigured()){return}
  if(!sess)status('Salvo só neste aparelho. Entre em Configurações para sincronizar.');
  setAfterSave(()=>{if(applying||!sess)return;clearTimeout(timer);status('Sincronizando…');timer=setTimeout(syncNow,1500)});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow()});
  addEventListener('online',()=>syncNow());
  setInterval(()=>{if(document.visibilityState==='visible')syncNow()},30e3);
  syncNow();
}
