/* redes.js — métricas automáticas do Instagram e do TikTok.
   A coleta acontece no Supabase da Bia (função "redes", duas vezes por dia). Aqui o app só:
   1) conecta as contas (login oficial de cada rede, volta para cá com ?code=&state=);
   2) lê as tabelas redes_midias / redes_seguidores e junta nas Publicações e no histórico de seguidores. */
import {D,list,get,save,esc,br} from './core.js';
import {toast} from './ui.js';
import {A,rerender} from './nav.js';
import {syncConfigured,syncUser,supa} from './sync.js';

const NOME={instagram:'Instagram',tiktok:'TikTok'};
const CAMPOS=['views','alcance','curtidas','comentarios','compart','salvos','visitas','seguidores','tempoMedio'];
const MOM=['24 horas','48 horas','7 dias','30 dias'];
let contas=null,ultimaLeitura=0,ocupado=null,pedido=null;

export const redesAtivas=()=>syncConfigured()&&!!syncUser();
const diaSP=iso=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date(iso));
const horaSP=iso=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso));
const quando=iso=>iso?new Date(iso).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';

/* chave para reconhecer a mesma publicação cadastrada à mão pelo link */
export function chaveLink(u){
  if(!u)return'';
  let m=String(u).match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);if(m)return'ig:'+m[1];
  m=String(u).match(/tiktok\.com\/.*\/video\/(\d+)/i);if(m)return'tt:'+m[1];
  return String(u).trim().toLowerCase().replace(/[?#].*$/,'').replace(/\/+$/,'');
}
const nomeDe=r=>{const l=(r.legenda||'').split('\n').map(s=>s.trim()).find(Boolean)||'';return l?(l.length>60?l.slice(0,57).trimEnd()+'…':l):`${r.tipo||'Publicação'} de ${br(diaSP(r.publicado_em))}`};
const canon=o=>JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]]));

/* junta uma linha de redes_midias na lista de publicações (pura sobre D; testável) */
export function juntarMidia(r){
  const ext=`${r.rede}:${r.midia_id}`,idAuto=`rd_${r.rede}_${r.midia_id}`;
  const ck=chaveLink(r.link)||(r.rede==='tiktok'?'tt:'+r.midia_id:'');
  let p=list('publicacoes').find(x=>x.ext===ext)||(ck&&list('publicacoes').find(x=>!x.ext&&x.link&&chaveLink(x.link)===ck));
  let novo=false;
  if(!p){
    if(D.del['publicacoes:'+idAuto])return false; // a Bia apagou: não traz de volta
    novo=true;
    p={id:idAuto,nome:nomeDe(r),link:r.link||'',plataforma:NOME[r.rede],date:diaSP(r.publicado_em),hora:horaSP(r.publicado_em),formato:r.tipo||'Vídeo',medicoes:[],auto:true};
    if(r.duracao)p.duracao=Math.round(r.duracao);
  }
  const antes=JSON.stringify(p);
  const q={...p,ext,medicoes:[...(p.medicoes||[])]};
  if(!q.link&&r.link)q.link=r.link;
  if(q.duracao==null&&r.duracao)q.duracao=Math.round(r.duracao);
  for(const[k,f]of Object.entries(r.fotos||{})){
    const momento=MOM.includes(k)?k:'Personalizado';
    const id='rd_'+k;
    const i=q.medicoes.findIndex(m=>m.id===id);
    if(i<0&&momento!=='Personalizado'&&q.medicoes.some(m=>m.momento===momento))continue; // medição feita à mão vence
    const med={id,momento,data:f.data,auto:true,registrado:i>=0?q.medicoes[i].registrado:Date.now()};
    if(momento==='Personalizado')med.rotulo=f.dias!=null?`Primeira leitura (${f.dias} dias)`:'Leitura automática';
    for(const c of CAMPOS)if(f[c]!=null)med[c]=f[c];
    if(i>=0){const o=q.medicoes[i];if(o.auto===false)continue; /* a Bia editou: vale a edição */ if(canon({...o,registrado:0})===canon({...med,registrado:0}))continue;q.medicoes[i]=med}else q.medicoes.push(med);
  }
  if(!novo&&JSON.stringify(q)===antes)return false;
  save('publicacoes',q,novo?`Puxada do ${NOME[r.rede]}`:`Métricas atualizadas pelo ${NOME[r.rede]}`);
  return true;
}
export function juntarSeguidor(s){
  const plat=NOME[s.rede],id=`rd_${s.rede}_${s.dia}`;
  if(D.del['seguidores:'+id])return false;
  const cur=get('seguidores',id);
  if(!cur&&list('seguidores').some(x=>x.data===s.dia&&x.plataforma===plat))return false; // registro manual do dia vence
  if(cur&&+cur.total===+s.total)return false;
  save('seguidores',{...(cur||{}),id,data:s.dia,total:+s.total,plataforma:plat,auto:true});
  return true;
}

/* lê o que a função coletou e junta aqui (a sincronização leva para os outros aparelhos) */
export async function importarRedes(force=false){
  if(!redesAtivas())return 0;
  if(ocupado){await ocupado.catch(()=>{});if(!force||ocupado)return 0}
  if(!force&&Date.now()-ultimaLeitura<20*60e3)return 0;
  ocupado=(async()=>{try{
    contas=await supa('/rest/v1/redes_contas?select=rede,usuario,seguidores,conectado_em,ultima_coleta,ultimo_erro');
    ultimaLeitura=Date.now();
    if(!contas.length)return 0;
    const desde=new Date(Date.now()-120*864e5).toISOString();
    const midias=await supa(`/rest/v1/redes_midias?select=rede,midia_id,publicado_em,link,legenda,tipo,duracao,fotos&atualizado_em=gte.${encodeURIComponent(desde)}&order=publicado_em.asc`);
    const segs=await supa(`/rest/v1/redes_seguidores?select=rede,dia,total&dia=gte.${desde.slice(0,10)}&order=dia.asc`);
    let n=0;
    for(const r of midias)if(juntarMidia(r))n++;
    for(const s of segs)juntarSeguidor(s);
    return n;
  }catch(e){console.warn('redes',e);if(contas==null)contas=[];return 0}})();
  try{return await ocupado}finally{ocupado=null}
}

