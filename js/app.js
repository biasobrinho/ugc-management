/* app.js — inicialização, rotas, navegação e eventos delegados */
import {D,boot,onChange,setSaveErr,persist,esc} from './core.js';
import {$,ic,toast,initToast,initModal,modalOpen,closeModal} from './ui.js';
import {A,R,setRender,go,U,setU,rerender} from './nav.js';
import {viewJobs,viewJob,viewEmpresa,viewFinanceiro,changeActions} from './jobs.js';
import {viewCalendario,viewAbordagem,viewPlanner,changeActions2,ensureModelos} from './agenda.js';
import {viewCriacao,viewBriefing,viewRoteiro,binders,rotSave,rotDirty} from './criacao.js';
import {viewPerformance,viewPub} from './perf.js';
import {viewPauta,viewPost} from './central.js';
import {initSync,onSyncStatus,syncConfigured} from './sync.js';
import {viewVisao,viewPortfolio,viewConfig,bindConfig,buscar,abrirResultado,sinoCount,checarPush} from './geral.js';

const NAV=[['visao','Visão geral','home'],['pauta','Pauta de hoje','spark'],['post','Novo post','img'],['jobs','Jobs e entregas','jobs'],['calendario','Calendário','cal'],['abordagem','Abordagem','crm'],['planner','Planner de conteúdo','plan'],['criacao','Criação e roteiros','pen'],['performance','Suas redes','chart'],['financeiro','Financeiro','money'],['portfolio','Portfólio e links','link']];
const PARENT={job:'jobs',empresa:'jobs',briefing:'criacao',roteiro:'criacao',pub:'performance'};
const ROUTES={visao:viewVisao,pauta:viewPauta,post:viewPost,jobs:viewJobs,job:viewJob,empresa:viewEmpresa,calendario:viewCalendario,abordagem:viewAbordagem,planner:viewPlanner,criacao:viewCriacao,briefing:viewBriefing,roteiro:viewRoteiro,performance:viewPerformance,pub:viewPub,financeiro:viewFinanceiro,portfolio:viewPortfolio,config:viewConfig};
const CHANGE={...changeActions,...changeActions2};

function parseHash(){const h=decodeURIComponent(location.hash.slice(1));const[r,...a]=h.split('/');R.route=ROUTES[r]?r:'visao';R.arg=a.join('/')}

let lastRoute='';
function render(){
  const v=$('view'),same=lastRoute===R.route+'/'+R.arg,y=window.scrollY;
  let html;
  try{html=ROUTES[R.route](R.arg)}
  catch(e){console.error(e);html=`<div class="vhead"><div><h1>Algo deu errado nesta tela</h1><p>Os seus dados continuam salvos. Tente voltar para a Visão geral.</p></div></div><div class="empty err"><p>${esc(e.message||String(e))}</p><button class="btn pri" data-a="go" data-r="visao">Ir para a Visão geral</button></div>`}
  v.innerHTML=html;
  binders[R.route]?.(R.arg);if(R.route==='config')bindConfig();
  const act=PARENT[R.route]||R.route;
  for(const a of document.querySelectorAll('[data-nav]'))a.setAttribute('aria-current',a.dataset.nav===act?'page':'false');
  document.title=`${(NAV.find(n=>n[0]===act)||['','Configurações'])[1]} · Bia Sobrinho | UGC Management`;
  if(same)window.scrollTo(0,y);else{window.scrollTo(0,0);v.focus({preventScroll:true})}
  lastRoute=R.route+'/'+R.arg;
  const n=sinoCount(),b=$('bellN');b.textContent=n>9?'9+':n;b.hidden=!n;$('bell').setAttribute('aria-label',n?`Lembretes: ${n}`:'Lembretes');
  restoreFocus();
}
setRender(render);

/* mantém o foco no filtro de texto depois de re-renderizar */
let focusKey=null,focusPos=null;
function restoreFocus(){if(!focusKey)return;const el=document.querySelector(`[data-f="${focusKey}"]`);if(el){el.focus({preventScroll:true});try{el.setSelectionRange(focusPos,focusPos)}catch(e){}}focusKey=null}

function setFilter(el){
  const k=el.dataset.f,v=el.type==='checkbox'?el.checked:el.value;
  if(k.includes('.')){const[a,b]=k.split('.');setU(a,{...U(a,{}),[b]:v},false)}else setU(k,v,false);
  if(el.matches('input[type=search],input[type=text]')){focusKey=k;focusPos=el.selectionStart}
  rerender();
}

