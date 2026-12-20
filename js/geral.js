/* geral.js — Visão geral, alertas, lembretes, busca global, Portfólio, Configurações, Gerar ideias e exemplos */
import {D,COLS,list,get,save,remove,restore,setCfg,bulk,uid,esc,br,brShort,money,num,today,nowBR,isKey,norm,addDays,daysBetween,monthKey,monthLabel,tmin,hhmm,
 FLUXO_JOB,PORT_CAT,OBJETIVOS,POST_F,POST_P,BANK,PILARES_DEF,UNIV,empNome,jobNome,jobAtivo,entAberta,finStatus,finAberto,entPrazo,dueInfo,ideaSel,exportJSON,importJSON,restoreSnap,clearAll,pl,pad} from './core.js';
import {openForm,openModal,closeModal,confirmBox,toast,tag,ex,empty,linkOut,stat,ic,copyText,download,readFields,formHtml,$} from './ui.js';
import {A,R,go,U,setU,rerender} from './nav.js';
import {head,finKPIs,editJob,editEntrega,editReceita} from './jobs.js';
import {editAtv,editPost,editIdea,editContato,crmKPIs} from './agenda.js';
import {ai,aiOn} from './ai.js';
import {syncConfigured,syncUser,syncState,syncNow,login,logout} from './sync.js';

const POST_ABERTO=p=>!['Publicado','Cancelado'].includes(p.status);
const pilares=()=>D.cfg.pilares;

/* ================= PENDÊNCIAS, ALERTAS E LEMBRETES ================= */
/* Cada item aponta para o registro de origem: nada é copiado. */
function pendencias(de,ate){
  const out=[],inR=k=>isKey(k)&&k>=de&&k<=ate;
  for(const e of list('entregas'))if(entAberta(e)&&inR(entPrazo(e))){const j=get('jobs',e.jobId);
    const aprov=['Enviado para aprovação','Roteiro em aprovação'].includes(e.status);
    out.push({d:entPrazo(e),desc:`${e.nome} · ${j?jobNome(j.id):'sem job'}`,cat:aprov?'Roteiros e aprovações':'Jobs e entregas',st:e.status,a:'openJob',id:e.jobId,ref:e,ex:e.exemplo})}
  for(const j of list('jobs'))if(jobAtivo(j)&&inR(j.prazoAprovacao)&&/aprova|Ajustes|Roteiro|Criação|Análise|Briefing/.test(j.status))
    out.push({d:j.prazoAprovacao,desc:`Prazo de aprovação · ${jobNome(j.id)}`,cat:'Roteiros e aprovações',st:j.status,a:'openJob',id:j.id,ex:j.exemplo});
  for(const a of list('atividades'))if(!a.done&&inR(a.date)){const ge=['Gravação','Edição'].includes(a.tipo);
    out.push({d:a.date,h:a.inicio,desc:`${a.inicio?a.inicio+' · ':''}${a.titulo}`,cat:ge?'Gravações e edições':'Compromissos pessoais e profissionais',st:a.tipo,a:'editAtv',id:a.id,ex:a.exemplo})}
  for(const p of list('posts'))if(POST_ABERTO(p)&&inR(p.date))out.push({d:p.date,h:p.hora,desc:p.titulo,cat:'Postagens próprias',st:p.status,a:'editPost',id:p.id,ex:p.exemplo});
  for(const i of list('ideias'))if(ideaSel(i)&&inR(i.date))out.push({d:i.date,desc:`Ideia: ${i.titulo}`,cat:'Postagens próprias',st:i.status,a:'editIdea',id:i.id,ex:i.exemplo});
  for(const c of list('contatos'))if(!c.feito&&inR(c.followup))out.push({d:c.followup,desc:`Follow-up · ${empNome(c.empresaId)}${c.proximaAcao?': '+c.proximaAcao:''}`,cat:'Prospecção e follow-ups',st:'Pendente',a:'editContato',id:c.id,ex:c.exemplo});
  for(const r of list('receitas'))if(finAberto(r)&&inR(r.dataPrevista))out.push({d:r.dataPrevista,desc:`${money(r.valor)} · ${jobNome(r.jobId)}`,cat:'Financeiro',st:finStatus(r),a:'editReceita',id:r.id,ex:r.exemplo});
  return out.sort((a,b)=>a.d.localeCompare(b.d)||(a.h||'99').localeCompare(b.h||'99'));
}
const CATS=['Jobs e entregas','Roteiros e aprovações','Gravações e edições','Postagens próprias','Prospecção e follow-ups','Financeiro','Compromissos pessoais e profissionais'];

/* Alertas executivos: derivados de datas e status reais. Somem sozinhos quando o registro é resolvido. */
export function alertas(){
  const t=today(),out=[],a=(tipo,nivel,txt,act,id,key,d)=>out.push({tipo,nivel,txt,act,id,key,d});
  for(const e of list('entregas')){if(!entAberta(e))continue;const k=entPrazo(e);if(!isKey(k))continue;const d=daysBetween(t,k);
    if(d<0)a('Entrega atrasada','late',`${e.nome} (${jobNome(e.jobId)}) venceu em ${br(k)}`,'openJob',e.jobId,`late:${e.id}:${k}`,k);
    else if(d<=3)a('Entrega vence em até 3 dias','soon',`${e.nome} (${jobNome(e.jobId)}) · ${d===0?'hoje':`em ${d} dia${d>1?'s':''}`}`,'openJob',e.jobId,`soon:${e.id}:${k}`,k)}
  for(const j of list('jobs'))if(jobAtivo(j)&&j.status==='Aguardando briefing'){const ref=j.dataFechamento||'';a('Briefing não recebido','soon',`${jobNome(j.id)}${isKey(ref)?` · fechado em ${br(ref)}`:''}`,'openJob',j.id,`brief:${j.id}`,ref)}
  for(const e of list('entregas'))if(['Enviado para aprovação','Roteiro em aprovação'].includes(e.status))a('Aprovação pendente','',`${e.nome} (${jobNome(e.jobId)})${e.dataEnvio?` · enviado em ${br(e.dataEnvio)}`:''}`,'openJob',e.jobId,`aprov:${e.id}:${e.status}`,e.dataEnvio||'');
  for(const r of list('roteiros'))if(r.status==='Enviado para aprovação')a('Aprovação pendente','',`Roteiro “${r.titulo}”${r.jobId?' · '+jobNome(r.jobId):''}`,'openRot',r.id,`rot:${r.id}`,'');
  for(const r of list('receitas'))if(finStatus(r)==='Pagamento atrasado')a('Pagamento vencido','late',`${money(r.valor)} · ${jobNome(r.jobId)} · previsto para ${br(r.dataPrevista)}`,'editReceita',r.id,`pag:${r.id}:${r.dataPrevista}`,r.dataPrevista);
  for(const c of list('contatos'))if(!c.feito&&isKey(c.followup)&&c.followup<=t)a('Follow-up a fazer',c.followup<t?'late':'soon',`${empNome(c.empresaId)} · ${c.followup<t?`desde ${br(c.followup)}`:'hoje'}${c.proximaAcao?' · '+c.proximaAcao:''}`,'editContato',c.id,`fu:${c.id}:${c.followup}`,c.followup);
  for(const p of list('posts'))if(['Ideia','Planejado','Roteirizado'].includes(p.status)&&isKey(p.date)&&daysBetween(t,p.date)<=2)a('Conteúdo previsto ainda não produzido',p.date<t?'late':'soon',`${p.titulo} · ${p.date<t?`era para ${br(p.date)}`:p.date===t?'hoje':br(p.date)} · ${p.status}`,'editPost',p.id,`post:${p.id}:${p.date}:${p.status}`,p.date);
  const vistos=new Set(D.cfg.vistos||[]);
  return out.filter(x=>!vistos.has(x.key));
}

/* Prioridades: prazo vencido > prazo próximo > aprovação externa > financeiro > comercial */
function prioridades(){
  const peso={'Entrega atrasada':100,'Pagamento vencido':70,'Entrega vence em até 3 dias':80,'Conteúdo previsto ainda não produzido':65,'Aprovação pendente':60,'Briefing não recebido':55,'Follow-up a fazer':40};
  return alertas().map(x=>{let s=peso[x.tipo]||0;if(x.nivel==='late')s+=15;if(isKey(x.d))s+=Math.max(0,10-Math.abs(daysBetween(today(),x.d)));return{...x,s}}).sort((a,b)=>b.s-a.s).slice(0,6);
}

