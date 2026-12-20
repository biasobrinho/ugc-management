/* perf.js — Performance: publicações, métricas, cálculos, análises e relatórios */
import {D,list,get,save,remove,restore,setCfg,uid,esc,br,brShort,today,isKey,addDays,daysBetween,monthKey,monthLabel,norm,num,pct,OBJETIVOS,POST_F,POST_P,ABORD,GANCHO_CAT,MOMENTOS,kFrom,pl} from './core.js';
import {openForm,openModal,closeModal,confirmBox,toast,tag,ex,empty,linkOut,stat,bars,ic,$} from './ui.js';
import {A,go,U,setU} from './nav.js';
import {head} from './jobs.js';
import {engRate,lastMed} from './agenda.js';
import {ai,aiOn,aiNote} from './ai.js';

const pilares=()=>D.cfg.pilares;
export const METRICS=[
 ['Distribuição',[['views','Visualizações'],['alcance','Alcance'],['impressoes','Impressões']]],
 ['Retenção',[['tempoMedio','Tempo médio de visualização (s)'],['pctAssistido','Percentual médio assistido (%)'],['conclusao','Taxa de conclusão (%)'],['completas','Visualizações completas'],['elegiveis','Visualizações elegíveis']]],
 ['Engajamento',[['curtidas','Curtidas'],['comentarios','Comentários'],['compart','Compartilhamentos'],['salvos','Salvamentos']]],
 ['Conversão',[['visitas','Visitas ao perfil'],['seguidores','Novos seguidores atribuídos'],['cliques','Cliques'],['conversoes','Conversões']]]];
const MK=METRICS.flatMap(g=>g[1]);
export const pubFields=()=>[{k:'nome',l:'Nome',req:true},{k:'link',l:'Link da publicação',t:'url',ph:'https://'},{k:'arquivo',l:'Vídeo ou arquivo (link)',t:'url',ph:'https://'},{k:'plataforma',l:'Plataforma',t:'select',opts:POST_P,blank:false},{k:'date',l:'Data',t:'date',req:true},{k:'hora',l:'Horário',t:'time'},{k:'formato',l:'Formato',t:'select',opts:POST_F,blank:false},{k:'pilar',l:'Pilar',t:'select',opts:pilares},{k:'objetivo',l:'Objetivo estratégico',t:'select',opts:OBJETIVOS},{k:'gancho',l:'Gancho utilizado',t:'textarea',rows:2},{k:'ganchoCat',l:'Tipo de gancho',t:'select',opts:GANCHO_CAT},{k:'abordagem',l:'Abordagem criativa',t:'select',opts:ABORD},{k:'roteiroId',l:'Roteiro utilizado',t:'select',opts:()=>list('roteiros').map(r=>[r.id,r.titulo]),blank:'Nenhum'},{k:'postId',l:'Postagem do planner',t:'select',opts:()=>list('posts').map(p=>[p.id,`${br(p.date)} · ${p.titulo}`]),blank:'Nenhuma'},{k:'cta',l:'CTA'},{k:'duracao',l:'Duração (segundos)',t:'number',min:0,step:1},{k:'obs',l:'Observações',t:'textarea'}];
export function editPub(id,pre={}){
  const p=id?get('publicacoes',id):{plataforma:'Instagram',formato:'Reels',date:today(),medicoes:[],...pre};
  openForm({title:id?'Editar publicação':'Nova publicação',fields:pubFields(),data:p,wide:true,onSave:o=>{
    if(o.roteiroId&&!o.gancho){const r=get('roteiros',o.roteiroId);if(r?.estrutura?.gancho)o.gancho=r.estrutura.gancho}
    const rec=save('publicacoes',{...p,...o,id:id||uid()},id?'Publicação editada':'Publicação cadastrada');
    if(o.postId){const ps=get('posts',o.postId);if(ps&&ps.status!=='Publicado')save('posts',{...ps,status:'Publicado',link:ps.link||o.link},'Marcada como publicada (Performance)')}
    toast('Publicação salva.');if(!id)go('pub',rec.id)},
    onDelete:id?()=>confirmBox('Excluir publicação?','As medições dela também serão excluídas.','Excluir',()=>{const r=remove('publicacoes',id);toast('Publicação excluída.',()=>restore('publicacoes',r));go('performance')}):null});
}
function pubFromPost(postId){const ps=get('posts',postId),r=get('roteiros',ps.roteiroId);editPub(null,{nome:ps.titulo,link:ps.link,plataforma:ps.plataforma,date:ps.date||today(),hora:ps.hora,formato:ps.formato,pilar:ps.pilar,objetivo:ps.objetivo,cta:ps.cta,roteiroId:ps.roteiroId||'',postId,gancho:r?.estrutura?.gancho||''})}
function editMed(pid,mid){
  const p=get('publicacoes',pid),m=(p.medicoes||[]).find(x=>x.id===mid)||{momento:proxMomento(p),data:today()};
  const fields=[{k:'momento',l:'Momento',t:'select',opts:MOMENTOS,blank:false},{k:'rotulo',l:'Nome (se personalizado)'},{k:'data',l:'Data da coleta',t:'date',req:true},...METRICS.flatMap(([g,ms])=>[{t:'section',l:g},...ms.map(([k,l])=>({k,l,t:'number',min:0}))]),{t:'section',l:'Observações'},{k:'trechos',l:'Retenção por trecho (se disponível)',t:'textarea',rows:2,ph:'Ex.: queda forte aos 3s, pico aos 12s'}];
  openForm({title:mid?'Editar medição':'Registrar métricas',fields,data:m,wide:true,note:'Deixe em branco o que a plataforma não mostrou: campo vazio é “sem dado”, não zero.',onSave:o=>{
    for(const[k]of MK)if(o[k]!=null&&o[k]<0)return'Métricas não podem ser negativas.';
    if(o.pctAssistido!=null&&o.pctAssistido>100)return'Percentual assistido acima de 100%.';
    if(o.completas!=null&&o.elegiveis!=null&&o.completas>o.elegiveis)return'Visualizações completas não podem passar das elegíveis.';
    const dup=(p.medicoes||[]).find(x=>x.id!==mid&&x.momento===o.momento&&o.momento!=='Personalizado');
    if(dup)return`Já existe uma medição de ${o.momento}. Edite a existente ou use “Personalizado”.`;
    const rec={...m,...o,id:mid||uid(),registrado:m.registrado||Date.now()};
    const meds=mid?p.medicoes.map(x=>x.id===mid?rec:x):[...(p.medicoes||[]),rec];
    save('publicacoes',{...p,medicoes:meds},mid?`Medição ${o.momento} editada`:`Medição ${o.momento} registrada`);toast('Métricas salvas.')},
    onDelete:mid?()=>{save('publicacoes',{...p,medicoes:p.medicoes.filter(x=>x.id!==mid)},'Medição excluída');toast('Medição excluída.')}:null});
}
function proxMomento(p){const has=new Set((p.medicoes||[]).map(m=>m.momento));const d=isKey(p.date)?daysBetween(p.date,today()):0;const order=[['24 horas',1],['48 horas',2],['7 dias',7],['30 dias',30]];for(const[m,dd]of order.slice().reverse())if(d>=dd&&!has.has(m))return m;return order.find(([m])=>!has.has(m))?.[0]||'Personalizado'}