async function funcao(body){return supa('/functions/v1/redes',{method:'POST',body:JSON.stringify(body)})}

/* volta do login do Instagram/TikTok: ?code=...&state=... na URL */
export async function retornoLogin(){
  const q=new URLSearchParams(location.search);
  const code=q.get('code'),state=q.get('state'),erro=q.get('error')||q.get('error_reason');
  if(!state&&!erro)return;
  history.replaceState(null,'',location.pathname+'#config/redes');
  if(erro&&!code){toast('Conexão cancelada.');return}
  if(!redesAtivas()){toast('Entre com o login da Bia antes de conectar as redes.');return}
  toast('Conectando e puxando as métricas…');
  try{
    const r=await funcao({acao:'conectar',code,state});
    await importarRedes(true);
    toast(r.coleta&&!r.coleta.ok?`${NOME[r.rede]} conectado, mas a coleta falhou: ${r.coleta.erro}`:`${NOME[r.rede]} conectado${r.usuario?` (${r.usuario})`:''}. Métricas puxadas.`);
  }catch(e){toast('Não consegui conectar: '+e.message)}
  rerender();
}

export function painelRedes(){
  if(!syncConfigured())return`<section class="panel"><h2>Instagram e TikTok</h2><p>Disponível quando a sincronização com o Supabase estiver configurada.</p></section>`;
  if(!syncUser())return`<section class="panel"><h2>Instagram e TikTok</h2><p>Entre com o login da Bia em <b>Dados e backup</b> para conectar as redes.</p></section>`;
  if(contas==null){if(!pedido)pedido=importarRedes(true).finally(()=>{pedido=null;if(contas!=null)rerender()});return`<section class="panel"><h2>Instagram e TikTok</h2><p class="small muted">Carregando…</p></section>`}
  const linha=rede=>{const c=contas.find(x=>x.rede===rede);
    return`<section class="panel"><h2>${NOME[rede]}</h2>${c?`<p>Conectado${c.usuario?` como <b>${esc(c.usuario)}</b>`:''}${c.seguidores!=null?` · ${Number(c.seguidores).toLocaleString('pt-BR')} seguidores`:''}.</p>
      <p class="small ${c.ultimo_erro?'late':'muted'}">${c.ultimo_erro?`Última coleta falhou (${quando(c.ultima_coleta)}): ${esc(c.ultimo_erro)}`:c.ultima_coleta?`Última coleta: ${quando(c.ultima_coleta)}.`:'Ainda sem coleta.'}</p>
      <div class="vact"><button class="btn" data-a="redeCon" data-r="${rede}">Reconectar</button><button class="btn ghost danger" data-a="redeOff" data-r="${rede}">Desconectar</button></div>`
      :`<p>${rede==='instagram'?'Puxa alcance, visualizações, curtidas, comentários, salvamentos, compartilhamentos, tempo médio dos Reels e, nos posts do feed, visitas ao perfil e novos seguidores.':'Puxa visualizações, curtidas, comentários, compartilhamentos e seguidores. O TikTok não informa alcance, salvamentos nem retenção.'}</p><button class="btn pri" data-a="redeCon" data-r="${rede}">Conectar ${NOME[rede]}</button>`}</section>`};
  return`<section class="panel"><h2>Métricas automáticas</h2><p>As métricas são puxadas sozinhas às 6h e às 18h. Cada publicação nova vira uma publicação em Performance, com medições de 24 horas, 48 horas, 7 dias e 30 dias. Uma medição feita à mão nunca é substituída.</p><p class="small muted">O Instagram pode levar até 48 horas para consolidar os números.</p>${contas.length?'<button class="btn" data-a="redeAtualizar">Puxar métricas agora</button>':''}</section>`+linha('instagram')+linha('tiktok');
}

Object.assign(A,{
  redeCon:async el=>{try{const r=await funcao({acao:'iniciar',rede:el.dataset.r});location.href=r.url}catch(e){toast('Não consegui abrir o login: '+e.message)}},
  redeOff:async el=>{try{await funcao({acao:'desconectar',rede:el.dataset.r});await importarRedes(true);toast(`${NOME[el.dataset.r]} desconectado. As métricas já puxadas continuam.`);rerender()}catch(e){toast('Não consegui desconectar: '+e.message)}},
  redeAtualizar:async el=>{el.disabled=true;el.textContent='Puxando…';
    try{const r=await funcao({acao:'atualizar'});const n=await importarRedes(true);const er=(r.resultado||[]).filter(x=>!x.ok);
      toast(er.length?`Falhou: ${er.map(x=>`${NOME[x.rede]} (${x.erro})`).join('; ')}`:`Métricas puxadas. ${n} publicação(ões) atualizada(s).`)}
    catch(e){toast('Não consegui puxar agora: '+e.message)}
    rerender()},
});

export function initRedes(){
  if(!syncConfigured())return;
  retornoLogin();
  setTimeout(()=>importarRedes(),4000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')importarRedes()});
}