/* Lembretes (sino + notificação do sistema quando permitida) */
export function lembretes(){
  const L=D.cfg.lemb,n=nowBR(),t=n.date,out=[];
  const add=(id,txt,quando,act,rid)=>out.push({id,txt,quando,act,rid});
  for(const e of list('entregas')){const k=entPrazo(e);if(entAberta(e)&&isKey(k)){const d=daysBetween(t,k);if(d>=0&&d<=L.entregaDias)add(`ent:${e.id}:${k}`,`Entrega: ${e.nome} (${jobNome(e.jobId)})`,d===0?'hoje':`em ${d} dia${d>1?'s':''}`,'openJob',e.jobId)}}
  for(const a of list('atividades'))if(!a.done&&a.date===t&&['Gravação','Reunião','Mentoria','Edição','Evento'].includes(a.tipo)){const s=tmin(a.inicio);if(s!=null&&s>=n.min&&s-n.min<=L.eventoMin)add(`atv:${a.id}:${a.date}:${a.inicio}`,`${a.tipo}: ${a.titulo}`,`às ${a.inicio}`,'editAtv',a.id)}
  for(const p of list('posts'))if(['Agendado','Editado','Gravado','Planejado','Roteirizado'].includes(p.status)&&p.date===t){const s=tmin(p.hora);if(s==null||(s>=n.min&&s-n.min<=L.postMin))add(`post:${p.id}:${p.date}:${p.hora||''}`,`Postagem: ${p.titulo}`,p.hora?`às ${p.hora}`:'hoje','editPost',p.id)}
  for(const c of list('contatos'))if(!c.feito&&isKey(c.followup)){const d=daysBetween(t,c.followup);if(d<=L.followDias)add(`fu:${c.id}:${c.followup}`,`Follow-up: ${empNome(c.empresaId)}`,d<0?`atrasado desde ${br(c.followup)}`:d===0?'hoje':`em ${d} dia${d>1?'s':''}`,'editContato',c.id)}
  for(const r of list('receitas'))if(finAberto(r)&&isKey(r.dataPrevista)){const d=daysBetween(t,r.dataPrevista);if(d<=L.pagDias)add(`pag:${r.id}:${r.dataPrevista}`,`Pagamento: ${money(r.valor)} · ${jobNome(r.jobId)}`,d<0?`vencido em ${br(r.dataPrevista)}`:d===0?'hoje':`em ${d} dia${d>1?'s':''}`,'editReceita',r.id)}
  return out;
}
export const pushSuportado=()=>'Notification' in window;
const NK='ugcm-notificados';
export function checarPush(){
  if(!D.cfg.push||!pushSuportado()||Notification.permission!=='granted')return;
  let feitos={};try{feitos=JSON.parse(localStorage.getItem(NK)||'{}')}catch(e){}
  const agora=Date.now();for(const k in feitos)if(agora-feitos[k]>7*864e5)delete feitos[k];
  for(const l of lembretes()){if(feitos[l.id])continue;feitos[l.id]=agora;
    const opts={body:l.quando,icon:'icon-192.png',badge:'icon-192.png',tag:l.id};
    navigator.serviceWorker?.getRegistration().then(reg=>reg?reg.showNotification(l.txt,opts):new Notification(l.txt,opts)).catch(()=>{try{new Notification(l.txt,opts)}catch(e){}})}
  try{localStorage.setItem(NK,JSON.stringify(feitos))}catch(e){}
}
export function sinoCount(){return lembretes().length}
function abrirSino(){
  const ls=lembretes();
  openModal(`<h2 id="mTitle">Lembretes</h2><p class="small muted">Antecedência configurável em Configurações › Lembretes.</p>${ls.length?`<ul class="lrows">${ls.map(l=>`<li><button class="lrow" data-a="${l.act}" data-id="${l.rid}"><b>${esc(l.txt)}</b><span>${esc(l.quando)}</span></button></li>`).join('')}</ul>`:'<p>Nenhum lembrete agora.</p>'}
  <p class="small muted">${pushAviso()}</p><div class="mfoot"><button class="btn ghost" data-a="go" data-r="config" data-arg="lembretes" data-close>Configurar</button><button class="btn pri" data-close>Fechar</button></div>`);
}
function pushAviso(){
  if(!pushSuportado())return'Este navegador não oferece notificações do sistema. Os lembretes aparecem só aqui dentro do app.';
  if(Notification.permission==='denied')return'As notificações do sistema foram bloqueadas neste navegador. Os lembretes aparecem só aqui dentro do app.';
  if(!D.cfg.push||Notification.permission!=='granted')return'Notificações do sistema desligadas. Os lembretes aparecem só aqui dentro do app.';
  return'Notificações do sistema ligadas. Elas só disparam enquanto o app estiver aberto (ou em segundo plano, se o aparelho permitir). Não há servidor enviando avisos com o app fechado.';
}