/* ---------- cálculos (documentados) ---------- */
export const FORMULAS=[
 ['eng','Taxa de engajamento por alcance','(curtidas + comentários + compartilhamentos + salvamentos) ÷ alcance × 100','Só calcula com as quatro interações e o alcance informados.'],
 ['conv','Conversão em seguidores','novos seguidores atribuídos ÷ alcance × 100',''],
 ['visit','Taxa de visita ao perfil','visitas ao perfil ÷ alcance × 100',''],
 ['pctA','Percentual médio assistido','tempo médio assistido ÷ duração do vídeo × 100','Usa o percentual informado pela plataforma, quando houver.'],
 ['concl','Taxa de conclusão','visualizações completas ÷ visualizações elegíveis × 100','Usa a taxa informada pela plataforma, quando houver.']];
export function calc(p,m){
  if(!m)return{};const o={};const a=m.alcance;
  o.eng=engRate(m);
  o.conv=a>0&&m.seguidores!=null?m.seguidores/a*100:null;
  o.visit=a>0&&m.visitas!=null?m.visitas/a*100:null;
  if(m.pctAssistido!=null){o.pctA=m.pctAssistido;o.pctASrc='informado'}else if(m.tempoMedio!=null&&p.duracao>0){o.pctA=Math.min(100,m.tempoMedio/p.duracao*100);o.pctASrc='calculado'}else o.pctA=null;
  if(m.conclusao!=null){o.concl=m.conclusao;o.conclSrc='informado'}else if(m.completas!=null&&m.elegiveis>0){o.concl=m.completas/m.elegiveis*100;o.conclSrc='calculado'}else o.concl=null;
  o.alcance=a??null;o.views=m.views??null;return o;
}
const median=a=>{const s=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);if(!s.length)return null;const h=Math.floor(s.length/2);return s.length%2?s[h]:(s[h-1]+s[h])/2};
const latest=p=>{const ms=(p.medicoes||[]).slice().sort((a,b)=>(a.data||'').localeCompare(b.data||''));return ms[ms.length-1]||null};
const pubsWithData=()=>list('publicacoes').filter(p=>(p.medicoes||[]).length);
function baseline(excl,key){return median(pubsWithData().filter(p=>p.id!==excl).map(p=>calc(p,latest(p))[key]))}
function nBase(excl,key){return pubsWithData().filter(p=>p.id!==excl&&calc(p,latest(p))[key]!=null).length}