/* ---------- eventos delegados ---------- */
function runAction(el,e){
  const a=el.dataset.a;
  if(a==='go'){go(el.dataset.r,el.dataset.arg||'');return}
  if(a==='setU'){setU(el.dataset.k,el.dataset.v);return}
  const f=A[a];if(!f){console.warn('ação sem handler',a);return}
  try{const r=f(el,e);if(r&&r.catch)r.catch(err=>{console.error(err);toast('Não foi possível concluir a operação.')})}
  catch(err){console.error(err);toast('Não foi possível concluir a operação.')}
}
document.addEventListener('click',e=>{
  if(e.target.closest('a[href]')&&!e.target.closest('a[href]').dataset.a)return;
  const el=e.target.closest('[data-a]');if(!el)return;
  if(el.matches('select,input,textarea'))return;
  if(el.disabled)return;
  e.preventDefault();runAction(el,e);
});
document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-a][tabindex]:not(button):not(select):not(input)')){e.preventDefault();runAction(e.target,e)}
  if(e.key==='/'&&!e.target.matches('input,textarea,select')&&!modalOpen()){e.preventDefault();$('gq').focus()}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.f){setFilter(el);return}
  if(el.dataset.a&&el.matches('select,input')){if(CHANGE[el.dataset.a])CHANGE[el.dataset.a](el);else runAction(el,e)}
});
let fT=null;
document.addEventListener('input',e=>{const el=e.target;if(el.dataset.f&&el.matches('input[type=search],input[type=text]')){clearTimeout(fT);fT=setTimeout(()=>setFilter(el),250)}});
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('details.mgroup')){setU('vmOpen',{...U('vmOpen',{}),[d.dataset.k]:d.open},false)}},true);

/* ---------- busca global ---------- */
function bindSearch(){
  const q=$('gq'),box=$('gres');let t=null;
  const show=()=>{const rs=buscar(q.value);if(q.value.trim().length<2){box.hidden=true;return}
    box.innerHTML=rs.length?rs.map(([tipo,tit,sub,dest])=>`<button type="button" class="gr" data-dest="${esc(dest)}"><span class="selo soft">${esc(tipo)}</span><b>${esc(tit)}</b><small>${esc(sub)}</small></button>`).join(''):`<p class="small muted gr0">Nada encontrado para “${esc(q.value)}”.</p>`;box.hidden=false};
  q.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(show,150)});
  q.addEventListener('focus',show);
  q.addEventListener('keydown',e=>{if(e.key==='Escape'){q.value='';box.hidden=true;q.blur()}if(e.key==='Enter'){const f=box.querySelector('.gr');if(f)f.click()}});
  box.addEventListener('click',e=>{const b=e.target.closest('.gr');if(!b)return;box.hidden=true;q.value='';q.blur();closeDrawer();abrirResultado(b.dataset.dest)});
  document.addEventListener('click',e=>{if(!e.target.closest('.gsearch'))box.hidden=true});
}

/* ---------- menu lateral / gaveta no celular ---------- */
function closeDrawer(){document.body.classList.remove('drawer')}
function shell(){
  $('nav').innerHTML=NAV.map(([r,l,i])=>`<a href="#${r}" data-nav="${r}">${ic(i,19)}<span>${l}</span></a>`).join('')+`<a href="#config" data-nav="config" class="navcfg">${ic('cog',19)}<span>Configurações</span></a>`;
  $('bnav').innerHTML=[['visao','Início','home'],['pauta','Pauta','spark'],['post','Post','img'],['jobs','Jobs','jobs']].map(([r,l,i])=>`<a href="#${r}" data-nav="${r}">${ic(i,22)}<span>${l}</span></a>`).join('')+`<button type="button" id="moreBtn" aria-label="Abrir menu completo">${ic('menu',22)}<span>Mais</span></button>`;
  $('menuBtn').innerHTML=ic('menu',22);$('bell').innerHTML=ic('bell',20)+'<span id="bellN" class="badge" hidden></span>';$('sIc').innerHTML=ic('search',18);
  $('menuBtn').onclick=$('moreBtn').onclick=()=>document.body.classList.toggle('drawer');
  $('scrim').onclick=closeDrawer;
  $('nav').addEventListener('click',e=>{if(e.target.closest('a'))closeDrawer()});
  $('bell').onclick=()=>A.sino();
}

/* ---------- início ---------- */
window.addEventListener('hashchange',()=>{
  if(R.route==='roteiro'&&rotDirty()){try{rotSave(R.arg,true);toast('Alterações do roteiro salvas.')}catch(e){}}
  if(modalOpen())closeModal();
  parseHash();render();
});
window.addEventListener('beforeunload',e=>{if(R.route==='roteiro'&&rotDirty()){try{rotSave(R.arg,true)}catch(err){}}});

(async function init(){
  shell();initToast();initModal();bindSearch();
  setSaveErr(m=>{toast(m);$('saveSt').textContent=m;$('saveSt').classList.add('bad')});
  $('view').innerHTML='<div class="loading" role="status"><div class="spinner"></div><p>Carregando seus dados…</p></div>';
  let st;
  try{st=await boot()}catch(e){console.error(e);st='Erro ao carregar dados'}
  if(!D.cfg.modelosInit){ensureModelos();persist()}
  $('saveSt').textContent=st;
  if(syncConfigured()){onSyncStatus(x=>{if(!x.msg)return;const el=$('saveSt');el.textContent=x.msg;el.classList.toggle('bad',!!x.bad)});initSync()}
  parseHash();render();
  onChange(()=>{if(R.route==='roteiro'&&rotDirty())return;render()});
  checarPush();setInterval(()=>{checarPush();if(!modalOpen()&&!document.activeElement?.matches('input,textarea,select'))render()},60000);
  if('serviceWorker' in navigator&&location.protocol!=='file:'){
    const had=!!navigator.serviceWorker.controller;let recarregou=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!recarregou&&!rotDirty()){recarregou=true;location.reload()}});
    navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{reg.update();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update()})}).catch(()=>{});
  }
})();