/* ================= VISÃO GERAL ================= */
export function viewVisao(){
  const t=today(),mk=monthKey(t),ate7=addDays(t,6),ate3=addDays(t,3),fimMes=`${mk}-31`;
  const js=list('jobs'),es=list('entregas'),f=finKPIs(mk),c=crmKPIs(),ps=list('posts');
  const vaz=!js.length&&!list('empresas').length&&!ps.length&&!list('atividades').length;
  const openEnt=es.filter(entAberta),dd=e=>isKey(entPrazo(e))?daysBetween(t,entPrazo(e)):null;
  const op=[[js.filter(jobAtivo).length,'jobs ativos','','Jobs que não estão Pago/Concluído','go','jobs'],
    [js.filter(j=>jobAtivo(j)&&j.status==='Aguardando briefing').length,'aguardando briefing','soon','Jobs no status Aguardando briefing'],
    [list('roteiros').filter(r=>['Rascunho','Em validação interna','Ajustes solicitados'].includes(r.status)).length,'roteiros em produção','','Roteiros em rascunho, validação interna ou ajustes'],
    [es.filter(e=>e.status==='Enviado para aprovação').length+list('roteiros').filter(r=>r.status==='Enviado para aprovação').length,'aguardando aprovação','','Entregas e roteiros enviados para aprovação da marca'],
    [openEnt.filter(e=>{const d=dd(e);return d!=null&&d>=0&&d<=3}).length,'entregas vencendo em 3 dias','soon','Entregas abertas com prazo entre hoje e 3 dias'],
    [openEnt.filter(e=>{const d=dd(e);return d!=null&&d<0}).length,'entregas atrasadas','late','Entregas abertas com prazo vencido']];
  const fech=js.filter(j=>monthKey(j.dataFechamento)===mk).length;
  const com=[[c.prospectadas,'empresas prospectadas','','Empresas com status de prospecção'],[c.abordagens,'abordagens realizadas','','Contatos registrados'],[c.aguardando,'respostas aguardadas','','Primeiro contato realizado ou aguardando resposta'],[c.negoc,'em negociação','','Em negociação ou proposta enviada'],[fech,'jobs fechados no mês','ok','Jobs com data de fechamento neste mês']];
  const fin=[[money(f.contratada),'valor contratado','','Soma do valor de todos os jobs'],[money(f.aFaturar),'a faturar','','Status A faturar ou NF pendente'],[f.nfs,'NFs emitidas','','Registros com número de NF'],[money(f.pendente),'pagamentos pendentes','soon','Tudo que não está Pago ou Cancelado'],[money(f.recebida),'recebido','ok','Registros com status Pago'],[money(f.mes),`receita de ${monthLabel(mk).split(' ')[0]}`,'ok','Pagos com data de recebimento neste mês']];
  const psM=ps.filter(p=>monthKey(p.date)===mk);
  const seg=list('seguidores').filter(s=>isKey(s.data)&&s.total!=null).sort((a,b)=>a.data.localeCompare(b.data));
  const segIG=seg.filter(s=>s.plataforma===(seg[seg.length-1]?.plataforma));
  const cresc=segIG.length>=2?segIG[segIG.length-1].total-segIG[0].total:null;
  const cont=[[psM.filter(POST_ABERTO).length,'postagens previstas no mês','','Postagens do mês ainda não publicadas'],[psM.filter(p=>p.status==='Publicado').length,'postagens realizadas no mês','ok','Status Publicado neste mês'],[ps.filter(p=>POST_ABERTO(p)&&p.status!=='Agendado'&&isKey(p.date)&&p.date<t).length,'conteúdos atrasados','late','Data passou e não está publicado nem agendado'],[list('ideias').filter(ideaSel).length,'ideias selecionadas','rust','Ideias Selecionadas ou Em desenvolvimento'],[cresc==null?'—':(cresc>=0?'+':'')+num(cresc),'crescimento de seguidores','',cresc==null?'Registre seguidores em pelo menos duas datas em Performance':`Do primeiro (${br(segIG[0].data)}) ao último registro (${br(segIG[segIG.length-1].data)})`]];
  const grp=(t,rows)=>`<section class="kgroup"><h2>${t}</h2><div class="minis">${rows.map(([v,l,cls,src])=>stat(v,l,cls,src)).join('')}</div></section>`;

  const sem=pendencias(t,ate3);
  const DOT={'Jobs e entregas':'ent','Roteiros e aprovações':'rot','Gravações e edições':'gra','Postagens próprias':'post','Prospecção e follow-ups':'pro','Financeiro':'fin','Compromissos pessoais e profissionais':'com'};
  const amanha=addDays(t,1),DW=['seg','ter','qua','qui','sex','sáb','dom'];
  const dtag=d=>d<t?'<span class="dtag late">Atrasado</span>':d===t?'<span class="dtag hoje">Hoje</span>':d===amanha?'<span class="dtag amanha">Amanhã</span>':`<span class="dtag">${DW[(new Date(d+'T12:00').getDay()+6)%7]} ${brShort(d)}</span>`;
  const quando=d=>d<t?'Atrasado':d===t?'Hoje':d===amanha?'Amanhã':`${DW[(new Date(d+'T12:00').getDay()+6)%7]} ${brShort(d)}`;
  const row=(x,sub)=>`<li><button class="arow${x.d<t?' late':x.d===t?' now':''}" data-a="${x.a}" data-id="${x.id}"><span class="when">${quando(x.d)}${x.h?`<small>${esc(x.h)}</small>`:''}</span><span class="d"><b>${esc(x.desc.replace(/^\d\d:\d\d · /,''))}${x.ex?' <span class="tag ex">Exemplo</span>':''}</b><small>${esc(sub)}</small></span></button></li>`;
  const pendAll=U('pendAll','')==='1',semV=pendAll?sem:sem.slice(0,8);
  const semHtml=sem.length?`<ul class="plist">${semV.map(x=>row(x,`${x.cat} · ${x.st}`)).join('')}</ul>${sem.length>8?`<button class="linkb" data-a="setU" data-k="pendAll" data-v="${pendAll?'':'1'}">${pendAll?'mostrar menos':`ver todas (${sem.length})`}</button>`:''}`:`<p class="muted">Nada para os próximos 3 dias.</p>`;

  /* Visão do mês: obrigações futuras do mês agrupadas por tipo de entrega */
  const mesItems=[];
  for(const e of openEnt){const k=entPrazo(e);if(isKey(k)&&k>=t&&k<=fimMes){const j=get('jobs',e.jobId);mesItems.push({tipo:e.formato||'Outro',d:k,quem:j?jobNome(j.id):'Sem job',nome:e.nome,etapa:e.status,a:'openJob',id:e.jobId,ex:e.exemplo,ent:1})}}
  for(const p of ps)if(POST_ABERTO(p)&&isKey(p.date)&&p.date>=t&&p.date<=fimMes)mesItems.push({tipo:'Postagens próprias',d:p.date,quem:p.titulo,etapa:p.status,a:'editPost',id:p.id,ex:p.exemplo});
  for(const r of list('receitas'))if(finAberto(r)&&isKey(r.dataPrevista)&&r.dataPrevista>=t&&r.dataPrevista<=fimMes)mesItems.push({tipo:'Recebimentos',d:r.dataPrevista,quem:`${jobNome(r.jobId)} · ${money(r.valor)}`,etapa:finStatus(r),a:'editReceita',id:r.id,ex:r.exemplo});
  mesItems.sort((a,b)=>a.d.localeCompare(b.d));
  const tipos=[...new Set(mesItems.map(x=>x.tipo))];
  const prio=d=>{const n=daysBetween(t,d);return n<=3?tag('Alta','late'):n<=7?tag('Média','soon'):tag('Normal','')};
  const mesHtml=mesItems.length?`<div class="scroll"><table class="tbl stack compact mtab"><thead><tr><th>Data</th><th>Empresa ou campanha</th><th>Item</th><th>Etapa atual</th><th>Prazo</th><th>Prioridade</th></tr></thead>${tipos.map(tp=>{const its=mesItems.filter(x=>x.tipo===tp);return`<tbody><tr class="grp"><th colspan="6">${esc(tp)} <span class="muted">${its.length}</span></th></tr>${its.map(x=>{const di=dueInfo(x.d);return`<tr class="click" data-a="${x.a}" data-id="${x.id}" tabindex="0"><td data-l="Data">${brShort(x.d)}</td><td data-l="Empresa ou campanha">${esc(x.quem)}${x.ex?' <span class="tag ex">Exemplo</span>':''}</td><td data-l="Item">${esc(x.nome||x.tipo)}</td><td data-l="Etapa">${esc(x.etapa)}</td><td data-l="Prazo">${esc(di.t)}</td><td data-l="Prioridade">${prio(x.d)}</td></tr>`}).join('')}</tbody>`}).join('')}</table></div>`:`<p class="muted">Nada para entregar até o fim do mês.</p>`;
  const datas=mesItems.slice(0,6);
  const datasHtml=datas.length?`<section class="panel dpanel"><div class="dates"><b>${ic('cal',16)} Datas importantes</b>${datas.map(x=>`<span class="sep"></span><button data-a="${x.a}" data-id="${x.id}"><b>${brShort(x.d)}</b> ${esc(x.tipo==='Recebimentos'?'Recebimento '+x.quem:x.tipo==='Postagens próprias'?'Postagem: '+x.quem:'Entrega '+x.quem)}</button>`).join('')}</div></section>`:'';

  const al=alertas();
  const ordem=['Entrega atrasada','Entrega vence em até 3 dias','Briefing não recebido','Aprovação pendente','Pagamento vencido','Follow-up a fazer','Conteúdo previsto ainda não produzido'];
  const alHtml=al.length?ordem.filter(k=>al.some(x=>x.tipo===k)).map(k=>`<div class="algroup"><h3 class="lgh">${esc(k)} <span class="muted">${al.filter(x=>x.tipo===k).length}</span></h3>${al.filter(x=>x.tipo===k).map(x=>`<div class="alert ${x.nivel}"><button class="lrow" data-a="${x.act}" data-id="${x.id}">${esc(x.txt)}</button><button class="linkb" data-a="dispensar" data-k="${esc(x.key)}" title="Some até a data ou o status mudar">dispensar</button></div>`).join('')}</div>`).join(''):'<p class="muted">Nenhum alerta. Tudo em dia com o que está cadastrado.</p>';
  const peso={late:0,soon:1};const alS=al.slice().sort((a,b)=>(peso[a.nivel]??2)-(peso[b.nivel]??2)||String(a.d||'').localeCompare(String(b.d||'')));
  const attHtml=alS.length?`<ul class="alist">${alS.map(x=>`<li class="${x.nivel}"><button class="lrow" data-a="${x.act}" data-id="${x.id}"><span class="k">${esc(x.tipo)}</span><span class="t">${esc(x.txt)}</span></button><button class="linkb" data-a="dispensar" data-k="${esc(x.key)}" title="Some até a data ou o status mudar">dispensar</button></li>`).join('')}</ul>`:'<p class="muted">Nada urgente por aqui.</p>';
  const pr=prioridades();
  const prHtml=pr.length?`<ol class="prio">${pr.map(x=>`<li class="${x.nivel}"><button class="lrow" data-a="${x.act}" data-id="${x.id}"><span class="selo soft">${esc(x.tipo)}</span><b>${esc(x.txt)}</b></button></li>`).join('')}</ol>`:'<p class="muted">Nada urgente agora.</p>';

  const entSem=openEnt.filter(e=>{const d=dd(e);return d!=null&&d>=0&&d<=6}).length,atrasadas=op[5][0];
  const fu=list('contatos').filter(c=>!c.feito&&isKey(c.followup)&&c.followup<=ate7),fuAtr=fu.filter(c=>c.followup<t).length;
  const kpi=(i,v,l,sub,r,cls='',tip='')=>`<button class="kpi ${cls}" data-a="go" data-r="${r}"${tip?` title="${esc(tip)}"`:''}><span class="ic">${ic(i,20)}</span><b>${v}</b><span>${l}</span><small>${sub}</small></button>`;
  const kpis=`<div class="kpis">${kpi('jobs',op[0][0],'Jobs ativos',`${op[1][0]} aguardando briefing`,'jobs','','Jobs que não estão Pago/Concluído')}${kpi('cal',entSem,'Entregas da semana',atrasadas?`${atrasadas} atrasada${atrasadas>1?'s':''}`:'nenhuma atrasada','calendario',atrasadas?'late':'','Entregas abertas com prazo entre hoje e 6 dias')}${kpi('crm',fu.length,'Follow-ups',fuAtr?`${fuAtr} atrasado${fuAtr>1?'s':''}`:'até '+brShort(ate7),'abordagem',fuAtr?'late':'','Follow-ups não feitos com data até daqui a 6 dias')}${kpi('money',money(f.pendente),'A receber',f.vencido?`${money(f.vencido)} vencido`:`${money(f.recebida)} já recebido`,'financeiro',f.vencido?'late':'','Tudo que não está Pago ou Cancelado')}</div>`;

  const intro=vaz?`<section class="panel welcome"><h2>Comece cadastrando um job</h2><p>Esta tela se preenche com seus jobs, posts e contatos.</p><div class="vact"><button class="btn pri" data-a="newJob">Cadastrar um job</button><button class="btn" data-a="go" data-r="abordagem">Prospectar uma marca</button><button class="btn" data-a="go" data-r="planner">Planejar uma postagem</button><button class="btn ghost" data-a="loadEx">Ver com dados de exemplo</button></div></section>`:'';
  const nM=nowBR().min,hj=list('atividades').filter(a=>!a.done&&a.date===t&&tmin(a.inicio)!=null).sort((a,b)=>tmin(a.inicio)-tmin(b.inicio)),prox=hj.find(a=>tmin(a.inicio)>=nM),pass=hj.filter(a=>tmin(a.inicio)<nM).length;
  const ent3=openEnt.filter(e=>{const d=dd(e);return d!=null&&d<=3}),fila=list('posts').filter(p=>Array.isArray(p.slides)&&POST_ABERTO(p)),fix=list('ideias').filter(i=>i.status==='Selecionada');
  const hr=new Date().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'numeric',hour12:false})|0,saud=hr<12?'bom dia,':hr<18?'boa tarde,':'boa noite,';
  const frases=[];if(hj.length){if(pass)frases.push(`${pl(pass,'compromisso de hoje já passou','compromissos de hoje já passaram')}.`);frases.push(prox?`O próximo é <b>${esc(prox.titulo)}</b> às ${esc(prox.inicio)}.`:'A agenda de hoje acabou.')}else frases.push('Nenhum compromisso com horário hoje.');
  frases.push(ent3.length?`${pl(ent3.length,'entrega vence','entregas vencem')} em até 3 dias${atrasadas?`, ${pl(atrasadas,'já atrasada','já atrasadas')}`:''}.`:'Nenhuma entrega vencendo nos próximos 3 dias.');
  if(fila.length)frases.push(`${pl(fila.length,'carrossel em andamento','carrosséis em andamento')}, começando por “${esc(fila[0].titulo)}”.`);else if(fix.length)frases.push(`${pl(fix.length,'ideia fixada','ideias fixadas')} esperando virar post.`);
  const resumo=vaz?'':`<section class="resumo"><div class="rtxt"><h2>resumo <em>do dia</em></h2><p>${frases.join(' ')}</p></div><button class="tile a" data-a="go" data-r="jobs"><span>entregas em aberto</span><b>${pad(openEnt.length)}</b><small>${ent3[0]?esc(ent3[0].nome||'próxima entrega'):'nada vencendo em 3 dias'}</small></button><button class="tile b" data-a="go" data-r="post"><span>posts na fila</span><b>${pad(fila.length+fix.length)}</b><small>${fila[0]?'próximo: '+esc(fila[0].titulo):fix[0]?'fixada: '+esc(fix[0].titulo):'aprove uma ideia na pauta'}</small></button></section>`;
  return head('Visão geral',`${capital(new Date(t+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}))} · Brasília`,`<button class="btn" data-a="go" data-r="calendario">Calendário</button><button class="btn pri" data-a="newJob">${ic('plus',18)} Novo job</button>`,{html:`${esc(saud)} <em>bia</em>`})+intro+resumo+`<h2 class="grph first">Resumo executivo</h2>`+kpis+
  `<section class="panel"><div class="ph"><h2>Atenção${al.length?` <span class="cnt">${al.length}</span>`:''}</h2>${(D.cfg.vistos||[]).length?`<button class="linkb" data-a="limparVistos">mostrar dispensados (${D.cfg.vistos.length})</button>`:''}</div>${attHtml}</section>`+
  `<section class="panel"><div class="ph"><h2>Próximos 3 dias</h2><span class="small muted">${brShort(t)} a ${brShort(ate3)}</span></div>${semHtml}</section>`+datasHtml+
  `<section class="panel"><div class="ph"><h2>Entregas do mês</h2><span class="small muted">até o fim de ${monthLabel(mk).split(' ')[0]}</span></div>${mesHtml}</section>`;
}
const capital=s=>s.charAt(0).toUpperCase()+s.slice(1);