/* ---------- relatório individual ---------- */
function relatorio(p){
  const m=latest(p);if(!m)return'<p class="small muted">Registre pelo menos uma medição para gerar o relatório.</p>';
  const c=calc(p,m),items=[['eng','Engajamento por alcance'],['pctA','Percentual assistido'],['concl','Conclusão'],['visit','Visita ao perfil'],['conv','Conversão em seguidores'],['alcance','Alcance']];
  const cmp=items.map(([k,l])=>{const v=c[k],b=baseline(p.id,k),n=nBase(p.id,k);let s='sem dado',cls='';if(v!=null&&b!=null&&n>=3){const r=b?v/b:1;s=r>1.15?'acima da sua mediana':r<.85?'abaixo da sua mediana':'na média';cls=r>1.15?'ok':r<.85?'late':''}else if(v!=null)s=`sem base de comparação (${n} publicações com esse dado)`;return{k,l,v,b,n,s,cls}});
  const fmt=(k,v)=>k==='alcance'?num(v):pct(v);
  const pos=cmp.filter(x=>x.cls==='ok').map(x=>x.l),neg=cmp.filter(x=>x.cls==='late').map(x=>x.l);
  const objMap={'Alcance':['alcance','views'],'Conexão':['eng'],'Autoridade':['eng','visit'],'Educação':['eng'],'Conversão':['visit','conv'],'Posicionamento':['visit','conv'],'Portfólio':['pctA','concl'],'Relacionamento com marcas':['eng']};
  const keyM=objMap[p.objetivo]||['eng'];const res=cmp.filter(x=>keyM.includes(x.k));
  const hook=c.pctA==null?'Sem dado de retenção (percentual assistido ou tempo médio + duração). Não dá para avaliar o gancho com segurança.':cmp.find(x=>x.k==='pctA').cls==='late'?`O percentual assistido (${pct(c.pctA)}) está abaixo da sua mediana: hipótese de que a abertura não segurou. Teste outro tipo de gancho${p.ganchoCat?` (este foi “${p.ganchoCat}”)`:''}.`:`O percentual assistido foi ${pct(c.pctA)}${c.pctASrc==='calculado'?' (calculado pelo tempo médio)':''}. ${cmp.find(x=>x.k==='pctA').cls==='ok'?'O gancho parece ter funcionado para segurar a audiência.':'Sem sinal claro de problema na abertura.'}`;
  const narr=c.concl==null?'Sem dado de conclusão. A narrativa só pode ser avaliada pelo percentual assistido.':`Taxa de conclusão de ${pct(c.concl)}. ${cmp.find(x=>x.k==='concl').cls==='late'?'Muita gente saiu antes do fim: revise o ritmo do desenvolvimento e a duração.':'A narrativa sustentou a atenção até o final em nível compatível com seus outros conteúdos.'}`;
  const ctaTxt=!p.cta?'CTA não registrado.':/coment/i.test(p.cta)?`CTA pedia comentários: ${m.comentarios!=null?`${num(m.comentarios)} comentários`:'comentários não informados'}.`:/salv/i.test(p.cta)?`CTA pedia salvamento: ${m.salvos!=null?`${num(m.salvos)} salvamentos`:'salvamentos não informados'}.`:/segu|perfil/i.test(p.cta)?`CTA pedia visita/seguir: ${c.visit!=null?`${pct(c.visit)} de visita ao perfil`:'visitas não informadas'}.`:`CTA: “${p.cta}”. Compare com a métrica que ele pretendia mover.`;
  const recs=[];
  if(c.alcance!=null&&c.visit!=null&&cmp.find(x=>x.k==='alcance').cls==='ok'&&cmp.find(x=>x.k==='visit').cls==='late')recs.push('Alcance alto com pouca visita ao perfil: o tema pode ter atraído quem não é seu público, ou o CTA não deu motivo para conhecer o perfil. Teste um CTA que conecte o tema ao seu posicionamento.');
  if(neg.includes('Percentual assistido'))recs.push('Teste duas versões de abertura para um mesmo tema e compare o percentual assistido.');
  if(pos.length)recs.push(`Repita os elementos deste conteúdo (pilar “${p.pilar||'—'}”, formato ${p.formato}${p.abordagem?`, abordagem ${p.abordagem}`:''}) em outro tema para ver se o resultado se mantém.`);
  if(!recs.length)recs.push('Ainda sem padrão claro. Continue registrando métricas em 24h, 7 dias e 30 dias para comparar.');
  const sec=(n,t,b)=>`<div class="rep"><h3>${n}. ${t}</h3>${b}</div>`;
  return`<p class="small muted">Base: medição “${esc(m.momento)}” de ${br(m.data)}, comparada com a mediana das suas outras publicações (mínimo de 3 com o mesmo dado). Nenhuma métrica sozinha define se o conteúdo foi bom ou ruim.</p>`+
  sec(1,'Objetivo original',esc(p.objetivo||'Não definido'))+
  sec(2,'Resultado alcançado',res.map(x=>`<p>${x.l}: <b>${fmt(x.k,x.v)}</b> · ${tag(x.s,x.cls)}</p>`).join('')||'—')+
  sec(3,'Desempenho das métricas',`<div class="scroll"><table class="tbl"><thead><tr><th>Indicador</th><th>Este conteúdo</th><th>Sua mediana</th><th>Leitura</th></tr></thead><tbody>${cmp.map(x=>`<tr><td>${x.l}</td><td>${fmt(x.k,x.v)}</td><td>${x.n>=3?fmt(x.k,x.b):'—'}</td><td>${tag(x.s,x.cls)}</td></tr>`).join('')}</tbody></table></div>`)+
  sec(4,'Análise do gancho',`<p>${p.gancho?`“${esc(p.gancho)}”<br>`:''}${esc(hook)}</p>`)+sec(5,'Análise da narrativa',`<p>${esc(narr)}</p>`)+
  sec(6,'Análise da retenção',`<p>${c.pctA!=null?`Percentual assistido ${pct(c.pctA)} (${c.pctASrc}).`:'Sem dado.'} ${m.trechos?`Trechos: ${esc(m.trechos)}`:''}</p>`)+
  sec(7,'Análise do CTA',`<p>${esc(ctaTxt)}</p>`)+sec(8,'Pontos positivos',pos.length?`<p>${esc(pos.join(', '))}</p>`:'<p class="muted">Nenhum indicador claramente acima da sua mediana.</p>')+
  sec(9,'Pontos de melhoria',neg.length?`<p>${esc(neg.join(', '))}</p>`:'<p class="muted">Nenhum indicador claramente abaixo da sua mediana.</p>')+
  sec(10,'Recomendações para próximos conteúdos',`<ul class="recs">${recs.map(r=>`<li>${esc(r)}</li>`).join('')}</ul><p class="small muted">Leituras automáticas por regras, feitas como hipóteses. Correlação não é causa.</p>`);
}
export function viewPub(id){
  const p=get('publicacoes',id);if(!p)return head('Publicação não encontrada','')+empty('Essa publicação foi excluída.');
  const ms=(p.medicoes||[]).slice().sort((a,b)=>(a.data||'').localeCompare(b.data||''));
  const cell=v=>v==null?'<span class="absent" title="Sem dado">—</span>':num(v);
  return`<p class="crumb"><a href="#performance">Performance</a> › Publicação</p>`+head(p.nome,`${br(p.date)}${p.hora?' '+p.hora:''} · ${p.plataforma} · ${p.formato} · ${p.pilar||'sem pilar'}`,`<button class="btn" data-a="editPub" data-id="${id}">Editar</button>${aiOn()?`<button class="btn" data-a="aiPub" data-id="${id}">Analisar com IA</button>`:''}<button class="btn pri" data-a="newMed" data-id="${id}">${ic('plus',18)} Métricas</button>`)+
  `<div class="cols2"><section class="panel"><h2>Contexto</h2><dl class="kv"><dt>Objetivo</dt><dd>${esc(p.objetivo||'—')}</dd><dt>Gancho</dt><dd>${esc(p.gancho||'—')}${p.ganchoCat?' '+tag(p.ganchoCat):''}</dd><dt>Abordagem</dt><dd>${esc(p.abordagem||'—')}</dd><dt>Roteiro</dt><dd>${p.roteiroId&&get('roteiros',p.roteiroId)?`<a href="#roteiro/${p.roteiroId}">${esc(get('roteiros',p.roteiroId).titulo)}</a>`:'—'}</dd><dt>CTA</dt><dd>${esc(p.cta||'—')}</dd><dt>Duração</dt><dd>${p.duracao?p.duracao+'s':'—'}</dd><dt>Links</dt><dd>${linkOut(p.link,'Publicação')} ${linkOut(p.arquivo,'Arquivo')}</dd></dl>${p.obs?`<p class="obs">${esc(p.obs)}</p>`:''}</section>
  <section class="panel"><h2>Indicadores calculados</h2>${ms.length?`<div class="scroll"><table class="tbl"><thead><tr><th>Indicador</th>${ms.map(m=>`<th>${esc(m.momento==='Personalizado'?m.rotulo||'Personalizado':m.momento)}</th>`).join('')}</tr></thead><tbody>${FORMULAS.map(([k,l])=>`<tr><td>${l}</td>${ms.map(m=>{const c=calc(p,m);return`<td>${pct(c[k])}${c[k+'Src']==='calculado'?'<sup title="calculado">c</sup>':''}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Sem medições.</p>'}
  <details class="crit"><summary>Fórmulas e origem dos dados</summary><ul>${FORMULAS.map(([,l,f,n])=>`<li><b>${l}</b> = ${f}. ${n}</li>`).join('')}<li>Todos os dados vêm das medições registradas manualmente nesta publicação. “—” significa que o dado não foi informado: não é tratado como zero.</li></ul></details></section></div>
  <section class="panel"><div class="ph"><h2>Histórico de métricas</h2><p>Cada medição é guardada separadamente. Nada é sobrescrito.</p></div>
  ${ms.length?`<div class="scroll"><table class="tbl"><thead><tr><th>Métrica</th>${ms.map(m=>`<th><button class="linkb" data-a="editMed" data-id="${id}" data-m="${m.id}">${esc(m.momento==='Personalizado'?m.rotulo||'Personalizado':m.momento)}</button><br><span class="small muted">${br(m.data)}</span></th>`).join('')}</tr></thead><tbody>${MK.map(([k,l])=>`<tr><td>${l}</td>${ms.map(m=>`<td>${cell(m[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('Nenhuma medição ainda. Registre em 24 horas, 48 horas, 7 dias e 30 dias para acompanhar a evolução.')}</section>
  <section class="panel"><h2>Relatório do conteúdo</h2>${relatorio(p)}</section>
  ${(p.analisesIA||[]).length?`<section class="panel"><h2>Análises por IA</h2>${p.analisesIA.slice().reverse().map(a=>`<details class="crit"><summary>${br(a.data)}</summary><div class="obs">${esc(a.texto)}</div></details>`).join('')}</section>`:''}`;
}

/* ---------- comparativo ---------- */
const DIMS=[['pilar','Pilar'],['formato','Formato'],['plataforma','Plataforma'],['objetivo','Objetivo estratégico'],['abordagem','Abordagem'],['ganchoCat','Tipo de gancho'],['dur','Duração']];
const durB=s=>!s?'Sem duração':s<15?'até 15s':s<=30?'15 a 30s':s<=60?'31 a 60s':'mais de 60s';
function comparar(){
  const dim=U('pfDim','pilar'),ps=pubsWithData();
  if(!ps.length)return empty('Registre métricas em algumas publicações para comparar.');
  const g={};for(const p of ps){const key=dim==='dur'?durB(p.duracao):p[dim]||'Não informado';(g[key]=g[key]||[]).push(calc(p,latest(p)))}
  const rows=Object.entries(g).map(([k,cs])=>({k,n:cs.length,eng:median(cs.map(c=>c.eng)),nE:cs.filter(c=>c.eng!=null).length,pctA:median(cs.map(c=>c.pctA)),conv:median(cs.map(c=>c.conv)),alc:median(cs.map(c=>c.alcance))})).sort((a,b)=>(b.eng??-1)-(a.eng??-1));
  const indiv=ps.map(p=>({p,c:calc(p,latest(p))})).filter(x=>x.c.eng!=null).sort((a,b)=>b.c.eng-a.c.eng);
  return`<div class="toolbar"><label class="inl">Comparar por <select data-f="pfDim">${DIMS.map(([v,l])=>`<option value="${v}"${v===dim?' selected':''}>${l}</option>`).join('')}</select></label></div>
  <div class="scroll"><table class="tbl stack"><thead><tr><th>Grupo</th><th>Publicações</th><th>Engajamento (mediana)</th><th>% assistido (mediana)</th><th>Conversão em seguidores</th><th>Alcance (mediana)</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.k)}</b>${r.n<3?' '+tag('amostra pequena','soon'):''}</td><td>${r.n}</td><td>${pct(r.eng)}</td><td>${pct(r.pctA)}</td><td>${pct(r.conv)}</td><td>${num(r.alc)}</td></tr>`).join('')}</tbody></table></div>
  <p class="small muted">Usa a medição mais recente de cada publicação. Grupos com menos de 3 publicações não sustentam conclusão. Medianas evitam que um único viral distorça o grupo.</p>
  <h3>Publicações por engajamento</h3>${indiv.length?bars(indiv.slice(0,10).map(x=>({l:x.p.nome,v:x.c.eng})),v=>pct(v)):'<p class="small muted">Nenhuma publicação com dados completos de engajamento.</p>'}`;
}

/* ---------- relatórios ---------- */
function relatorios(){
  const tipo=U('pfRel','mensal'),t=today();const tabs=`<div class="seg">${[['diario','Diário'],['semanal','Semanal'],['mensal','Mensal']].map(([v,l])=>`<button data-a="setU" data-k="pfRel" data-v="${v}" aria-pressed="${tipo===v}">${l}</button>`).join('')}</div>`;
  const pubs=list('publicacoes');
  if(tipo==='diario'){
    const hoje=pubs.flatMap(p=>(p.medicoes||[]).filter(m=>m.data===t).map(m=>({p,m})));
    const pend=[];for(const p of pubs){if(!isKey(p.date))continue;const d=daysBetween(p.date,t),has=new Set((p.medicoes||[]).map(m=>m.momento));for(const[m,dd]of[['24 horas',1],['48 horas',2],['7 dias',7],['30 dias',30]])if(d>=dd&&d<=dd+3&&!has.has(m))pend.push({p,m})}
    return tabs+`<section class="panel"><h2>Medições registradas hoje</h2>${hoje.length?hoje.map(({p,m})=>{const c=calc(p,m);return`<p><a href="#pub/${p.id}">${esc(p.nome)}</a> · ${esc(m.momento)} · alcance ${num(m.alcance)} · engajamento ${pct(c.eng)}</p>`}).join(''):'<p class="small muted">Nenhuma medição registrada hoje.</p>'}</section><section class="panel"><h2>Alertas de coleta</h2>${pend.length?pend.map(x=>`<p>${tag('pendente','soon')} <a href="#pub/${x.p.id}">${esc(x.p.nome)}</a>: registrar métricas de ${x.m}</p>`).join(''):'<p class="small muted">Nenhuma coleta atrasada.</p>'}</section>`;
  }
  if(tipo==='semanal'){
    const ps=pubs.filter(p=>isKey(p.date)&&p.date>=addDays(t,-7)&&p.date<=t),ws=ps.map(p=>({p,c:calc(p,latest(p))}));const comE=ws.filter(x=>x.c.eng!=null).sort((a,b)=>b.c.eng-a.c.eng);
    return tabs+`<section class="panel"><h2>Últimos 7 dias</h2>${ps.length?`<p>${ps.length} publicação(ões), ${comE.length} com dados de engajamento.</p>${comE.length?`<h3>Melhores conteúdos</h3>${bars(comE.slice(0,5).map(x=>({l:x.p.nome,v:x.c.eng})),v=>pct(v))}`:''}<h3>Pontos de atenção</h3><ul class="recs">${ws.filter(x=>!(x.p.medicoes||[]).length).map(x=>`<li>${esc(x.p.nome)}: sem métricas registradas.</li>`).join('')||'<li>Nenhum.</li>'}</ul>${comE.length<3?'<p class="small muted">Menos de 3 publicações com dados: padrões semanais ainda não são confiáveis.</p>':''}`:'<p class="small muted">Nenhuma publicação nos últimos 7 dias.</p>'}</section>`;
  }
  const mk=U('pfMes',monthKey(t)),[y,m]=mk.split('-').map(Number),prev=`${m===1?y-1:y}-${String(m===1?12:m-1).padStart(2,'0')}`,next=`${m===12?y+1:y}-${String(m===12?1:m+1).padStart(2,'0')}`;
  const ps=pubs.filter(p=>monthKey(p.date)===mk),ws=ps.map(p=>({p,c:calc(p,latest(p))})).filter(x=>(x.p.medicoes||[]).length);
  const seg=list('seguidores').filter(s=>monthKey(s.data)===mk).sort((a,b)=>a.data.localeCompare(b.data));
  const prevSeg=list('seguidores').filter(s=>s.data<`${mk}-01`).sort((a,b)=>a.data.localeCompare(b.data)).pop();
  const ini=prevSeg||seg[0],fim=seg[seg.length-1];const cresc=ini&&fim&&ini!==fim?fim.total-ini.total:null;
  const byP={};for(const x of ws){(byP[x.p.pilar||'Sem pilar']=byP[x.p.pilar||'Sem pilar']||[]).push(x.c.eng)}
  const comE=ws.filter(x=>x.c.eng!=null).sort((a,b)=>b.c.eng-a.c.eng);
  const sumA=ws.reduce((s,x)=>s+(x.c.alcance||0),0),nA=ws.filter(x=>x.c.alcance!=null).length;
  const learn=[];if(comE.length>=4){const top=comE.slice(0,Math.ceil(comE.length/3)),fmts={};for(const x of top)fmts[x.p.formato]=(fmts[x.p.formato]||0)+1;const f=Object.entries(fmts).sort((a,b)=>b[1]-a[1])[0];if(f&&f[1]>=2)learn.push(`O formato ${f[0]} aparece em ${f[1]} dos ${top.length} conteúdos de maior engajamento do mês. Hipótese a testar, não regra.`)}
  return tabs+`<div class="monthnav"><button class="btn sm" data-a="setU" data-k="pfMes" data-v="${prev}">‹</button><b style="text-transform:capitalize">${monthLabel(mk)}</b><button class="btn sm" data-a="setU" data-k="pfMes" data-v="${next}">›</button></div>`+
  (ws.length<1?empty('Sem publicações com métricas neste mês. O relatório mensal só é gerado com dados.'):
  `<div class="stats">${stat(cresc==null?'—':(cresc>=0?'+':'')+num(cresc),'crescimento da audiência','',cresc==null?'Registre o total de seguidores no início e no fim do mês em Estratégia':'')}${stat(nA?num(sumA):'—','alcance somado',`${nA} publicações com alcance`)}${stat(pct(median(ws.map(x=>x.c.eng))),'engajamento (mediana)')}${stat(pct(median(ws.map(x=>x.c.pctA))),'retenção (mediana)')}${stat(pct(median(ws.map(x=>x.c.conv))),'conversão em seguidores')}</div>
  <div class="cols2"><section class="panel"><h2>Desempenho por pilar</h2>${bars(Object.entries(byP).map(([l,a])=>({l:`${l} (${a.length})`,v:median(a)||0})),v=>pct(v))}<p class="small muted">Mediana do engajamento por alcance; entre parênteses, quantas publicações.</p></section>
  <section class="panel"><h2>Melhores e abaixo do esperado</h2>${comE.length>=2?`<h3>Melhores</h3>${comE.slice(0,3).map(x=>`<p><a href="#pub/${x.p.id}">${esc(x.p.nome)}</a> · ${pct(x.c.eng)}</p>`).join('')}<h3>Abaixo do esperado</h3>${comE.slice(-2).reverse().map(x=>`<p><a href="#pub/${x.p.id}">${esc(x.p.nome)}</a> · ${pct(x.c.eng)}</p>`).join('')}`:'<p class="small muted">Precisa de pelo menos 2 publicações com engajamento.</p>'}</section></div>
  <section class="panel"><h2>Aprendizados e recomendações</h2><ul class="recs">${(learn.length?learn:['Ainda não há dados suficientes para apontar padrões neste mês (mínimo de 4 publicações com engajamento).']).map(l=>`<li>${esc(l)}</li>`).join('')}${comE.length>=4?'<li>Para o próximo mês: repita os elementos dos conteúdos do topo em temas novos e compare com o mesmo período de coleta (ex.: 7 dias).</li>':''}</ul>${aiOn()?'<button class="btn" data-a="go" data-r="performance" data-arg="ia">Gerar análise estratégica com IA</button>':''}</section>`);
}

/* ---------- estratégia ---------- */
function estrategia(){
  const meta=D.cfg.metaSeg||30000,ss=list('seguidores').sort((a,b)=>a.data.localeCompare(b.data)),atual=ss[ss.length-1];
  const t=today(),from=addDays(t,-30);
  const posts=list('posts').filter(p=>p.status==='Publicado'&&isKey(p.date)&&p.date>=from&&p.date<=t);
  const pc={},oc={};for(const p of posts){pc[p.pilar||'Sem pilar']=(pc[p.pilar||'Sem pilar']||0)+1;oc[p.objetivo||'Sem objetivo']=(oc[p.objetivo||'Sem objetivo']||0)+1}
  const weeks=[...Array(8)].map((_,i)=>{const end=addDays(t,-7*i),start=addDays(end,-6);return{l:`${brShort(start)}–${brShort(end)}`,v:list('posts').filter(p=>p.status==='Publicado'&&p.date>=start&&p.date<=end).length}}).reverse();
  const byO={};for(const p of pubsWithData()){const e=calc(p,latest(p)).eng;if(e!=null)(byO[p.objetivo||'Sem objetivo']=byO[p.objetivo||'Sem objetivo']||[]).push(e)}
  const pctMeta=atual?Math.min(100,atual.total/meta*100):0;
  let ritmo='';if(ss.length>=2){const a=ss[0],b=atual,d=daysBetween(a.data,b.data);if(d>=28&&b.total>a.total){const porDia=(b.total-a.total)/d;ritmo=`No ritmo médio observado entre ${br(a.data)} e ${br(b.data)} (${num(porDia*30)} por mês), faltariam cerca de ${num(Math.ceil((meta-b.total)/porDia/30))} meses. É só uma extrapolação do passado, não uma previsão.`}else ritmo='Ainda não há histórico suficiente (mínimo de 4 semanas com crescimento) para estimar ritmo.'}
  return`<div class="cols2"><section class="panel"><div class="ph"><h2>Meta de seguidores</h2><button class="btn sm" data-a="editMeta">Alterar meta</button></div>
  <p class="bignum">${atual?num(atual.total):'—'} <span class="muted">/ ${num(meta)}</span></p><div class="prog"><i style="width:${pctMeta.toFixed(1)}%"></i></div><p class="small">${atual?`${pct(pctMeta)} da meta · último registro em ${br(atual.data)}`:'Registre o número atual de seguidores para acompanhar.'}</p>${ritmo?`<p class="small muted">${esc(ritmo)}</p>`:''}
  <button class="btn sm pri" data-a="newSeg">${ic('plus',16)} Registrar seguidores</button>${ss.length?`<details class="crit"><summary>Histórico (${ss.length})</summary>${ss.slice().reverse().map(s=>`<p>${br(s.data)} · ${num(s.total)} ${s.plataforma?`· ${esc(s.plataforma)}`:''} <button class="linkb" data-a="delSeg" data-id="${s.id}">excluir</button></p>`).join('')}</details>`:''}</section>
  <section class="panel"><h2>Frequência de publicação</h2>${bars(weeks)}<p class="small muted">Postagens com status Publicado no planner, por semana.</p></section></div>
  <div class="cols2"><section class="panel"><h2>Pilares nos últimos 30 dias</h2>${posts.length?bars(pilares().map(l=>({l,v:pc[l]||0}))):'<p class="small muted">Nenhuma postagem publicada nos últimos 30 dias.</p>'}</section>
  <section class="panel"><h2>Objetivos: volume e resultado</h2>${posts.length||Object.keys(byO).length?`<div class="scroll"><table class="tbl"><thead><tr><th>Objetivo</th><th>Publicadas (30d)</th><th>Engajamento (mediana)</th></tr></thead><tbody>${OBJETIVOS.map(o=>`<tr><td>${o}</td><td>${oc[o]||0}</td><td>${byO[o]?`${pct(median(byO[o]))} <span class="small muted">(${byO[o].length})</span>`:'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Sem dados ainda.</p>'}<p class="small muted">Autoridade, conexão, portfólio e conversão comercial aparecem separados para mostrar se a estratégia está equilibrada.</p></section></div>`;
}

/* ---------- inteligência ---------- */
function inteligencia(){
  const last=D.cfg.ultimaAnalise;
  const n=pubsWithData().length;
  const intro=aiOn()?`<p>A análise usa todas as publicações com métricas (${n}), as postagens e os pilares. Cada recomendação traz evidência, interpretação, grau de confiança, ação e forma de testar.</p><label class="chk"><input type="checkbox" id="aiSrc"> <span>Buscar fontes científicas e documentação oficial (mais lento)</span></label><div class="acts"><button class="btn pri" data-a="aiStrat"${n<3?' disabled':''}>Gerar análise estratégica</button></div>${n<3?'<p class="small muted">Cadastre pelo menos 3 publicações com métricas para gerar a análise.</p>':''}`
   :`<p>Para gerar análises por IA, adicione sua chave da API da Anthropic em <a href="#config">Configurações</a>. A chave fica salva só neste aparelho.</p><p class="small muted">Sem a integração, a ferramenta não faz pesquisa de fontes nem apresenta conhecimento genérico como pesquisa atualizada. Os relatórios e comparativos por regras continuam funcionando.</p>`;
  const recs=last?.v?.recomendacoes||[];
  const fontes=(last?.v?.fontes||[]);
  return`<section class="panel"><h2>Inteligência estratégica</h2>${intro}</section>`+(last?`<section class="panel"><div class="ph"><h2>Última análise</h2><p>${br(last.data)} · ${last.n} publicações</p></div>${last.v.resumo?`<p class="obs">${esc(last.v.resumo)}</p>`:''}
  ${recs.map(r=>`<article class="card"><span class="selo soft">${esc(r.tipo||'hipótese')}</span> ${tag('confiança '+(r.confianca||'—'),r.confianca==='alta'?'ok':r.confianca==='baixa'?'soon':'')}<h3>${esc(r.pergunta||r.titulo||'')}</h3><dl class="kv"><dt>Evidência</dt><dd>${esc(r.evidencia||'—')}</dd><dt>Interpretação</dt><dd>${esc(r.interpretacao||'—')}</dd><dt>Ação</dt><dd>${esc(r.acao||'—')}</dd><dt>Como testar</dt><dd>${esc(r.teste||'—')}</dd></dl></article>`).join('')}
  ${fontes.length?`<h3>Fontes consultadas</h3><ul class="links">${fontes.map(f=>`<li><b>${esc(f.nome)}</b> · ${esc(f.autor||'')} ${f.ano?`(${esc(f.ano)})`:''} ${linkOut(f.link,'link')}<br><span class="small">${esc(f.conclusao||'')} · <i>${esc(f.relacao||'')}</i></span></li>`).join('')}</ul>`:last.buscou?'<p class="small muted">A busca não encontrou fontes verificáveis com link; nenhuma referência foi listada.</p>':'<p class="small muted">Análise feita sem pesquisa externa: baseada apenas nos seus dados.</p>'}<p class="small muted">${aiNote()}</p></section>`:'');
}
async function aiStrat(){
  const search=$('aiSrc')?.checked;
  const data=pubsWithData().map(p=>{const m=latest(p),c=calc(p,m);return{nome:p.nome,data:p.date,plataforma:p.plataforma,formato:p.formato,pilar:p.pilar,objetivo:p.objetivo,gancho:p.gancho,tipoGancho:p.ganchoCat,abordagem:p.abordagem,cta:p.cta,duracao:p.duracao,medicao:m.momento,alcance:m.alcance,views:m.views,engajamento:c.eng,pctAssistido:c.pctA,conclusao:c.concl,visitaPerfil:c.visit,convSeguidores:c.conv}});
  const prompt=`Dados das publicações da Bia (cada uma com a medição mais recente; null = dado ausente, não zero): ${JSON.stringify(data)}
Meta: ${D.cfg.metaSeg} seguidores. Pilares: ${pilares().join('; ')}.
Responda às perguntas: o que está funcionando; o que não está; elementos que se repetem nos melhores; ganchos com melhores resultados; temas que atraem audiência; conteúdos que geram interesse no perfil; conteúdos que contribuem para autoridade; formatos que merecem novos testes; o que mudar nos próximos roteiros.
Considere o tamanho da amostra (${data.length} publicações). Não conclua com base em uma única métrica. Classifique cada item como "correlação", "hipótese" ou "causalidade" (só use causalidade com teste controlado).
${search?'Use a busca na web para encontrar artigos científicos, estudos de comportamento do consumidor, atenção e narrativa, e documentação oficial do Instagram/TikTok que fundamentem as recomendações. Liste só fontes que você realmente encontrou na busca, com link.':'Não cite estudos ou fontes externas.'}
Responda só com JSON: {"resumo":"","recomendacoes":[{"pergunta":"","evidencia":"","interpretacao":"","confianca":"alta|média|baixa","tipo":"correlação|hipótese|causalidade","acao":"","teste":""}]${search?',"fontes":[{"nome":"","autor":"","ano":"","link":"","conclusao":"","relacao":""}]':''}}`;
  const v=await ai(prompt,{json:true,search,label:search?'Analisando e buscando fontes':'Analisando os dados'});if(!v)return;
  if(search){const ok=new Set(v.__urls||[]);v.fontes=(v.fontes||[]).filter(f=>f&&/^https?:\/\//.test(f.link||'')&&[...ok].some(u=>u.replace(/\/$/,'')===String(f.link).replace(/\/$/,'')))}else v.fontes=[];
  delete v.__urls;setCfg({ultimaAnalise:{data:today(),n:data.length,v,buscou:!!search}});toast('Análise gerada.');
}
async function aiPub(id){
  const p=get('publicacoes',id),r=get('roteiros',p.roteiroId);const ms=(p.medicoes||[]).map(m=>({...m,...calc(p,m)}));
  const prompt=`Analise esta publicação da Bia cruzando roteiro e resultados. Dados ausentes são null (não zero). Não conclua com base em uma métrica só e diferencie hipótese de causalidade.
Publicação: ${JSON.stringify({nome:p.nome,plataforma:p.plataforma,formato:p.formato,pilar:p.pilar,objetivo:p.objetivo,gancho:p.gancho,abordagem:p.abordagem,cta:p.cta,duracao:p.duracao})}
Roteiro: ${r?JSON.stringify({estrutura:r.estrutura,cenas:(r.cenas||[]).map(c=>({fala:c.fala,texto:c.texto,duracao:c.duracao}))}):'não vinculado'}
Medições: ${JSON.stringify(ms)}
Medianas das outras publicações: ${JSON.stringify({eng:baseline(id,'eng'),pctA:baseline(id,'pctA'),visit:baseline(id,'visit'),conv:baseline(id,'conv'),n:pubsWithData().length-1})}
Escreva em texto corrido, com as seções: Objetivo × resultado; Gancho; Narrativa e retenção; CTA; O que repetir; O que mudar no próximo roteiro.`;
  const t=await ai(prompt,{label:'Analisando a publicação'});if(!t)return;
  save('publicacoes',{...get('publicacoes',id),analisesIA:[...(p.analisesIA||[]),{data:today(),texto:t}]},'Análise de IA registrada');toast('Análise salva na publicação.');
}

/* ---------- tela ---------- */
export function viewPerformance(arg){
  const sub=arg==='ia'?'ia':U('pfSub','pubs');if(arg==='ia')setU('pfSub','ia',false);
  const tabs=[['pubs','Publicações'],['exp','Experimentos'],['comparar','Comparativo'],['relatorios','Relatórios'],['estrategia','Estratégia e meta'],['ia','Inteligência']];
  let body='';
  if(sub==='pubs'){
    const fp=U('pfP',''),q=norm(U('pfQ',''));const ps=list('publicacoes').filter(p=>(!fp||p.pilar===fp)&&(!q||norm(p.nome+' '+p.gancho).includes(q))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    const semPub=list('posts').filter(p=>p.status==='Publicado'&&!list('publicacoes').some(x=>x.postId===p.id));
    body=`${semPub.length?`<div class="nudge"><span>${semPub.length} postagem(ns) publicada(s) no planner ainda sem registro em Performance.</span><span class="acts">${semPub.slice(0,3).map(p=>`<button class="btn sm" data-a="pubFromPost" data-id="${p.id}">Registrar “${esc(p.titulo.slice(0,28))}”</button>`).join('')}</span></div>`:''}
    <div class="filters"><input type="search" placeholder="Buscar publicação ou gancho" value="${esc(U('pfQ',''))}" data-f="pfQ" aria-label="Buscar publicações"><select data-f="pfP" aria-label="Pilar"><option value="">Todos os pilares</option>${pilares().map(x=>`<option${x===fp?' selected':''}>${esc(x)}</option>`).join('')}</select></div>`+
    (ps.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Publicação</th><th>Data</th><th>Pilar · formato</th><th>Medições</th><th>Alcance</th><th>Engajamento</th><th>% assistido</th></tr></thead><tbody>${ps.map(p=>{const m=latest(p),c=calc(p,m);return`<tr class="click" data-a="go" data-r="pub" data-arg="${p.id}"><td><b>${esc(p.nome)}</b>${ex(p)}<br><span class="small muted">${esc(p.plataforma)}</span></td><td>${br(p.date)}</td><td>${esc(p.pilar||'—')} · ${esc(p.formato)}</td><td>${(p.medicoes||[]).length}</td><td>${num(c.alcance)}</td><td>${pct(c.eng)}</td><td>${pct(c.pctA)}</td></tr>`}).join('')}</tbody></table></div>`:empty('Nenhuma publicação cadastrada. Registre o que foi ao ar e as métricas em 24 horas, 7 dias e 30 dias.','<button class="btn pri" data-a="newPub">Cadastrar publicação</button>'));
  }
  else if(sub==='exp')body=viewExp();else if(sub==='comparar')body=comparar();else if(sub==='relatorios')body=relatorios();else if(sub==='estrategia')body=estrategia();else body=inteligencia();
  return head('Suas redes',`instagram + tiktok · ${pl(list('publicacoes').length,'publicação registrada','publicações registradas')}`,`<button class="btn pri" data-a="newPub">${ic('plus',18)} Publicação</button>`)+redesTopo()+`<div class="tabs">${tabs.map(([v,l])=>`<button data-a="setU" data-k="pfSub" data-v="${v}" aria-selected="${sub===v}">${l}</button>`).join('')}</div>`+body;
}

/* ---------- suas redes: seguidores somados, melhor post e o que os números dizem (só com dados registrados) ---------- */
const REDES=[['Instagram','instagram','#8E3A5E'],['TikTok','tiktok','#B8502F']];
function redesTopo(){
  const seg=list('seguidores').filter(s=>isKey(s.data)&&s.total!=null).sort((a,b)=>a.data.localeCompare(b.data));
  const ult={};for(const s of seg)for(const[r]of REDES)if((s.plataforma||'')===r)ult[r]=s;
  const tot=REDES.reduce((a,[r])=>a+(ult[r]?+ult[r].total:0),0);
  const pubs=r=>list('publicacoes').filter(p=>norm(p.plataforma).includes(norm(r))).map(p=>({p,m:latest(p)})).filter(x=>x.m&&x.m.views!=null).sort((a,b)=>(a.p.date||'').localeCompare(b.p.date||''));
  const all=list('publicacoes').map(p=>latest(p)).filter(m=>m&&m.views!=null),vt=all.reduce((a,m)=>a+(+m.views||0),0);
  if(!tot&&!all.length)return`<section class="redes0"><p class="muted">Registre seguidores em <b>Estratégia e meta</b> e as métricas das publicações para ver aqui o total nas duas redes, o melhor post e o que os números dizem.</p></section>`;
  const cs=pubsWithData().map(p=>calc(p,latest(p))),avgK=k=>{const v=cs.map(c=>c[k]).filter(x=>x!=null&&isFinite(x));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const fm=v=>v>=1e4?`${(v/1e3).toLocaleString('pt-BR',{maximumFractionDigits:1})} mil`:num(v);
  const diz=[];
  const cards=REDES.map(([r,lb,cor])=>{const L=pubs(r).slice(-10);const sg=ult[r]?+ult[r].total:null;
    if(!L.length)return`<section class="rcard"><h2>${lb}</h2><p class="muted small">${sg!=null?`${fm(sg)} seguidores. `:''}Sem publicações com visualizações registradas.</p></section>`;
    const v=L.reduce((a,x)=>a+(+x.m.views||0),0),med=v/L.length,sv=L.reduce((a,x)=>a+(+x.m.salvos||0),0),best=L.reduce((a,x)=>(+x.m.views||0)>(+a.m.views||0)?x:a,L[0]),mx=Math.max(1,...L.map(x=>+x.m.views||0));
    const ers=L.map(x=>calc(x.p,x.m).eng).filter(e=>e!=null&&isFinite(e)),er=ers.length?ers.reduce((a,b)=>a+b,0)/ers.length:null;
    if(sg)diz.push([lb,`no ${lb}, cada post chega a <em>${(med/sg).toLocaleString('pt-BR',{maximumFractionDigits:1})}×</em> o seu número de seguidores`,`média de ${fm(Math.round(med))} visualizações para ${fm(sg)} seguidores, nas últimas ${pl(L.length,'publicação','publicações')}.`]);
    return`<section class="rcard"><h2>${lb}</h2><div class="rkp"><div><b>${sg!=null?fm(sg):'—'}</b><span>seguidores</span></div><div><b>${fm(Math.round(med))}</b><span>views por post</span></div><div><b>${fm(sv)}</b><span>salvamentos</span></div><div><b>${er!=null?pct(er):'—'}</b><span>engajamento</span></div></div>
    <button class="rbest" data-a="go" data-r="pub" data-arg="${best.p.id}"><span class="th">${fm(+best.m.views)}</span><span><small>seu melhor post · ${brShort(best.p.date)}</small><b>${esc(best.p.nome)}</b><small>${[['curtidas','curtidas'],['salvos','salvos'],['comentarios','comentários']].filter(([k])=>best.m[k]!=null).map(([k,l])=>`${fm(+best.m[k])} ${l}`).join(' · ')}</small></span></button>
    <p class="small muted">views por post, do mais antigo ao mais novo</p><div class="vbars">${L.map(x=>`<div class="${x===best?'top':''}" title="${esc(x.p.nome)}: ${fm(+x.m.views)}"><small>${fm(+x.m.views)}</small><i style="height:${Math.max(3,(+x.m.views||0)/mx*100)}%;${x===best?`background:${cor}`:''}"></i></div>`).join('')}</div></section>`}).join('');
  const sv=list('publicacoes').map(p=>({p,m:latest(p)})).filter(x=>x.m&&x.m.views>0&&x.m.salvos!=null).sort((a,b)=>b.m.salvos/b.m.views-a.m.salvos/a.m.views)[0];
  if(sv)diz.push(['o que salva',`“${esc(sv.p.nome)}” foi o mais <em>salvo</em> por visualização`,`${pct(sv.m.salvos/sv.m.views*100)} de quem viu guardou. Pode valer uma parte 2.`]);
  return`<section class="rtopo"><div><b class="rbig">${tot?fm(tot):'—'}</b><p>pessoas te seguindo <em>nas duas redes</em></p>${!tot?`<p class="small muted">registre seguidores do Instagram e do TikTok em <button class="linkb" data-a="setU" data-k="pfSub" data-v="estrategia">Estratégia e meta</button></p>`:''}${tot?`<div class="rsplit">${REDES.map(([r,,c])=>ult[r]?`<i style="width:${ult[r].total/tot*100}%;background:${c}"></i>`:'').join('')}</div><p class="small">${REDES.map(([r,lb,c])=>`<span class="rleg"><i style="background:${c}"></i>${lb} ${ult[r]?fm(+ult[r].total):'—'}</span>`).join('')}</p>`:''}</div><div class="rside"><div><b>${fm(vt)}</b><span>views somando as publicações</span></div><div><b>${num(avgK('alcance'))}</b><span>alcance médio</span></div><div><b>${pct(avgK('eng'))}</b><span>engajamento médio</span></div><div><b>${pct(avgK('pctA'))}</b><span>% assistido médio</span></div></div></section>
  <div class="rgrid">${cards}</div>${diz.length?`<section class="diz">${diz.map(d=>`<div class="dcard"><span class="tag">${esc(d[0])}</span><h3>${d[1]}</h3><p class="small muted">${esc(d[2])}</p></div>`).join('')}</section>`:''}`;
}
/* KPIs do topo: médias da última medição de cada publicação, só com dados registrados */
function perfKPIs(){
  const ps=pubsWithData(),cs=ps.map(p=>calc(p,latest(p))),avg=k=>{const v=cs.map(c=>c[k]).filter(x=>x!=null&&isFinite(x));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const seg=list('seguidores').filter(s=>isKey(s.data)&&s.total!=null).sort((a,b)=>a.data.localeCompare(b.data)),ult=seg[seg.length-1];
  const kp=(i,v,l,sub)=>`<div class="kpi"><span class="ic">${ic(i,20)}</span><b>${v}</b><span>${l}</span><small>${sub}</small></div>`;
  const n=ps.length,base=n?`média de ${pl(n,'publicação','publicações')}`:'sem métricas registradas';
  return`<div class="kpis">${kp('eye',num(avg('alcance')),'Alcance médio',base)}${kp('heart',pct(avg('eng')),'Engajamento médio',base)}${kp('play',pct(avg('pctA')),'% assistido médio',base)}${kp('users',ult?num(ult.total):'—','Seguidores',ult?`${esc(ult.plataforma||'')} em ${br(ult.data)}`:'registre em Estratégia e meta')}</div>`;
}
/* ================= EXPERIMENTOS (ciclos de teste) ================= */
const EXP_ST=['Hipótese','Em teste','Medindo','Concluído'];
const EXP_VAR=['Gancho','Formato','Duração','Horário de postagem','Pilar','CTA','Legenda','Capa','Outro'];
const EXP_MET=[['alcance','Alcance'],['eng','Engajamento (%)'],['pctA','% assistido'],['concl','Taxa de conclusão (%)'],['conv','Conversão em seguidores (%)'],['visit','Visitas ao perfil (%)']];
function expResult(x){
  const ps=(x.pubIds||[]).map(id=>get('publicacoes',id)).filter(Boolean),vals=ps.map(p=>calc(p,latest(p))[x.metrica]).filter(v=>v!=null&&isFinite(v));
  const others=pubsWithData().filter(p=>!(x.pubIds||[]).includes(p.id)).map(p=>calc(p,latest(p))[x.metrica]).filter(v=>v!=null&&isFinite(v));
  return{n:ps.length,nv:vals.length,med:median(vals),base:median(others),nb:others.length};
}
const fmtMet=(k,v)=>v==null?'—':k==='alcance'?num(v):pct(v);
function expCard(x){
  const i=EXP_ST.indexOf(x.status),r=expResult(x),ml=(EXP_MET.find(m=>m[0]===x.metrica)||[,'—'])[1];
  const comp=r.nv&&r.base!=null?(r.nv<3||r.nb<3?'Poucos dados para concluir: compare com cautela.':r.med>r.base?'Acima da mediana das outras publicações.':r.med<r.base?'Abaixo da mediana das outras publicações.':'Igual à mediana das outras publicações.'):'Vincule publicações com métricas para ver o resultado.';
  return`<article class="card exp" data-a="editExp" data-id="${x.id}" tabindex="0">${ex(x)}<div class="cycle">${EXP_ST.map((s,k)=>`<span class="${k<i?'done':k===i?'on':''}">${s}</span>`).join('')}</div><h3>${esc(x.titulo)}</h3>${x.hipotese?`<p class="obs">${esc(x.hipotese)}</p>`:''}<p class="meta">Muda: ${esc(x.variavel||'—')} · Mede: ${esc(ml)} · ${r.n} publicação(ões)</p><p class="meta"><b>${fmtMet(x.metrica,r.med)}</b> no teste · ${fmtMet(x.metrica,r.base)} nas demais (mediana). ${esc(comp)}</p>${x.aprendizado?`<p class="small"><b>Aprendizado:</b> ${esc(x.aprendizado)}${x.decisao?` · <b>${esc(x.decisao)}</b>`:''}</p>`:''}</article>`;
}
function viewExp(){
  const xs=list('experimentos').sort((a,b)=>EXP_ST.indexOf(a.status)-EXP_ST.indexOf(b.status)||(b.inicio||'').localeCompare(a.inicio||''));
  const ult=list('experimentos').filter(x=>x.status==='Concluído'&&x.aprendizado).sort((a,b)=>(b.fim||'').localeCompare(a.fim||''))[0];
  return`<div class="ph"><p class="small muted">Um experimento muda uma coisa só (gancho, formato, horário...) e compara a métrica escolhida com a mediana das suas outras publicações. Ciclo: hipótese, teste, medição e aprendizado.</p><button class="btn pri" data-a="newExp">${ic('plus',18)} Experimento</button></div>`+
  (ult?`<section class="insight"><b>Último aprendizado registrado</b><p>${esc(ult.aprendizado)}</p><span class="small muted">${esc(ult.titulo)}${ult.fim?' · '+br(ult.fim):''}${ult.decisao?' · '+esc(ult.decisao):''}</span></section>`:'')+
  (xs.length?`<div class="cards">${xs.map(expCard).join('')}</div>`:empty('Nenhum experimento ainda. Exemplo: testar se ganchos com pergunta aumentam o % assistido nas próximas 3 publicações.','<button class="btn pri" data-a="newExp">Criar experimento</button>'));
}
function editExp(id){
  const x=id?get('experimentos',id):{status:'Hipótese',metrica:'pctA',inicio:today(),pubIds:[]};
  const pubs=list('publicacoes').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  openForm({title:id?'Editar experimento':'Novo experimento',fields:[{k:'titulo',l:'Nome do teste',req:true,ph:'Ex.: gancho com pergunta'},{k:'hipotese',l:'Hipótese',t:'textarea',rows:2,ph:'Se eu ___, então ___ vai aumentar, porque ___.'},{k:'variavel',l:'O que muda',t:'select',opts:EXP_VAR},{k:'metrica',l:'Métrica que decide',t:'select',opts:EXP_MET,blank:false},{k:'status',l:'Etapa do ciclo',t:'select',opts:EXP_ST,blank:false},{k:'inicio',l:'Início',t:'date'},{k:'fim',l:'Fim',t:'date'},{k:'aprendizado',l:'Aprendizado',t:'textarea',rows:2,hint:'Preencha ao concluir: o que você vai repetir ou evitar.'},{k:'decisao',l:'Decisão',t:'select',opts:['Manter','Ajustar e testar de novo','Descartar']}],
    data:x,wide:true,extra:`<fieldset class="fl wide"><legend>Publicações do teste</legend>${pubs.length?`<div class="chkgrid">${pubs.map(p=>`<label class="chkl"><input type="checkbox" class="xpub" value="${p.id}"${(x.pubIds||[]).includes(p.id)?' checked':''}> <span>${esc(p.nome)} · ${br(p.date)}</span></label>`).join('')}</div>`:'<p class="small muted">Nenhuma publicação cadastrada ainda. Você pode vincular depois.</p>'}</fieldset>`,
    onSave:o=>{if(o.fim&&o.inicio&&o.fim<o.inicio)return'A data de fim precisa ser depois do início.';if(o.status==='Concluído'&&!o.aprendizado)return'Ao concluir, registre o aprendizado.';const pubIds=[...document.querySelectorAll('#gform .xpub:checked')].map(i=>i.value);save('experimentos',{...x,...o,pubIds,id:id||uid()});toast('Experimento salvo.')},
    onDelete:id?()=>{const r=remove('experimentos',id);toast('Experimento excluído.',()=>restore('experimentos',r))}:null});
}
Object.assign(A,{newExp:()=>editExp(),editExp:el=>editExp(el.dataset.id)});
Object.assign(A,{
  newPub:()=>editPub(),editPub:el=>editPub(el.dataset.id),newMed:el=>editMed(el.dataset.id),editMed:el=>editMed(el.dataset.id,el.dataset.m),pubFromPost:el=>pubFromPost(el.dataset.id),
  newSeg:()=>openForm({title:'Registrar seguidores',fields:[{k:'data',l:'Data',t:'date',req:true},{k:'total',l:'Total de seguidores',t:'number',min:0,step:1,req:true},{k:'plataforma',l:'Plataforma',t:'select',opts:['Instagram','TikTok','Soma das plataformas'],blank:false}],data:{data:today(),plataforma:'Instagram'},onSave:o=>{if(o.total<0)return'Número inválido.';if(list('seguidores').some(s=>s.data===o.data&&s.plataforma===o.plataforma))return'Já existe registro nessa data para essa plataforma.';save('seguidores',{...o,id:uid()});toast('Registro salvo.')}}),
  delSeg:el=>{const r=remove('seguidores',el.dataset.id);toast('Registro excluído.',()=>restore('seguidores',r))},
  editMeta:()=>openForm({title:'Meta de seguidores',fields:[{k:'metaSeg',l:'Meta',t:'number',min:1,step:1,req:true}],data:{metaSeg:D.cfg.metaSeg},onSave:o=>{if(!(o.metaSeg>0))return'Informe uma meta válida.';setCfg({metaSeg:o.metaSeg});toast('Meta atualizada.')}}),
  aiStrat,aiPub:el=>aiPub(el.dataset.id),
});