/* ================= BUSCA GLOBAL ================= */
export function buscar(q){
  q=norm(q).trim();if(q.length<2)return[];
  const out=[],m=(...xs)=>norm(xs.filter(Boolean).join(' ')).includes(q);
  for(const e of list('empresas'))if(m(e.nome,e.segmento,e.contato,e.email,e.instagram))out.push(['Empresa',e.nome,e.segmento||'',`#empresa/${e.id}`]);
  for(const j of list('jobs'))if(m(empNome(j.empresaId),j.campanha,j.produto,j.descricao))out.push(['Job',jobNome(j.id),j.status,`#job/${j.id}`]);
  for(const e of list('entregas'))if(m(e.nome,e.formato))out.push(['Entrega',e.nome,jobNome(e.jobId),`#job/${e.jobId}`]);
  for(const b of list('briefings'))if(m(b.marca,b.campanha,b.produto,b.mensagem))out.push(['Briefing',b.campanha||b.produto||'Briefing',b.marca||'',`#briefing/${b.id}`]);
  for(const r of list('roteiros'))if(m(r.titulo,r.marca,r.campanha,r.produto))out.push(['Roteiro',r.titulo,`${r.status} · v${r.versao||1}`,`#roteiro/${r.id}`]);
  for(const p of list('publicacoes'))if(m(p.nome,p.gancho,p.pilar))out.push(['Publicação',p.nome,br(p.date),`#pub/${p.id}`]);
  for(const p of list('posts'))if(m(p.titulo,p.tema,p.legenda))out.push(['Postagem',p.titulo,`${p.status} · ${br(p.date)}`,'post:'+p.id]);
  for(const i of list('ideias'))if(m(i.titulo,i.gancho,i.angulo))out.push(['Ideia',i.titulo,i.status,'idea:'+i.id]);
  for(const c of list('contatos'))if(m(empNome(c.empresaId),c.mensagem,c.resposta,c.proximaAcao))out.push(['Contato',empNome(c.empresaId),`${br(c.data)} · ${c.canal||''}`,'contato:'+c.id]);
  for(const r of list('receitas'))if(m(jobNome(r.jobId),r.nf,r.tipo,String(r.valor)))out.push(['Financeiro',jobNome(r.jobId),`${money(r.valor)} · ${finStatus(r)}${r.nf?' · NF '+r.nf:''}`,'rec:'+r.id]);
  for(const a of list('atividades'))if(m(a.titulo,a.local,a.obs))out.push(['Atividade',a.titulo,`${br(a.date)} ${a.inicio||''}`,'atv:'+a.id]);
  for(const p of list('portfolio'))if(m(p.nome,p.categoria,p.descricao))out.push(['Portfólio',p.nome,p.categoria,'#portfolio']);
  for(const g of list('ganchos'))if(m(g.texto,g.categoria))out.push(['Gancho',g.texto,g.categoria||'','#criacao']);
  return out.slice(0,40);
}
export function abrirResultado(dest){
  const[k,id]=dest.split(':');
  if(dest.startsWith('#')){location.hash=dest;return}
  ({post:editPost,idea:editIdea,contato:editContato,rec:editReceita,atv:editAtv})[k]?.(id);
}

/* ================= PORTFÓLIO E LINKS ================= */
const portFields=()=>[{k:'nome',l:'Nome',req:true},{k:'categoria',l:'Categoria',t:'select',opts:PORT_CAT,blank:false},{k:'link',l:'Link',t:'url',ph:'https://',hint:'Arquivos: suba no Drive, Dropbox ou similar e cole o link aqui.'},{k:'descricao',l:'Descrição',t:'textarea',rows:2},{k:'destaque',l:'Destaque',t:'check',cl:'Mostrar nos destaques para prospecção'},{k:'obs',l:'Observações',t:'textarea',rows:2}];
function editPort(id,pre={}){
  const p=id?get('portfolio',id):{categoria:PORT_CAT.includes(U('pfCat',''))?U('pfCat',''):'Portfólio UGC',destaque:U('pfCat','')==='__dest',...pre};
  openForm({title:id?'Editar material':'Novo material',fields:portFields(),data:p,onSave:o=>{
    if(!o.link&&!o.descricao)return'Informe o link ou uma descrição do material.';
    if(o.link&&list('portfolio').some(x=>x.id!==id&&x.link===o.link))return'Esse link já está cadastrado.';
    const ordem=p.ordem??Math.max(0,...list('portfolio').map(x=>x.ordem||0))+1;
    save('portfolio',{...p,...o,ordem,id:id||uid()},id?'Material editado':'Material incluído');toast('Material salvo.')},
    onDelete:id?()=>{const r=remove('portfolio',id);toast('Material excluído.',()=>restore('portfolio',r))}:null});
}
function moverPort(id,dir){
  const p=get('portfolio',id);const irmaos=list('portfolio').filter(x=>x.categoria===p.categoria).sort((a,b)=>(a.ordem||0)-(b.ordem||0));
  const i=irmaos.findIndex(x=>x.id===id),j=i+dir;if(j<0||j>=irmaos.length)return;
  const o=irmaos[j];bulk(()=>{const a=p.ordem||0,b=o.ordem||0;D.portfolio[p.id]={...p,ordem:b===a?b+dir:b,upd:Date.now()};D.portfolio[o.id]={...o,ordem:a,upd:Date.now()}});
}
const portIc=c=>({'Instagram':'chart','TikTok':'chart','Site':'link','Media kit':'jobs','Cases':'jobs','Vídeos publicados':'pen','Depoimentos':'crm','Contratos e documentos':'plan','Apresentações comerciais':'plan'})[c]||'link';
const portCard=p=>`<article class="pcard"><div class="pthumb">${p.destaque?tag('Destaque','rust'):''}${ic(portIc(p.categoria),28)}${p.link?`<span class="dom">${esc(p.link.replace(/^https?:\/\//,'').split('/')[0])}</span>`:''}</div><div class="pb"><b>${esc(p.nome)}${ex(p)}</b><small>${esc(p.categoria)} · ${br(new Date(p.criado).toISOString().slice(0,10))}</small>${p.descricao?`<p class="obs">${esc(p.descricao)}</p>`:''}${p.link?`<p class="small link1">${linkOut(p.link,'Abrir link')}</p>`:'<p class="small muted">Sem link</p>'}
  <div class="acts">${p.link?`<button class="btn sm" data-a="copyPort" data-id="${p.id}">${ic('copy',16)} Copiar</button>`:''}<button class="btn sm ghost" data-a="editPort" data-id="${p.id}">Editar</button><button class="btn sm ghost icon" data-a="portUp" data-id="${p.id}" aria-label="Mover para cima">${ic('up',16)}</button><button class="btn sm ghost icon" data-a="portDown" data-id="${p.id}" aria-label="Mover para baixo">${ic('down',16)}</button></div></div></article>`;
export function viewPortfolio(){
  const all=list('portfolio').sort((a,b)=>(a.ordem||0)-(b.ordem||0)),cat=U('pfCat',''),q=norm(U('pfQ2',''));
  const dest=all.filter(p=>p.destaque);
  const fil=all.filter(p=>(cat==='__dest'?p.destaque:(!cat||p.categoria===cat))&&(!q||norm(p.nome+' '+p.descricao+' '+p.categoria).includes(q)));
  const cats=PORT_CAT.filter(c=>all.some(p=>p.categoria===c));
  const pills=`<div class="pills" role="tablist">${[['','Todos',all.length],['__dest','Destaques',dest.length],...cats.map(c=>[c,c,all.filter(p=>p.categoria===c).length])].map(([v,l,n])=>`<button class="chip" data-a="setU" data-k="pfCat" data-v="${esc(v)}" aria-pressed="${cat===v}">${esc(l)} <span class="muted">${n}</span></button>`).join('')}<input type="search" class="pfq" placeholder="Buscar material" value="${esc(U('pfQ2',''))}" data-f="pfQ2" aria-label="Buscar material"></div>`;
  return head('Portfólio e links',`${pl(all.length,'material','materiais')} · ${dest.length} em destaque`,`${dest.some(p=>p.link)?`<button class="btn" data-a="copyDest">${ic('copy',16)} Copiar destaques</button>`:''}<button class="btn pri" data-a="newPort">${ic('plus',18)} Material</button>`)+
  (all.length?pills+(fil.length?`<div class="pgrid">${fil.map(portCard).join('')}<button class="pcard add" data-a="newPort">${ic('plus',22)}<span>Adicionar material</span></button></div>`:empty('Nenhum material com esses filtros.')):empty('Nenhum material cadastrado. Comece pelo portfólio UGC e pelo media kit.','<button class="btn pri" data-a="newPort">Adicionar material</button>'))+
  `<p class="small muted">“Copiar destaques” monta um texto com os links marcados como destaque, pronto para a primeira mensagem a uma marca.</p>`;
}
/* ================= GERAR IDEIAS ================= */
function genIdeas(){
  const fields=[{k:'tema',l:'Tema ou assunto',ph:'Ex.: rotina de skincare de quem acorda atrasada'},{k:'pilar',l:'Pilar',t:'select',opts:pilares},{k:'objetivo',l:'Objetivo',t:'select',opts:OBJETIVOS},{k:'plataforma',l:'Plataforma',t:'select',opts:POST_P},{k:'formato',l:'Formato',t:'select',opts:POST_F},{k:'qtd',l:'Quantas ideias',t:'number',min:1,max:8,step:1},{k:'info',l:'Informações adicionais',t:'textarea',rows:2},{k:'refs',l:'Referências (se houver)',t:'textarea',rows:2}];
  const note=aiOn()?'As ideias serão geradas agora pela IA configurada, com base no posicionamento da Bia. Não é pesquisa de tendências em tempo real.':'IA não configurada: vou sugerir ideias do banco interno (30 ideias escritas para o posicionamento da Bia), filtradas pelo que você escolher. Não são geradas agora nem baseadas em pesquisa atual. Para usar IA de verdade, configure a chave em Configurações › IA.';
  openForm({title:'Gerar ideias',fields,data:{qtd:aiOn()?4:6,...U('genLast',{})},note,saveLabel:aiOn()?'Gerar com IA':'Buscar no banco interno',onSave:o=>{setU('genLast',{pilar:o.pilar,objetivo:o.objetivo,plataforma:o.plataforma,formato:o.formato},false);setTimeout(()=>aiOn()?gerarIA(o):gerarBanco(o),60)}});
}
async function gerarIA(o){
  const n=Math.min(8,Math.max(1,o.qtd||4));
  const prompt=`Gere ${n} ideias de conteúdo próprio para o perfil da Bia Sobrinho.
Tema: ${o.tema||'livre dentro dos pilares'}
Pilar: ${o.pilar||'qualquer um destes: '+pilares().join('; ')}
Objetivo estratégico: ${o.objetivo||'escolha o mais adequado'}
Plataforma: ${o.plataforma||'Instagram'} · Formato: ${o.formato||'Reels'}
Informações adicionais: ${o.info||'nenhuma'}
Referências: ${o.refs||'nenhuma'}
Regras: linguagem da Bia (adulta, espontânea, divertida, próxima e estratégica; papo de amiga com visão de Administração). Nada de títulos genéricos, frases motivacionais ou tom de aula corporativa. Partir de situações reconhecíveis do cotidiano. Não inventar dados, estudos ou características de produtos.
Responda só com JSON: [{"titulo":"","gancho":"","contexto":"","desenvolvimento":"","cenas":["",""],"cta":"","objetivo":"um destes: ${OBJETIVOS.join(', ')}","objetivoEstrategico":"frase curta","justificativa":""}]`;
  const v=await ai(prompt,{json:true,label:'Gerando ideias'});
  if(!Array.isArray(v)||!v.length){if(v)toast('A IA não devolveu ideias. Tente de novo.');return}
  mostrarIdeias(v.map(x=>({titulo:String(x.titulo||'').slice(0,200),gancho:x.gancho||'',contexto:x.contexto||'',desenvolvimento:x.desenvolvimento||'',cenas:Array.isArray(x.cenas)?x.cenas.map(String):[],cta:x.cta||'',objetivo:OBJETIVOS.includes(x.objetivo)?x.objetivo:(o.objetivo||''),objetivoTxt:x.objetivoEstrategico||'',justificativa:x.justificativa||'',pilar:o.pilar||'',formato:o.formato||'Reels',referencias:o.refs||'',fonte:'ia'})).filter(x=>x.titulo),'Geradas agora pela IA a partir do posicionamento da Bia. Não é pesquisa em tempo real. Revise antes de usar.');
}
function pilarDoBanco(i){const nome=PILARES_DEF[i];return pilares().includes(nome)?nome:(pilares()[i]||nome||'')}
function gerarBanco(o){
  const ja=new Set(list('ideias').map(i=>norm(i.titulo)));
  const toks=norm(o.tema||'').split(/\s+/).filter(w=>w.length>3);
  const sc=BANK.map(b=>{const pil=pilarDoBanco(b.pilar);let s=0;if(o.pilar&&pil===o.pilar)s+=5;if(o.formato&&b.formato===o.formato)s+=2;const txt=norm([b.titulo,b.gancho,b.angulo,b.objetivo,UNIV[b.u]].join(' '));for(const w of toks)if(txt.includes(w))s+=3;if(o.objetivo&&norm(b.objetivo).includes(norm(o.objetivo)))s+=2;return{b,pil,s}})
    .filter(x=>!ja.has(norm(x.b.titulo))).sort((a,b)=>b.s-a.s);
  const n=Math.min(8,Math.max(1,o.qtd||6));
  const pick=sc.slice(0,n);
  if(!pick.length){toast('Todas as ideias do banco interno já estão no seu backlog de ideias.');return}
  mostrarIdeias(pick.map(({b,pil})=>({titulo:b.titulo,gancho:b.gancho,contexto:UNIV[b.u]?`Universo: ${UNIV[b.u]}`:'',desenvolvimento:b.angulo,angulo:b.angulo,cenas:b.cenas||[],cta:b.cta||'',objetivo:o.objetivo||'',objetivoTxt:b.objetivo||'',justificativa:b.meta||'',pilar:pil,formato:POST_F.includes(b.formato)?b.formato:'Reels',universo:UNIV[b.u]||'',fonte:'banco'})),
  `Banco interno: ideias pré-escritas para o posicionamento da Bia, filtradas pelo que você escolheu${sc[0].s===0?' (nenhuma combinou exatamente; mostrando as primeiras disponíveis)':''}. Não foram geradas agora e não vêm de pesquisa em tempo real.`);
}
let geradas=[];
function mostrarIdeias(arr,aviso){
  geradas=arr;
  openModal(`<h2 id="mTitle">${arr.length} ideia${arr.length>1?'s':''}</h2><p class="note">${esc(aviso)}</p><div class="stack-ideas">${arr.map((x,i)=>`<article class="card idea"><span class="selo soft">${esc(x.pilar||'Sem pilar')}</span> <span class="tag">${esc(x.formato)}</span><h3>${esc(x.titulo)}</h3>${x.gancho?`<p class="hook">“${esc(x.gancho)}”</p>`:''}${x.contexto?`<p class="small"><b>Contexto:</b> ${esc(x.contexto)}</p>`:''}${x.desenvolvimento?`<p class="small"><b>Desenvolvimento:</b> ${esc(x.desenvolvimento)}</p>`:''}${x.cenas.length?`<details><summary class="small">Sugestão de cenas (${x.cenas.length})</summary><ol class="small">${x.cenas.map(c=>`<li>${esc(c)}</li>`).join('')}</ol></details>`:''}${x.cta?`<p class="small"><b>CTA:</b> ${esc(x.cta)}</p>`:''}${x.objetivoTxt?`<p class="small"><b>Objetivo estratégico:</b> ${esc(x.objetivoTxt)}</p>`:''}${x.justificativa?`<p class="small"><b>Por que essa abordagem:</b> ${esc(x.justificativa)}</p>`:''}<div class="acts"><button class="btn sm rust" data-a="salvarGerada" data-i="${i}" id="sg${i}">Salvar no backlog</button></div></article>`).join('')}</div><div class="mfoot"><button class="btn ghost" data-close>Fechar</button><button class="btn pri" data-a="salvarGeradas">Salvar todas</button></div>`,{wide:true});
}
function salvarGerada(i){const x=geradas[i];if(!x||x.salva)return;if(list('ideias').some(y=>norm(y.titulo)===norm(x.titulo))){toast('Já existe uma ideia com esse título.');return}x.salva=true;save('ideias',{id:uid(),status:'Nova',...x,salva:undefined});const b=$('sg'+i);if(b){b.disabled=true;b.textContent='Salva'}}

/* ================= CONFIGURAÇÕES ================= */
export function viewConfig(arg){
  const sub=arg||U('cfgSub','dados');
  const tabs=[['dados','Dados e backup'],['pilares','Pilares'],['fluxo','Fluxo dos jobs'],['lembretes','Lembretes'],['ia','IA'],['geral','Preferências']];
  let b='';
  if(sub==='pilares')b=`<section class="panel"><p>Os pilares aparecem no Planner, no banco de ideias e na Performance. Renomear atualiza os registros que usam o nome antigo.</p><ul class="editlist">${pilares().map((p,i)=>`<li><span>${esc(p)}</span><span><button class="btn sm ghost" data-a="renPilar" data-i="${i}">Renomear</button><button class="btn sm ghost icon" data-a="pilarUp" data-i="${i}" aria-label="Subir">${ic('up',16)}</button><button class="btn sm ghost danger" data-a="delPilar" data-i="${i}">Remover</button></span></li>`).join('')}</ul><form class="inlform" id="addPilar"><input id="novoPilar" placeholder="Novo pilar" aria-label="Novo pilar" maxlength="80"><button class="btn pri">Adicionar</button></form></section>`;
  else if(sub==='fluxo')b=`<section class="panel"><p>Desligue as etapas que você não usa. Cada job também pode ter suas próprias etapas (botão “Etapas deste job” na página do job). Jobs que já estão numa etapa desligada continuam nela.</p><ul class="editlist">${D.cfg.fluxo.map((s,i)=>`<li class="${D.cfg.fluxoOff.includes(s)?'off':''}"><label class="chk"><input type="checkbox" data-a="toggleEtapa" data-v="${esc(s)}"${D.cfg.fluxoOff.includes(s)?'':' checked'}> <span>${i+1}. ${esc(s)}</span></label>${FLUXO_JOB.includes(s)?'':`<button class="btn sm ghost danger" data-a="delEtapa" data-i="${i}">Remover</button>`}</li>`).join('')}</ul><form class="inlform" id="addEtapa"><input id="novaEtapa" placeholder="Nova etapa" aria-label="Nova etapa" maxlength="80"><select id="posEtapa" aria-label="Posição">${D.cfg.fluxo.map((s,i)=>`<option value="${i+1}">depois de ${esc(s)}</option>`).join('')}</select><button class="btn pri">Adicionar</button></form></section>`;
  else if(sub==='lembretes'){const L=D.cfg.lemb,perm=pushSuportado()?Notification.permission:'indisponível';
    b=`<section class="panel"><form id="lembForm" class="fgrid">${formHtml([{k:'entregaDias',l:'Entregas: avisar com quantos dias',t:'number',min:0,step:1},{k:'eventoMin',l:'Gravações, reuniões, mentorias: minutos antes',t:'number',min:5,step:5},{k:'postMin',l:'Postagens: minutos antes',t:'number',min:5,step:5},{k:'followDias',l:'Follow-ups: dias antes',t:'number',min:0,step:1},{k:'pagDias',l:'Pagamentos: dias antes do vencimento',t:'number',min:0,step:1}],L,'l_')}<div class="mfoot"><button class="btn pri">Salvar antecedência</button></div></form></section>
    <section class="panel"><h2>Notificações do sistema</h2><p>${esc(pushAviso())}</p><p class="small muted">Situação neste navegador: ${perm==='granted'?'permitidas':perm==='denied'?'bloqueadas (libere nas configurações do navegador)':perm==='default'?'ainda não pedidas':'não suportadas'}. No iPhone, só funcionam com o app instalado na tela de início (iOS 16.4 ou mais recente).</p>
    ${pushSuportado()&&perm!=='denied'?`<button class="btn ${D.cfg.push?'':'pri'}" data-a="togglePush">${D.cfg.push?'Desligar notificações do sistema':'Ligar notificações do sistema'}</button>`:''} ${D.cfg.push&&perm==='granted'?'<button class="btn ghost" data-a="testePush">Enviar teste</button>':''}</section>`}
  else if(sub==='ia')b=`<section class="panel"><h2>Integração com IA (opcional)</h2><p>A IA gera ideias, analisa roteiros e faz a análise estratégica da Performance. Ela usa a API da Anthropic com uma chave sua, que fica salva <b>somente neste aparelho</b> (não vai para o código nem para o backup). O uso é cobrado na sua conta da Anthropic.</p>
    <form id="aiForm" class="fgrid"><label class="fl full"><span>Chave da API</span><input id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-..." value="${esc(D.cfg.aiKey||'')}"></label><label class="fl"><span>Modelo</span><input id="aiModel" value="${esc(D.cfg.aiModel||'claude-opus-5-5')}"></label><div class="mfoot"><button type="button" class="btn ghost danger" data-a="aiClear">Apagar chave</button><button class="btn pri">Salvar</button></div></form>
    <p class="small muted">Situação: ${aiOn()?'configurada. Use “Testar” para conferir.':'não configurada. Sem chave, “Gerar ideias” usa o banco interno e as análises por IA ficam indisponíveis (as análises calculadas continuam funcionando).'}</p>${aiOn()?'<button class="btn" data-a="aiTest">Testar conexão</button>':''}
    <p class="small muted">Como obter: crie uma conta em console.anthropic.com, gere uma chave em API Keys e cole aqui. Qualquer pessoa com acesso a este aparelho e a este navegador pode usar a chave salva.</p></section>`;
  else if(sub==='geral')b=`<section class="panel"><form id="prefForm" class="fgrid">${formHtml([{k:'ini',l:'Disponibilidade: início do dia (hora)',t:'number',min:0,max:23,step:1},{k:'fim',l:'Disponibilidade: fim do dia (hora)',t:'number',min:1,max:24,step:1},{k:'metaSeg',l:'Meta de seguidores',t:'number',min:1,step:1}],{ini:D.cfg.janela[0],fim:D.cfg.janela[1],metaSeg:D.cfg.metaSeg},'p_')}<div class="mfoot"><button class="btn pri">Salvar</button></div></form><p class="small muted">A janela padrão é das 05h às 22h, no horário de Brasília. É usada no cálculo de horas livres do calendário.</p></section>`;
  else{const tot=COLS.reduce((s,c)=>s+list(c).length,0),exN=COLS.reduce((s,c)=>s+list(c).filter(r=>r.exemplo).length,0),ub=D.cfg.ultimoBackup;
    const sc=syncConfigured(),su=syncUser(),ss=syncState();
    b=(sc?(su?`<section class="panel"><h2>Sincronização entre aparelhos</h2><p>Conectado como <b>${esc(su)}</b>. Tudo o que você salva aqui aparece nos outros aparelhos em que você entrar com o mesmo login, em alguns segundos.</p><p class="small ${ss.bad?'late':'muted'}">${esc(ss.msg||'')}</p><div class="vact"><button class="btn pri" data-a="syncNow">Sincronizar agora</button><button class="btn ghost" data-a="syncOut">Sair deste aparelho</button></div><p class="small muted">Sair não apaga nada: os dados continuam neste aparelho, só param de sincronizar. A chave da IA e as notificações continuam sendo deste aparelho.</p></section>`
      :`<section class="panel"><h2>Sincronização entre aparelhos</h2><p>Entre com o login da Bia para ver os mesmos dados no computador e no celular. O que já existe neste aparelho é juntado com a nuvem, sem apagar nada.</p><form id="syncForm" class="fgrid"><label class="fl"><span>E-mail</span><input id="syEmail" type="email" autocomplete="username" required></label><label class="fl"><span>Senha</span><input id="sySenha" type="password" autocomplete="current-password" required></label><div class="mfoot"><button class="btn pri" id="syBtn">Entrar e sincronizar</button></div></form></section>`):'')+
      `<section class="panel"><h2>Onde os dados ficam</h2>${sc&&su?`<p>Os dados ficam salvos <b>neste aparelho</b> e numa cópia na nuvem da Bia (Supabase), protegida pelo login. Sem internet, tudo continua funcionando e sincroniza quando a conexão voltar.</p>`:`<p>Tudo é salvo <b>neste aparelho e neste navegador</b> (banco interno do navegador, com cópia de segurança local). Os dados continuam ao atualizar, fechar e abrir de novo.${sc?' Sem login, outro aparelho não vê nada.':' Não existe servidor nem login: outra pessoa ou outro aparelho não vê nada.'}</p><p><b>Limitação real:</b> limpar os dados do navegador, trocar de aparelho ou usar outro navegador começa vazio. Por isso, faça backup com frequência.</p>`}<p class="small muted">${tot} registros salvos${exN?` · ${exN} de exemplo`:''} · ${ub?`último backup em ${new Date(ub).toLocaleString('pt-BR')}`:'nenhum backup feito ainda'}.</p></section>
    <section class="panel"><h2>Backup</h2><div class="vact"><button class="btn pri" data-a="exportAll">Exportar backup (.json)</button><label class="btn">Importar backup<input type="file" accept=".json,application/json" id="impFile" hidden></label></div><p class="small muted">Importar junta o arquivo com o que já existe (o registro mais recente vence). A chave da IA nunca vai no arquivo. Também aceita backups do UGCControl antigo.</p></section>
    <section class="panel"><h2>Dados de exemplo</h2><p>Carrega um conjunto pequeno de registros marcados como “Exemplo” para conhecer o sistema. Eles entram nos indicadores enquanto existirem.</p><div class="vact"><button class="btn" data-a="loadEx">Carregar exemplos</button>${exN?`<button class="btn rust" data-a="rmEx">Remover os ${exN} exemplos</button>`:''}</div></section>
    <section class="panel"><h2>Apagar tudo</h2><p>${sc&&su?'Remove todos os registros deste aparelho e da nuvem (some também nos outros aparelhos).':'Remove todos os registros deste aparelho.'} Faça um backup antes.</p><button class="btn ghost danger" data-a="clearAll">Apagar todos os dados</button></section>`}
  return head('Configurações','Dados, preferências e parâmetros.')+`<div class="tabs">${tabs.map(([v,l])=>`<button data-a="cfgTab" data-v="${v}" aria-selected="${sub===v}">${l}</button>`).join('')}</div>`+b;
}
export function bindConfig(){
  const sf=$('syncForm');if(sf)sf.onsubmit=async e=>{e.preventDefault();const bt=$('syBtn');bt.disabled=true;bt.textContent='Entrando…';
    try{const em=await login($('syEmail').value.trim(),$('sySenha').value);toast(`Conectado como ${em}. Dados sincronizados.`);rerender()}
    catch(err){toast(err.message||'Não consegui entrar.');bt.disabled=false;bt.textContent='Entrar e sincronizar'}};
  const ap=$('addPilar');if(ap)ap.onsubmit=e=>{e.preventDefault();const v=$('novoPilar').value.trim();if(!v)return;if(pilares().some(p=>norm(p)===norm(v))){toast('Esse pilar já existe.');return}setCfg({pilares:[...pilares(),v]});toast('Pilar adicionado.')};
  const ae=$('addEtapa');if(ae)ae.onsubmit=e=>{e.preventDefault();const v=$('novaEtapa').value.trim();if(!v)return;if(D.cfg.fluxo.some(s=>norm(s)===norm(v))){toast('Essa etapa já existe.');return}const fl=D.cfg.fluxo.slice();fl.splice(+$('posEtapa').value,0,v);setCfg({fluxo:fl});toast('Etapa adicionada.')};
  const lf=$('lembForm');if(lf)lf.onsubmit=e=>{e.preventDefault();const f=['entregaDias','eventoMin','postMin','followDias','pagDias'].map(k=>({k,l:k,t:'number',min:0}));const{o,errs}=readFields(f,'l_');if(errs.length){toast(errs.join(' '));return}const L={...D.cfg.lemb};for(const k in o)if(o[k]!=null)L[k]=o[k];setCfg({lemb:L});toast('Antecedência salva.')};
  const af=$('aiForm');if(af)af.onsubmit=e=>{e.preventDefault();const k=$('aiKey').value.trim();if(k&&!k.startsWith('sk-')){toast('A chave da Anthropic começa com “sk-”.');return}setCfg({aiKey:k,aiModel:$('aiModel').value.trim()||'claude-opus-5-5'});toast(k?'Chave salva neste aparelho.':'Chave removida.')};
  const pf=$('prefForm');if(pf)pf.onsubmit=e=>{e.preventDefault();const{o}=readFields([{k:'ini',t:'number'},{k:'fim',t:'number'},{k:'metaSeg',t:'number'}],'p_');if(o.ini==null||o.fim==null||o.ini<0||o.fim>24||o.fim<=o.ini){toast('Horários inválidos: o fim precisa ser depois do início.');return}if(!(o.metaSeg>0)){toast('Informe uma meta válida.');return}setCfg({janela:[o.ini,o.fim],metaSeg:o.metaSeg});toast('Preferências salvas.')};
  const fi=$('impFile');if(fi)fi.onchange=async()=>{const f=fi.files[0];if(!f)return;let obj;try{obj=JSON.parse(await f.text())}catch(e){toast('Arquivo inválido: não é um backup em JSON.');return}
    confirmBox('Importar backup',`Juntar o conteúdo de “${f.name}” com os dados atuais? Registros iguais ficam com a versão mais recente.`,'Importar',()=>{try{const before=importJSON(obj,false);toast('Backup importado.',()=>restoreSnap(before))}catch(e){toast('Não consegui importar: '+(e.message||'formato não reconhecido'))}},false);fi.value=''};
}

/* ================= DADOS DE EXEMPLO ================= */
function carregarExemplos(){
  if(COLS.some(c=>list(c).some(r=>r.exemplo))){toast('Os exemplos já estão carregados.');return}
  const t=today(),d=n=>addDays(t,n),X={exemplo:true};
  const e1={id:uid(),nome:'Marca Exemplo Skincare',segmento:'Beleza',contato:'Contato exemplo',pStatus:'Job fechado',primeiraAbordagem:d(-20),canal:'Instagram (DM)',...X};
  const e2={id:uid(),nome:'Marca Exemplo Casa',segmento:'Casa e decoração',contato:'Contato exemplo',pStatus:'Aguardando resposta',primeiraAbordagem:d(-3),canal:'E-mail',valorPotencial:1500,...X};
  save('empresas',e1,'Exemplo criado');save('empresas',e2,'Exemplo criado');
  const j1=save('jobs',{id:uid(),empresaId:e1.id,campanha:'Campanha exemplo · rotina noturna',produto:'Sérum (exemplo)',dataFechamento:d(-10),valor:1800,qtdEntregas:2,formatos:['Reels','Stories (sequência)'],plataformas:['Instagram'],prazoEntrega:d(5),prazoAprovacao:d(2),prazoPagamento:d(30),status:'Criação do roteiro',...X},'Exemplo criado');
  save('entregas',{id:uid(),jobId:j1.id,nome:'Reels 1 · rotina noturna',formato:'Reels',qtd:1,dataPrevista:d(2),status:'Roteiro em criação',...X},'Exemplo criado');
  save('entregas',{id:uid(),jobId:j1.id,nome:'Stories · sequência de uso',formato:'Stories (sequência)',qtd:5,dataPrevista:d(5),status:'Aguardando briefing',...X},'Exemplo criado');
  save('contatos',{id:uid(),empresaId:e2.id,data:d(-3),canal:'E-mail',mensagem:'Primeiro contato com portfólio (exemplo).',resposta:'',proximaAcao:'Mandar follow-up leve',followup:d(1),...X});
  save('atividades',{id:uid(),titulo:'Gravação exemplo',tipo:'Gravação',date:d(1),inicio:'09:00',fim:'11:30',...X});
  save('atividades',{id:uid(),titulo:'Reunião exemplo',tipo:'Reunião',date:d(1),inicio:'10:30',fim:'11:00',...X});
  save('posts',{id:uid(),titulo:'Postagem exemplo · bastidor de um job',pilar:pilares()[3]||pilares()[0],objetivo:'Atrair empresas (clientes)',plataforma:'Instagram',formato:'Reels',date:d(3),hora:'19:00',status:'Planejado',...X});
  const b=BANK[1];save('ideias',{id:uid(),titulo:b.titulo,gancho:b.gancho,pilar:pilarDoBanco(b.pilar),formato:POST_F.includes(b.formato)?b.formato:'Reels',angulo:b.angulo,cenas:b.cenas,cta:b.cta,status:'Selecionada',date:d(4),fonte:'banco',...X});
  save('publicacoes',{id:uid(),nome:'Publicação exemplo',plataforma:'Instagram',date:d(-9),formato:'Reels',pilar:pilares()[0],objetivo:'Posicionamento',duracao:30,medicoes:[{id:uid(),momento:'24 horas',data:d(-8),views:1200,alcance:1000,curtidas:80,comentarios:6,compart:9,salvos:15,visitas:22,registrado:Date.now()},{id:uid(),momento:'7 dias',data:d(-2),views:2600,alcance:2100,curtidas:150,comentarios:11,compart:20,salvos:34,visitas:41,registrado:Date.now()}],...X},'Exemplo criado');
  save('portfolio',{id:uid(),nome:'Portfólio UGC (exemplo, sem link)',categoria:'Portfólio UGC',descricao:'Substitua pelo link real do seu portfólio.',destaque:true,ordem:1,...X});
  toast('Exemplos carregados. Todos aparecem com a etiqueta “Exemplo”.');
}
function removerExemplos(){
  confirmBox('Remover exemplos','Apagar todos os registros marcados como Exemplo? Seus registros reais não são afetados.','Remover',()=>{bulk(()=>{for(const c of COLS)for(const r of list(c))if(r.exemplo)delete D[c][r.id]});toast('Exemplos removidos.')});
}

/* ================= AÇÕES ================= */
Object.assign(A,{
  syncNow:async()=>{await syncNow();const x=syncState();toast(x.msg||'Sincronizado.');rerender()},
  syncOut:()=>confirmBox('Sair deste aparelho','Os dados continuam aqui, mas param de sincronizar com os outros aparelhos até você entrar de novo.','Sair',async()=>{await logout();toast('Você saiu. Os dados continuam neste aparelho.');rerender()},false),
  genIdeas,salvarGerada:el=>salvarGerada(+el.dataset.i),salvarGeradas:()=>{geradas.forEach((x,i)=>salvarGerada(i));toast('Ideias salvas no banco.')},
  dispensar:el=>{setCfg({vistos:[...(D.cfg.vistos||[]),el.dataset.k].slice(-300)});toast('Alerta dispensado. Volta se a data ou o status mudar.')},
  limparVistos:()=>{setCfg({vistos:[]})},
  openRot:el=>go('roteiro',el.dataset.id),
  sino:abrirSino,
  newPort:()=>editPort(),editPort:el=>editPort(el.dataset.id),portUp:el=>moverPort(el.dataset.id,-1),portDown:el=>moverPort(el.dataset.id,1),
  copyPort:el=>copyText(get('portfolio',el.dataset.id).link),
  copyDest:()=>copyText(list('portfolio').filter(p=>p.destaque&&p.link).sort((a,b)=>(a.ordem||0)-(b.ordem||0)).map(p=>`${p.nome}: ${p.link}`).join('\n')),
  cfgTab:el=>{setU('cfgSub',el.dataset.v,false);go('config',el.dataset.v)},
  renPilar:el=>{const i=+el.dataset.i,old=pilares()[i];openForm({title:'Renomear pilar',fields:[{k:'nome',l:'Nome',req:true}],data:{nome:old},onSave:o=>{const v=o.nome.trim();if(pilares().some((p,j)=>j!==i&&norm(p)===norm(v)))return'Já existe um pilar com esse nome.';
    bulk(()=>{D.cfg.pilares=pilares().map((p,j)=>j===i?v:p);for(const c of['posts','ideias','publicacoes'])for(const r of list(c))if(r.pilar===old)D[c][r.id]={...r,pilar:v,upd:Date.now()}});toast('Pilar renomeado.')}})},
  pilarUp:el=>{const i=+el.dataset.i;if(i<1)return;const p=pilares().slice();[p[i-1],p[i]]=[p[i],p[i-1]];setCfg({pilares:p})},
  delPilar:el=>{const i=+el.dataset.i,p=pilares()[i];const usados=['posts','ideias','publicacoes'].reduce((s,c)=>s+list(c).filter(r=>r.pilar===p).length,0);
    confirmBox('Remover pilar',`Remover “${p}”?${usados?` ${usados} registro(s) continuam com esse nome, mas ele some das opções.`:''}`,'Remover',()=>setCfg({pilares:pilares().filter((_,j)=>j!==i)}))},
  toggleEtapa:el=>{const s=el.dataset.v,off=D.cfg.fluxoOff.includes(s)?D.cfg.fluxoOff.filter(x=>x!==s):[...D.cfg.fluxoOff,s];setCfg({fluxoOff:off})},
  delEtapa:el=>{const s=D.cfg.fluxo[+el.dataset.i];if(list('jobs').some(j=>j.status===s)){toast('Há jobs nessa etapa. Mude o status deles antes de remover.');return}confirmBox('Remover etapa',`Remover “${s}” do fluxo?`,'Remover',()=>setCfg({fluxo:D.cfg.fluxo.filter(x=>x!==s),fluxoOff:D.cfg.fluxoOff.filter(x=>x!==s)}))},
  togglePush:async()=>{if(D.cfg.push){setCfg({push:false});toast('Notificações do sistema desligadas.');return}
    let p=Notification.permission;if(p==='default'){try{p=await Notification.requestPermission()}catch(e){p='denied'}}
    if(p==='granted'){setCfg({push:true});toast('Notificações ligadas enquanto o app estiver aberto.');checarPush()}else{rerender();toast('O navegador não autorizou. Os lembretes continuam no sino.')}},
  testePush:()=>{const o={body:'Se você está vendo isso, as notificações funcionam neste aparelho.',icon:'icon-192.png'};navigator.serviceWorker?.getRegistration().then(r=>r?r.showNotification('Teste · UGC Management',o):new Notification('Teste · UGC Management',o)).catch(()=>toast('O navegador recusou a notificação.'))},
  aiClear:()=>{setCfg({aiKey:''});toast('Chave apagada deste aparelho.')},
  aiTest:async()=>{const r=await ai('Responda apenas: ok',{label:'Testando conexão'});if(r)toast('Conexão com a IA funcionando.')},
  exportAll:()=>{const o=exportJSON();o.dados.cfg={...o.dados.cfg,aiKey:''};download(`ugc-management-backup-${today()}.json`,JSON.stringify(o,null,1));setCfg({ultimoBackup:Date.now()});toast('Backup baixado. Guarde em um lugar seguro (Drive, e-mail).')},
  loadEx:()=>{carregarExemplos();if(R.route==='config')rerender()},rmEx:removerExemplos,
  clearAll:()=>confirmBox('Apagar todos os dados','Isso remove todos os registros deste aparelho e não pode ser desfeito. Fez backup?','Apagar tudo',()=>{clearAll();toast('Todos os dados foram apagados.')}),
});
