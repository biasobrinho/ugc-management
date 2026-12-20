/* jobs.js — Empresas, Jobs, Entregas e Financeiro */
import {D,list,get,save,remove,restore,uid,esc,br,brShort,money,today,isKey,norm,monthKey,monthLabel,addDays,
 FLUXO_JOB,ENT_ST,ENT_FMT,PLATS,FIN_ST,PROSP_ST,CANAIS,empNome,jobNome,jobAtivo,entAberta,finStatus,finAberto,entPrazo,dueInfo,daysBetween,MES,pl} from './core.js';
import {openForm,openModal,closeModal,confirmBox,toast,tag,ex,empty,linkOut,stat,bars,histHtml,ic,download,DROP,$} from './ui.js';
import {A,R,go,U,setU,rerender} from './nav.js';

/* ---------- campos ---------- */
export const empresaFields=()=>[
 {k:'nome',l:'Nome da empresa',req:true},{k:'segmento',l:'Segmento'},
 {k:'site',l:'Site',t:'url',ph:'https://'},{k:'instagram',l:'Instagram',ph:'@perfil'},
 {k:'contato',l:'Contato responsável'},{k:'email',l:'E-mail',t:'email'},{k:'telefone',l:'Telefone',t:'tel'},
 {k:'obs',l:'Observações',t:'textarea'}];
export const prospFields=()=>[
 {t:'section',l:'Prospecção'},
 {k:'pStatus',l:'Status de prospecção',t:'select',opts:PROSP_ST,blank:'Não está em prospecção'},
 {k:'responsavel',l:'Responsável pelo contato'},{k:'primeiraAbordagem',l:'Data da primeira abordagem',t:'date'},
 {k:'canal',l:'Canal de contato',t:'select',opts:CANAIS},{k:'tipoProposta',l:'Tipo de proposta',ph:'Ex.: pacote de 3 Reels'},
 {k:'valorPotencial',l:'Valor potencial (R$)',t:'money'}];
const empOpts=()=>list('empresas').sort((a,b)=>a.nome.localeCompare(b.nome)).map(e=>[e.id,e.nome]);
export const jobFields=()=>[
 {t:'section',l:'Informações comerciais'},
 {k:'empresaId',l:'Empresa',t:'select',opts:empOpts,req:true},{k:'campanha',l:'Nome da campanha',req:true},
 {k:'produto',l:'Produto ou serviço'},{k:'dataFechamento',l:'Data de fechamento',t:'date'},
 {k:'descricao',l:'Descrição do projeto',t:'textarea'},
 {k:'valor',l:'Valor contratado (R$)',t:'money',hint:'Gera automaticamente o registro no Financeiro'},{k:'qtdEntregas',l:'Quantidade de entregas',t:'number',min:0,step:1},
 {k:'formatos',l:'Formatos contratados',t:'multi',opts:ENT_FMT},{k:'plataformas',l:'Plataformas',t:'multi',opts:PLATS},
 {t:'section',l:'Datas e prazos'},
 {k:'prazoEntrega',l:'Prazo de entrega',t:'date'},{k:'prazoAprovacao',l:'Prazo de aprovação',t:'date'},
 {k:'prazoPublicacao',l:'Prazo de publicação',t:'date'},{k:'prazoPagamento',l:'Previsão de pagamento',t:'date'},
 {t:'section',l:'Direitos e contrato'},
 {k:'direitosUso',l:'Direitos de uso de imagem',ph:'Ex.: orgânico 6 meses'},{k:'prazoAds',l:'Prazo de uso em anúncios',ph:'Ex.: 3 meses'},
 {k:'exclusividade',l:'Exclusividade contratual',ph:'Ex.: 30 dias no segmento'},{k:'linkContrato',l:'Link do contrato',t:'url',ph:'https://'},
 {k:'linkBriefing',l:'Link do briefing',t:'url',ph:'https://'},{k:'obs',l:'Observações',t:'textarea'}];
export const entregaFields=()=>[
 {k:'nome',l:'Nome da entrega',req:true,ph:'Ex.: Reels 1 · rotina noturna'},{k:'formato',l:'Formato',t:'select',opts:ENT_FMT,blank:false},
 {k:'qtd',l:'Quantidade',t:'number',min:1,step:1},{k:'dataPrevista',l:'Data prevista',t:'date',req:true},
 {k:'inicio',l:'Horário (opcional)',t:'time',hint:'Só ocupa a agenda com horário'},{k:'fim',l:'Término',t:'time',hint:'Vazio: 1h'},
 {k:'status',l:'Status',t:'select',opts:ENT_ST,blank:false},{k:'link',l:'Link do arquivo',t:'url',ph:'https://'},
 {k:'dataEnvio',l:'Data de envio',t:'date'},{k:'dataAprovacao',l:'Data de aprovação',t:'date'},{k:'obs',l:'Observações',t:'textarea'}];
export const receitaFields=()=>[
 {k:'jobId',l:'Job',t:'select',opts:()=>list('jobs').map(j=>[j.id,jobNome(j.id)]),req:true},
 {k:'valor',l:'Valor contratado (R$)',t:'money',req:true},{k:'tipo',l:'Tipo de entrega',ph:'Ex.: Reels'},
 {k:'status',l:'Status',t:'select',opts:FIN_ST,blank:false},{k:'dataPrevista',l:'Data prevista de pagamento',t:'date'},
 {k:'dataRecebimento',l:'Data do recebimento',t:'date'},{k:'nf',l:'Número da NF'},{k:'valorFaturado',l:'Valor faturado (R$)',t:'money'},
 {k:'obs',l:'Observações',t:'textarea'}];

/* ---------- ações de cadastro ---------- */
export function editEmpresa(id,pre={}){
  const e=id?get('empresas',id):{...pre};
  openForm({title:id?'Editar empresa':'Nova empresa',fields:[...empresaFields(),...prospFields()],data:e,
    onSave:o=>{
      const dup=list('empresas').find(x=>x.id!==id&&norm(x.nome)===norm(o.nome));
      if(dup)return`Já existe uma empresa chamada “${dup.nome}”.`;
      const rec={...(e||{}),...o,id:id||uid()};
      const msg=!id?'Empresa cadastrada':e.pStatus!==o.pStatus&&o.pStatus?`Prospecção: ${o.pStatus}`:null;
      save('empresas',rec,msg);toast(id?'Empresa atualizada.':'Empresa cadastrada.');if(pre.after)pre.after(rec);
    },
    onDelete:id?()=>delEmpresa(id):null});
}
function delEmpresa(id){
  const jobs=list('jobs').filter(j=>j.empresaId===id);
  if(jobs.length){toast(`Essa empresa tem ${jobs.length} job(s). Exclua ou mova os jobs antes.`);return}
  confirmBox('Excluir empresa?','O histórico de contatos dela também será excluído.','Excluir',()=>{
    const e=remove('empresas',id);const cs=list('contatos').filter(c=>c.empresaId===id);cs.forEach(c=>remove('contatos',c.id));
    toast('Empresa excluída.',()=>{restore('empresas',e);cs.forEach(c=>restore('contatos',c))});if(R.route==='empresa')go('abordagem');
  });
}
export function editJob(id,pre={}){
  if(!list('empresas').length&&!pre.empresaId){toast('Cadastre uma empresa primeiro.');editEmpresa(null,{after:e=>editJob(null,{empresaId:e.id})});return}
  const j=id?get('jobs',id):{status:'Aguardando briefing',qtdEntregas:1,formatos:[],plataformas:[],...pre};
  openForm({title:id?'Editar job':'Novo job',fields:jobFields(),data:j,wide:true,
    onSave:o=>{
      const dup=list('jobs').find(x=>x.id!==id&&x.empresaId===o.empresaId&&norm(x.campanha)===norm(o.campanha));
      if(dup)return'Já existe um job com essa campanha para essa empresa.';
      if(o.valor!=null&&o.valor<0)return'O valor contratado não pode ser negativo.';
      const rec={...j,...o,id:id||uid()};
      save('jobs',rec,id?'Dados do job editados':'Job criado');toast(id?'Job atualizado.':'Job criado.');
      if(!id)go('job',rec.id);
    },
    onDelete:id?()=>delJob(id):null});
}
function delJob(id){
  const ents=list('entregas').filter(e=>e.jobId===id),recs=list('receitas').filter(r=>r.jobId===id);
  const rots=list('roteiros').filter(r=>r.jobId===id),bfs=list('briefings').filter(b=>b.jobId===id);
  confirmBox('Excluir job?',`Também serão excluídos: ${ents.length} entrega(s) e ${recs.length} registro(s) financeiro(s). Roteiros (${rots.length}) e briefings (${bfs.length}) ficam, sem vínculo.`,'Excluir',()=>{
    const j=remove('jobs',id);ents.forEach(e=>remove('entregas',e.id));recs.forEach(r=>remove('receitas',r.id));
    rots.forEach(r=>save('roteiros',{...r,jobId:''}));bfs.forEach(b=>save('briefings',{...b,jobId:''}));
    toast('Job excluído.',()=>{restore('jobs',j);ents.forEach(e=>restore('entregas',e));recs.forEach(r=>restore('receitas',r));rots.forEach(r=>save('roteiros',r));bfs.forEach(b=>save('briefings',b))});
    if(R.route==='job')go('jobs');
  });
}
export function editEntrega(id,jobId){
  const e=id?get('entregas',id):{jobId,formato:(get('jobs',jobId)?.formatos||[])[0]||'Reels',qtd:1,status:'Aguardando briefing',dataPrevista:get('jobs',jobId)?.prazoEntrega||''};
  openForm({title:id?'Editar entrega':'Nova entrega',fields:entregaFields(),data:e,note:jobNome(e.jobId),
    onSave:o=>{
      if(o.fim&&!o.inicio)return'Informe o horário de início junto com o término.';
      if(o.inicio&&o.fim&&o.fim<=o.inicio)return'O término precisa ser depois do início.';
      const rec=autoDatas({...e,...o,id:id||uid()},e.status);
      save('entregas',rec,!id?'Entrega criada':e.status!==o.status?`Status: ${o.status}`:'Entrega editada');toast('Entrega salva.');
    },
    onDelete:id?()=>{const r=remove('entregas',id);toast('Entrega excluída.',()=>restore('entregas',r))}:null});
}
function autoDatas(e,prev){
  if(e.status!==prev){if(e.status==='Enviado para aprovação'&&!e.dataEnvio)e.dataEnvio=today();if(['Aprovado','Entregue'].includes(e.status)&&!e.dataAprovacao)e.dataAprovacao=today();if(e.status==='Entregue'&&!e.dataEnvio)e.dataEnvio=today()}
  return e;
}
export function setEntStatus(id,st){const e=get('entregas',id);if(!e||e.status===st)return;save('entregas',autoDatas({...e,status:st},e.status),`Status: ${st}`);toast(`Entrega: ${st}.`)}
export function setJobStatus(id,st){const j=get('jobs',id);if(!j||j.status===st)return;save('jobs',{...j,status:st},`Status do job: ${st}`);toast(`Job: ${st}.`)}
export function editReceita(id,pre={}){
  const r=id?get('receitas',id):{status:'A faturar',...pre};
  if(!id&&pre.jobId&&r.valor==null){const j=get('jobs',pre.jobId);r.empresaId=j?.empresaId}
  openForm({title:id?'Editar registro financeiro':'Novo registro financeiro',fields:receitaFields(),data:r,
    note:'Cada registro pertence a um job. Use mais de um registro para pagamentos em parcelas.',
    onSave:o=>{
      if(o.valor!=null&&o.valor<0)return'Valor inválido.';
      if(o.status==='Pago'&&!o.dataRecebimento)o.dataRecebimento=today();
      if(['NF emitida','Aguardando pagamento','Pagamento previsto','Pago'].includes(o.status)&&!o.nf)return'Informe o número da NF para esse status (ou use “NF pendente”).';
      const j=get('jobs',o.jobId);
      save('receitas',{...r,...o,empresaId:j?.empresaId||'',id:id||uid()},id&&r.status!==o.status?`Status: ${o.status}`:null);toast('Registro financeiro salvo.');
    },
    onDelete:id?()=>{const x=remove('receitas',id);toast('Registro excluído.',()=>restore('receitas',x))}:null});
}

/* ---------- JOBS: lista ---------- */
const stOpts=(cur,arr)=>arr.map(s=>`<option${s===cur?' selected':''}>${esc(s)}</option>`).join('');
const fluxoAtivo=()=>D.cfg.fluxo.filter(s=>!D.cfg.fluxoOff.includes(s));
const etapasJob=j=>(j.etapas&&j.etapas.length?j.etapas:fluxoAtivo());
function jobPrazo(j){const ents=list('entregas').filter(e=>e.jobId===j.id&&entAberta(e)).map(entPrazo).filter(isKey).sort();return ents[0]||j.prazoEntrega||''}
function filterJobs(){
  const f=U('jobsF',{}),q=norm(f.q);let js=list('jobs');
  if(f.emp)js=js.filter(j=>j.empresaId===f.emp);
  if(f.st)js=js.filter(j=>j.status===f.st);
  if(f.ativo==='ativos')js=js.filter(jobAtivo);else if(f.ativo==='concluidos')js=js.filter(j=>!jobAtivo(j));
  const t=today();
  if(f.prazo==='atrasado')js=js.filter(j=>{const p=jobPrazo(j);return isKey(p)&&p<t&&jobAtivo(j)});
  if(f.prazo==='7')js=js.filter(j=>{const p=jobPrazo(j);return isKey(p)&&p>=t&&p<=addDays(t,7)});
  if(f.prazo==='sem')js=js.filter(j=>!isKey(jobPrazo(j)));
  if(f.de)js=js.filter(j=>(j.dataFechamento||j.prazoEntrega||'')>=f.de);
  if(f.ate)js=js.filter(j=>(j.dataFechamento||j.prazoEntrega||'')<=f.ate);
  if(q)js=js.filter(j=>norm(`${empNome(j.empresaId)} ${j.campanha} ${j.produto} ${j.descricao}`).includes(q));
  return js.sort((a,b)=>(jobPrazo(a)||'9999').localeCompare(jobPrazo(b)||'9999'));
}
export function viewJobs(){
  const sub=U('jobsSub','jobs');
  const tabs=`<div class="tabs" role="tablist"><button data-a="setU" data-k="jobsSub" data-v="jobs" aria-selected="${sub==='jobs'}">Jobs</button><button data-a="setU" data-k="jobsSub" data-v="empresas" aria-selected="${sub==='empresas'}">Empresas e clientes</button></div>`;
  if(sub==='empresas')return head('Jobs e entregas','Empresas cadastradas e o histórico de cada relacionamento.',`<button class="btn pri" data-a="newEmpresa">${ic('plus',18)} Nova empresa</button>`)+tabs+viewEmpresas();
  const f=U('jobsF',{}),mode=(m=>['quadro','tabela'].includes(m)?m:'quadro')(U('jobsMode','quadro')),js=filterJobs();
  const filt=`<div class="filters">
  <input type="search" placeholder="Buscar job, empresa, produto" value="${esc(f.q||'')}" data-f="jobsF.q" aria-label="Buscar jobs">
  <select data-f="jobsF.emp" aria-label="Empresa"><option value="">Todas as empresas</option>${list('empresas').sort((a,b)=>a.nome.localeCompare(b.nome)).map(e=>`<option value="${e.id}"${f.emp===e.id?' selected':''}>${esc(e.nome)}</option>`).join('')}</select>
  <select data-f="jobsF.st" aria-label="Status"><option value="">Todos os status</option>${stOpts(f.st,D.cfg.fluxo)}</select>
  <select data-f="jobsF.ativo" aria-label="Situação"><option value="">Ativos e concluídos</option><option value="ativos"${f.ativo==='ativos'?' selected':''}>Só ativos</option><option value="concluidos"${f.ativo==='concluidos'?' selected':''}>Só concluídos</option></select>
  <select data-f="jobsF.prazo" aria-label="Prazo"><option value="">Qualquer prazo</option><option value="atrasado"${f.prazo==='atrasado'?' selected':''}>Atrasados</option><option value="7"${f.prazo==='7'?' selected':''}>Próximos 7 dias</option><option value="sem"${f.prazo==='sem'?' selected':''}>Sem prazo</option></select>
  <details class="more"${f.de||f.ate?' open':''}><summary>Período</summary><label class="inl">De <input type="date" value="${esc(f.de||'')}" data-f="jobsF.de"></label><label class="inl">Até <input type="date" value="${esc(f.ate||'')}" data-f="jobsF.ate"></label></details>
  </div>`;
  const modes=`<div class="seg">${[['quadro','Quadro'],['tabela','Lista']].map(([v,l])=>`<button data-a="setU" data-k="jobsMode" data-v="${v}" aria-pressed="${mode===v}">${l}</button>`).join('')}</div>`;
  let body;
  if(!list('jobs').length)body=empty('Nenhum job cadastrado ainda. Cadastre a empresa e o job para acompanhar briefing, produção, entregas e pagamento.',`<button class="btn pri" data-a="newJob">Criar primeiro job</button>`);
  else if(!js.length)body=empty('Nenhum job com esses filtros.','<button class="btn" data-a="clearJobsF">Limpar filtros</button>');
  else if(mode==='quadro'){
    body=`<div class="kanban k6">${FASES.map((fs,i)=>{const cj=js.filter(j=>faseJob(j.status)===fs[0]);return`<section class="kcol f${i+1}" data-drop="jobFase" data-v="${esc(fs[0])}"><h3>${esc(fs[0])} <span class="muted">${cj.length}</span></h3>${cj.map(jobCard).join('')||'<p class="empty-col">Vazio</p>'}</section>`}).join('')}</div><p class="small muted hint">Arraste para mudar de fase. No celular, segure antes de arrastar.</p>`;
  }
  else body=`<div class="scroll"><table class="tbl stack"><thead><tr><th>Empresa · campanha</th><th>Status</th><th>Próximo prazo</th><th>Entregas</th><th>Valor</th></tr></thead><tbody>${js.map(j=>{const p=jobPrazo(j),d=dueInfo(p),es=list('entregas').filter(e=>e.jobId===j.id);return`<tr class="click" data-a="openJob" data-id="${j.id}"><td><b>${esc(empNome(j.empresaId))}</b> · ${esc(j.campanha)}${ex(j)}</td><td>${esc(j.status)}</td><td>${br(p)} ${isKey(p)&&jobAtivo(j)?tag(d.t,d.cls):''}</td><td>${es.filter(e=>e.status==='Entregue').length}/${es.length||j.qtdEntregas||0}</td><td>${money(j.valor)}</td></tr>`}).join('')}</tbody></table></div>`;
  return head('Jobs e entregas',`${pl(list('jobs').filter(jobAtivo).length,'job ativo','jobs ativos')} · ${pl(list('entregas').filter(entAberta).length,'entrega em aberto','entregas em aberto')}`,`<button class="btn" data-a="newEmpresa">Nova empresa</button><button class="btn pri" data-a="newJob">${ic('plus',18)} Novo job</button>`)+tabs+`<div class="toolbar">${filt}${modes}</div>`+body;
}
/* Fases do quadro: agrupam as etapas do fluxo de trabalho */
export const FASES=[['Planejamento',['Aguardando briefing','Briefing recebido','Análise do briefing']],['Roteiro',['Criação do roteiro','Roteiro em validação interna','Roteiro enviado para aprovação','Aguardando aprovação do roteiro','Ajustes no roteiro','Roteiro aprovado']],['Produção',['Produção do conteúdo','Edição do conteúdo']],['Aprovação',['Conteúdo enviado para aprovação','Aguardando aprovação do conteúdo','Ajustes solicitados','Conteúdo aprovado']],['Entregue · a receber',['Entregue','NF pendente','NF emitida','Pagamento previsto','Pagamento pendente']],['Concluído',['Pago','Concluído']]];
export function faseJob(st){const f=FASES.find(x=>x[1].includes(st));if(f)return f[0];const i=D.cfg.fluxo.indexOf(st);if(i<0)return'Planejamento';for(let k=i;k>=0;k--){const g=FASES.find(x=>x[1].includes(D.cfg.fluxo[k]));if(g)return g[0]}return'Planejamento'}
function jobCard(j){
  const p=jobPrazo(j),d=dueInfo(p),es=list('entregas').filter(e=>e.jobId===j.id);
  return`<article class="card job" data-a="openJob" data-id="${j.id}" data-drag="${j.id}" tabindex="0">${ex(j)}<h3>${esc(empNome(j.empresaId))}</h3><p class="ttl">${esc(j.campanha)}</p>
  <p class="meta">${es.filter(e=>e.status==='Entregue').length}/${es.length} entregas · ${money(j.valor)}</p>
  <p class="meta">${isKey(p)?'Prazo '+br(p):'Sem prazo'} ${isKey(p)&&jobAtivo(j)?tag(d.t,d.cls):''}</p>
  <select class="st" data-a="jobSt" data-id="${j.id}" aria-label="Status do job">${stOpts(j.status,etapasJob(j).includes(j.status)?etapasJob(j):[j.status,...etapasJob(j)])}</select></article>`;
}
const TTL={'Visão geral':['visão','geral'],'Pauta de hoje':['pauta','de hoje'],'Novo post':['novo','post'],'Jobs e entregas':['jobs','e entregas'],'Calendário':['calendário',''],'Abordagem':['abordagem',''],'Planner de conteúdo':['planner','de conteúdo'],'Criação':['criação',''],'Performance':['suas','redes'],'Suas redes':['suas','redes'],'Financeiro':['financeiro',''],'Portfólio e links':['portfólio','e links'],'Configurações':['configurações','']};
const STK='<svg class="stk s1" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2l4.5 12.5L37 20l-12.5 4.5L20 38l-4.5-13.5L3 20l12.5-5.5z" fill="#fff" stroke="#3A1F2D" stroke-width="1.5"/></svg><svg class="stk s2" viewBox="0 0 60 40" aria-hidden="true"><path d="M30 20C20 4 6 6 6 16s14 12 24 4c10 8 24 6 24-4S40 4 30 20z" fill="#B8502F" stroke="#3A1F2D" stroke-width="1.5"/><path d="M30 20l-8 18M30 20l8 18" stroke="#B8502F" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="20" r="4" fill="#3A1F2D"/></svg><svg class="stk s3" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4l3 13 13 3-13 3-3 13-3-13-13-3 13-3z" fill="#F6D9A8" stroke="#3A1F2D" stroke-width="1.5"/></svg>';
/* cabeçalho no padrão da central: toldo listrado com etiqueta de papel; html pronto em o.html (já escapado) */
export function head(t,sub,act='',o={}){const tt=TTL[t];const h=o.html||(tt?`${esc(tt[0])}${tt[1]?` <em>${esc(tt[1])}</em>`:''}`:esc(t));return`<div class="vhead toldo${tt||o.html?' cv':''}"><div class="etq">${sub?`<p>${esc(sub)}</p>`:''}<h1>${h}</h1></div>${STK}<div class="vact">${act}</div></div>`}

/* ---------- JOB: detalhe ---------- */
export function viewJob(id){
  const j=get('jobs',id);if(!j)return head('Job não encontrado','')+empty('Esse job foi excluído ou não existe.','<button class="btn" data-a="go" data-r="jobs">Voltar para jobs</button>');
  const es=list('entregas').filter(e=>e.jobId===id).sort((a,b)=>(a.dataPrevista||'').localeCompare(b.dataPrevista||''));
  const recs=list('receitas').filter(r=>r.jobId===id),bfs=list('briefings').filter(b=>b.jobId===id),rots=list('roteiros').filter(r=>r.jobId===id);
  const recebido=recs.filter(r=>r.status==='Pago').reduce((s,r)=>s+(+r.valor||0),0),aberto=recs.filter(finAberto).reduce((s,r)=>s+(+r.valor||0),0);
  const et=etapasJob(j),idx=et.indexOf(j.status);
  const L=(l,u)=>u?`<li>${linkOut(u,l)}</li>`:'';
  const links=[L('Contrato',j.linkContrato),L('Briefing (link)',j.linkBriefing),...es.filter(e=>e.link).map(e=>L('Arquivo · '+e.nome,e.link))].join('');
  return`<p class="crumb"><a href="#jobs">Jobs</a> › ${esc(empNome(j.empresaId))}</p>`+
  head(`${empNome(j.empresaId)} · ${j.campanha}`,j.produto?`Produto: ${j.produto}`:'',`<button class="btn" data-a="editJob" data-id="${id}">Editar job</button><button class="btn" data-a="jobEtapas" data-id="${id}">Configurar etapas</button>`)+
  `<section class="band ameixa"><div class="flow"><label for="jst" class="small">Etapa atual</label><select id="jst" class="st big" data-a="jobSt" data-id="${id}">${stOpts(j.status,et.includes(j.status)?et:[j.status,...et])}</select>
  <div class="steps" aria-label="Progresso do fluxo">${et.map((s,i)=>`<i class="${i<idx?'done':i===idx?'cur':''}" title="${esc(s)}"></i>`).join('')}</div><p class="small">${idx>=0?`Etapa ${idx+1} de ${et.length}`:'Etapa fora do fluxo configurado'}${ex(j)}</p></div></section>
  <div class="cols2">
  <section class="panel"><h2>Informações comerciais</h2><dl class="kv">
   <dt>Empresa</dt><dd><a href="#empresa/${j.empresaId}">${esc(empNome(j.empresaId))}</a></dd>
   <dt>Fechamento</dt><dd>${br(j.dataFechamento)}</dd><dt>Valor contratado</dt><dd>${money(j.valor)}</dd>
   <dt>Entregas contratadas</dt><dd>${j.qtdEntregas??'—'}</dd><dt>Formatos</dt><dd>${esc((j.formatos||[]).join(', ')||'—')}</dd>
   <dt>Plataformas</dt><dd>${esc((j.plataformas||[]).join(', ')||'—')}</dd><dt>Direitos de uso</dt><dd>${esc(j.direitosUso||'—')}</dd>
   <dt>Uso em anúncios</dt><dd>${esc(j.prazoAds||'—')}</dd><dt>Exclusividade</dt><dd>${esc(j.exclusividade||'—')}</dd></dl>
   ${j.descricao?`<p class="obs">${esc(j.descricao)}</p>`:''}${j.obs?`<p class="obs muted">${esc(j.obs)}</p>`:''}</section>
  <section class="panel"><h2>Datas e prazos</h2><dl class="kv">${[['Prazo de entrega',j.prazoEntrega],['Prazo de aprovação',j.prazoAprovacao],['Prazo de publicação',j.prazoPublicacao],['Previsão de pagamento',j.prazoPagamento]].map(([l,k])=>{const d=dueInfo(k);return`<dt>${l}</dt><dd>${br(k)} ${isKey(k)&&jobAtivo(j)?tag(d.t,d.cls):''}</dd>`}).join('')}</dl>
  <h2 style="margin-top:18px">Links e arquivos</h2>${links?`<ul class="links">${links}</ul>`:'<p class="small muted">Nenhum link cadastrado.</p>'}</section></div>
  <section class="panel"><div class="ph"><h2>Entregas vinculadas</h2><button class="btn sm pri" data-a="newEntrega" data-id="${id}">${ic('plus',16)} Entrega</button></div>
  ${es.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Entrega</th><th>Formato</th><th>Data prevista</th><th>Status</th><th>Envio · aprovação</th><th></th></tr></thead><tbody>${es.map(e=>{const d=dueInfo(e.dataPrevista);return`<tr><td><b>${esc(e.nome)}</b>${e.qtd>1?` ×${e.qtd}`:''}${ex(e)}${e.link?`<br>${linkOut(e.link,'arquivo')}`:''}</td><td>${esc(e.formato)}</td><td>${br(e.dataPrevista)}${e.inicio?' '+esc(e.inicio):''} ${entAberta(e)&&isKey(e.dataPrevista)?tag(d.t,d.cls):''}</td><td><select class="st" data-a="entSt" data-id="${e.id}" aria-label="Status da entrega">${stOpts(e.status,ENT_ST)}</select></td><td>${br(e.dataEnvio)} · ${br(e.dataAprovacao)}</td><td><button class="btn sm ghost" data-a="editEntrega" data-id="${e.id}">Editar</button></td></tr>`}).join('')}</tbody></table></div>`:empty('Nenhuma entrega cadastrada. Uma campanha pode ter vários vídeos, sequências de Stories e fotos.')}</section>
  <div class="cols2">
  <section class="panel"><div class="ph"><h2>Briefing</h2><button class="btn sm" data-a="newBriefing" data-job="${id}">${ic('plus',16)} Briefing</button></div>
  ${bfs.length?bfs.map(b=>`<p><a href="#briefing/${b.id}">${esc(b.campanha||b.produto||'Briefing')}</a> <span class="small muted">· ${(b.abordagens||[]).length} abordagem(ns)</span></p>`).join(''):'<p class="small muted">Nenhum briefing estruturado ainda.</p>'}
  <div class="ph" style="margin-top:16px"><h2>Roteiros</h2><button class="btn sm" data-a="newRoteiro" data-job="${id}">${ic('plus',16)} Roteiro</button></div>
  ${rots.length?rots.map(r=>`<p><a href="#roteiro/${r.id}">${esc(r.titulo)}</a> ${tag('v'+(r.versao||1))} ${tag(r.status,r.status==='Aprovado'?'ok':'')}</p>`).join(''):'<p class="small muted">Nenhum roteiro vinculado.</p>'}</section>
  <section class="panel"><div class="ph"><h2>Financeiro</h2><button class="btn sm" data-a="newReceita" data-job="${id}">${ic('plus',16)} Registro</button></div>
  <div class="minis">${stat(money(j.valor),'contratado')}${stat(money(recebido),'recebido','ok')}${stat(money(aberto),'em aberto')}</div>
  ${recs.map(r=>{const s=finStatus(r);return`<div class="row"><span>${money(r.valor)} · ${esc(s)}${r.nf?` · NF ${esc(r.nf)}`:''}<br><span class="small muted">Previsto ${br(r.dataPrevista)}${r.dataRecebimento?` · recebido ${br(r.dataRecebimento)}`:''}</span></span><button class="btn sm ghost" data-a="editReceita" data-id="${r.id}">Editar</button></div>`}).join('')||'<p class="small muted">Sem registro financeiro. Informe o valor contratado no job para criar automaticamente.</p>'}</section></div>
  <section class="panel"><h2>Histórico de alterações</h2>${histHtml(j.hist)}</section>`;
}
function jobEtapas(id){
  const j=get('jobs',id),cur=etapasJob(j);
  openModal(`<h2 id="mTitle">Etapas deste job</h2><p class="small muted" style="margin-bottom:10px">Marque só as etapas que fazem parte do escopo desta campanha. Isso não altera os outros jobs.</p>
  <div class="multi col" id="etp">${D.cfg.fluxo.map(s=>`<label class="mchip"><input type="checkbox" value="${esc(s)}"${cur.includes(s)?' checked':''}><span>${esc(s)}</span></label>`).join('')}</div>
  <div class="mfoot"><button class="btn ghost" data-close>Cancelar</button><button class="btn pri" id="etpOk">Salvar etapas</button></div>`);
  $('etpOk').onclick=()=>{const v=[...document.querySelectorAll('#etp input:checked')].map(i=>i.value);if(!v.length){toast('Escolha pelo menos uma etapa.');return}save('jobs',{...j,etapas:v},'Etapas do job configuradas');closeModal();toast('Etapas salvas.')};
}

/* ---------- EMPRESAS ---------- */
function viewEmpresas(){
  const q=norm(U('empQ','')),es=list('empresas').filter(e=>!q||norm(`${e.nome} ${e.segmento} ${e.contato} ${e.instagram}`).includes(q)).sort((a,b)=>a.nome.localeCompare(b.nome));
  return`<div class="filters"><input type="search" placeholder="Buscar empresa" value="${esc(U('empQ',''))}" data-f="empQ" aria-label="Buscar empresas"></div>`+
  (es.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Empresa</th><th>Segmento</th><th>Contato</th><th>Jobs</th><th>Faturado</th></tr></thead><tbody>${es.map(e=>{const js=list('jobs').filter(j=>j.empresaId===e.id);const v=list('receitas').filter(r=>r.empresaId===e.id&&r.status!=='Cancelado').reduce((s,r)=>s+(+r.valor||0),0);return`<tr class="click" data-a="openEmpresa" data-id="${e.id}"><td><b>${esc(e.nome)}</b>${ex(e)}${e.pStatus?`<br><span class="small muted">${esc(e.pStatus)}</span>`:''}</td><td>${esc(e.segmento||'—')}</td><td>${esc(e.contato||'—')}</td><td>${js.length}</td><td>${money(v)}</td></tr>`}).join('')}</tbody></table></div>`:empty(list('empresas').length?'Nenhuma empresa encontrada.':'Nenhuma empresa cadastrada.','<button class="btn pri" data-a="newEmpresa">Cadastrar empresa</button>'));
}
export function viewEmpresa(id){
  const e=get('empresas',id);if(!e)return head('Empresa não encontrada','')+empty('Essa empresa foi excluída.');
  const js=list('jobs').filter(j=>j.empresaId===id),cs=list('contatos').filter(c=>c.empresaId===id).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  const recs=list('receitas').filter(r=>r.empresaId===id&&r.status!=='Cancelado');
  return`<p class="crumb"><a href="#jobs">Jobs</a> › <a href="#abordagem">Abordagem</a> › ${esc(e.nome)}</p>`+head(e.nome,e.segmento||'',`<button class="btn" data-a="editEmpresa" data-id="${id}">Editar</button><button class="btn" data-a="newContato" data-id="${id}">Registrar contato</button><button class="btn pri" data-a="newJob" data-emp="${id}">Novo job</button>`)+
  `<div class="cols2"><section class="panel"><h2>Dados</h2><dl class="kv"><dt>Contato</dt><dd>${esc(e.contato||'—')}</dd><dt>E-mail</dt><dd>${esc(e.email||'—')}</dd><dt>Telefone</dt><dd>${esc(e.telefone||'—')}</dd><dt>Instagram</dt><dd>${esc(e.instagram||'—')}</dd><dt>Site</dt><dd>${linkOut(e.site,e.site)||'—'}</dd><dt>Prospecção</dt><dd>${esc(e.pStatus||'—')}</dd><dt>Valor potencial</dt><dd>${money(e.valorPotencial)}</dd></dl>${e.obs?`<p class="obs">${esc(e.obs)}</p>`:''}</section>
  <section class="panel"><h2>Relacionamento</h2><div class="minis">${stat(js.length,'jobs')}${stat(money(recs.reduce((s,r)=>s+(+r.valor||0),0)),'contratado')}${stat(money(recs.filter(r=>r.status==='Pago').reduce((s,r)=>s+(+r.valor||0),0)),'recebido','ok')}</div>
  ${js.map(j=>`<p><a href="#job/${j.id}">${esc(j.campanha)}</a> <span class="small muted">· ${esc(j.status)}</span></p>`).join('')||'<p class="small muted">Nenhum job ainda.</p>'}</section></div>
  <section class="panel"><h2>Histórico de contatos</h2>${cs.length?cs.map(contatoRow).join(''):'<p class="small muted">Nenhum contato registrado.</p>'}</section>
  <section class="panel"><h2>Histórico do relacionamento</h2>${histHtml(e.hist)}</section>`;
}
export function contatoRow(c){return`<div class="contato"><div><b>${br(c.data)}</b> · ${esc(c.canal||'')}${ex(c)}</div>${c.mensagem?`<p><span class="muted small">Enviado:</span> ${esc(c.mensagem)}</p>`:''}${c.resposta?`<p><span class="muted small">Resposta:</span> ${esc(c.resposta)}</p>`:'<p class="small muted">Sem resposta registrada.</p>'}${c.proximaAcao||c.followup?`<p class="small">Próxima ação: ${esc(c.proximaAcao||'—')} ${c.followup?`· follow-up ${br(c.followup)} ${c.feito?tag('feito','ok'):tag(dueInfo(c.followup).t,dueInfo(c.followup).cls)}`:''}</p>`:''}<div class="acts">${c.followup&&!c.feito?`<button class="btn sm ok" data-a="followDone" data-id="${c.id}">Follow-up feito</button>`:''}<button class="btn sm ghost" data-a="editContato" data-id="${c.id}">Editar</button></div></div>`}

/* ---------- FINANCEIRO ---------- */
const sum=(rs,f=r=>+r.valor||0)=>rs.reduce((s,r)=>s+(f(r)||0),0);
export function finKPIs(mk=monthKey(today())){
  const rs=list('receitas').filter(r=>r.status!=='Cancelado');
  const fat=r=>['NF emitida','Aguardando pagamento','Pagamento previsto','Pagamento atrasado','Pago'].includes(r.status);
  return{
    contratada:sum(list('jobs').filter(j=>!j.cancelado),j=>+j.valor||0),
    aFaturar:sum(rs.filter(r=>['A faturar','NF pendente'].includes(r.status))),
    faturada:sum(rs.filter(fat),r=>r.valorFaturado??r.valor),
    nfs:rs.filter(r=>r.nf).length,
    recebida:sum(rs.filter(r=>r.status==='Pago')),
    pendente:sum(rs.filter(finAberto)),
    vencido:sum(rs.filter(r=>finStatus(r)==='Pagamento atrasado')),
    mes:sum(rs.filter(r=>r.status==='Pago'&&monthKey(r.dataRecebimento)===mk)),
  };
}
function finTopo(k,rs){
  const kp=(i,v,l,sub,cls='',tip='')=>`<div class="kpi ${cls}"${tip?` title="${esc(tip)}"`:''}><span class="ic">${ic(i,20)}</span><b>${v}</b><span>${l}</span><small>${sub}</small></div>`;
  const kpis=`<div class="kpis">${kp('jobs',money(k.contratada),'Contratado',pl(list('jobs').length,'job cadastrado','jobs cadastrados'),'','Soma do valor contratado dos jobs')}${kp('money',money(k.recebida),'Recebido',`${money(k.mes)} neste mês`,'ok','Registros com status Pago')}${kp('cal',money(k.pendente),'A receber',`${money(k.aFaturar)} ainda a faturar`,'','Registros não pagos e não cancelados')}${kp('alert',money(k.vencido),'Vencido',k.vencido?'previsão já passou':'nada vencido',k.vencido?'late':'','Previsão de pagamento já passou e não está pago')}</div>`;
  const ms=[];let m0=monthKey(today());{const[y,m]=m0.split('-').map(Number);m0=`${m===12?y+1:y}-${String(m===12?1:m+1).padStart(2,'0')}`}
  for(let i=0,mk=m0;i<6;i++){ms.unshift(mk);const[y,m]=mk.split('-').map(Number);mk=`${m===1?y-1:y}-${String(m===1?12:m-1).padStart(2,'0')}`}
  const dados=ms.map(m=>({m,r:sum(rs.filter(r=>r.status==='Pago'&&monthKey(r.dataRecebimento)===m)),p:sum(rs.filter(r=>finAberto(r)&&monthKey(r.dataPrevista)===m))}));
  const mx=Math.max(1,...dados.map(d=>Math.max(d.r,d.p)));
  const curto=v=>v>=1000?`${(v/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})} mil`:v?String(Math.round(v)):'';
  const chart=dados.some(d=>d.r||d.p)?`<div class="colchart">${dados.map(d=>`<div class="cc" title="${esc(monthLabel(d.m))}: recebido ${money(d.r)} · previsto em aberto ${money(d.p)}"><b>${curto(d.r+d.p)}</b><div class="bx"><i style="height:${(d.r/mx*100).toFixed(1)}%"></i><i class="p" style="height:${(d.p/mx*100).toFixed(1)}%"></i></div></div>`).join('')}</div><div class="cclab">${dados.map(d=>`<span>${monthLabel(d.m).split(' ')[0].slice(0,3)}</span>`).join('')}</div><p class="legend"><i class="sw"></i> recebido <i class="sw p"></i> previsto em aberto</p>`:'<p class="muted">O gráfico aparece quando houver registros com data prevista ou de recebimento.</p>';
  const nfs=rs.filter(r=>r.nf).length;
  const resumo=`<ul class="kvl"><li><span>Receita faturada</span><b>${money(k.faturada)}</b></li><li><span>A faturar</span><b>${money(k.aFaturar)}</b></li><li><span>NFs emitidas</span><b>${nfs}</b></li><li><span>Receita do mês</span><b>${money(k.mes)}</b></li></ul>`;
  return kpis+`<div class="cols2 wide-l"><section class="panel"><div class="ph"><h2>Fluxo mensal</h2><span class="small muted">recebido x previsto, até o próximo mês</span></div>${chart}</section><section class="panel"><div class="ph"><h2>Resumo</h2></div>${resumo}</section></div>`;
}
export function viewFinanceiro(){
  let sub=U('finSub','receber');const k=finKPIs(),rs=list('receitas');
  const tabs=[['receber','Contas a receber'],['mensal','Mês a mês'],['historico','Histórico'],['empresa','Por empresa'],['tipo','Por tipo de entrega']];
  if(!tabs.some(t=>t[0]===sub))sub='receber';
  let body='';
  const row=r=>{const s=finStatus(r),d=dueInfo(r.dataPrevista);return`<tr class="click" data-a="editReceita" data-id="${r.id}"><td><b>${esc(empNome(r.empresaId))}</b>${ex(r)}<br><span class="small muted">${esc(get('jobs',r.jobId)?.campanha||'—')}</span></td><td>${money(r.valor)}</td><td>${esc(s)}${s==='Pagamento atrasado'?' '+tag(d.t,'late'):''}</td><td>${br(r.dataPrevista)}</td><td>${esc(r.nf||'—')}</td><td>${br(r.dataRecebimento)}</td></tr>`};
  const table=rows=>rows.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Empresa · job</th><th>Valor</th><th>Status</th><th>Previsto</th><th>NF</th><th>Recebido</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`:empty('Nenhum registro aqui.');
  if(sub==='receber')body=table(rs.filter(finAberto).sort((a,b)=>(a.dataPrevista||'9999').localeCompare(b.dataPrevista||'9999')));
  else if(sub==='historico')body=table(rs.slice().sort((a,b)=>(b.dataRecebimento||b.dataPrevista||'').localeCompare(a.dataRecebimento||a.dataPrevista||'')));
  else if(sub==='mensal'){
    const mk=U('finMes',monthKey(today()));const [y,m]=mk.split('-').map(Number);
    const prev=`${m===1?y-1:y}-${String(m===1?12:m-1).padStart(2,'0')}`,next=`${m===12?y+1:y}-${String(m===12?1:m+1).padStart(2,'0')}`;
    const rec=rs.filter(r=>r.status==='Pago'&&monthKey(r.dataRecebimento)===mk),prev2=rs.filter(r=>finAberto(r)&&monthKey(r.dataPrevista)===mk),fech=list('jobs').filter(j=>monthKey(j.dataFechamento)===mk);
    body=`<div class="monthnav"><button class="btn sm" data-a="setU" data-k="finMes" data-v="${prev}">‹</button><b style="text-transform:capitalize">${monthLabel(mk)}</b><button class="btn sm" data-a="setU" data-k="finMes" data-v="${next}">›</button></div>
    <div class="minis">${stat(money(sum(rec)),'recebido no mês','ok')}${stat(money(sum(prev2)),'previsto e ainda em aberto')}${stat(money(sum(fech,j=>+j.valor||0)),`contratado em ${fech.length} job(s) fechados`)}</div>
    <h3>Recebimentos</h3>${table(rec)}<h3>Previstos no mês</h3>${table(prev2)}`;
  }
  else if(sub==='empresa'){const g={};for(const r of rs.filter(r=>r.status!=='Cancelado')){const n=empNome(r.empresaId);g[n]=g[n]||{c:0,r:0};g[n].c+=+r.valor||0;if(r.status==='Pago')g[n].r+=+r.valor||0}
    const rows=Object.entries(g).sort((a,b)=>b[1].c-a[1].c);body=rows.length?bars(rows.map(([l,v])=>({l,v:v.c})),money)+`<p class="small muted">Barras: valor contratado em registros financeiros não cancelados.</p><div class="scroll"><table class="tbl"><thead><tr><th>Empresa</th><th>Contratado</th><th>Recebido</th></tr></thead><tbody>${rows.map(([l,v])=>`<tr><td>${esc(l)}</td><td>${money(v.c)}</td><td>${money(v.r)}</td></tr>`).join('')}</tbody></table></div>`:empty('Sem dados financeiros ainda.')}
  else if(sub==='tipo'){const g={};for(const r of rs.filter(r=>r.status!=='Cancelado')){const t=r.tipo||(get('jobs',r.jobId)?.formatos||[]).join(', ')||'Não informado';g[t]=(g[t]||0)+(+r.valor||0)}const rows=Object.entries(g).sort((a,b)=>b[1]-a[1]);body=rows.length?bars(rows.map(([l,v])=>({l,v})),money)+'<p class="small muted">Agrupado pelo campo “Tipo de entrega” do registro financeiro (ou pelos formatos do job, quando vazio).</p>':empty('Sem dados financeiros ainda.')}
  return head('Financeiro','Os valores vêm dos jobs. Aqui você registra NF e pagamento.',`<button class="btn" data-a="exportFin">Exportar CSV</button><button class="btn pri" data-a="newReceita">${ic('plus',18)} Registro</button>`)+
  finTopo(k,rs)+`<div class="tabs">${tabs.map(([v,l])=>`<button data-a="setU" data-k="finSub" data-v="${v}" aria-selected="${sub===v}">${l}</button>`).join('')}</div>`+(rs.length||sub==='comparar'?body:empty('Nenhum registro financeiro. Ao cadastrar um job com valor contratado, o registro aparece aqui automaticamente.'));
}
function exportFin(){
  const q=s=>`"${String(s??'').replace(/"/g,'""')}"`;
  const rows=[['Empresa','Job','Valor','Status','Status calculado','Previsto','Recebido','NF','Valor faturado','Tipo','Observações']];
  for(const r of list('receitas'))rows.push([empNome(r.empresaId),get('jobs',r.jobId)?.campanha||'',String(r.valor??'').replace('.',','),r.status,finStatus(r),br(r.dataPrevista),br(r.dataRecebimento),r.nf||'',String(r.valorFaturado??'').replace('.',','),r.tipo||'',r.obs||'']);
  download(`financeiro-${today()}.csv`,'﻿'+rows.map(r=>r.map(q).join(';')).join('\n'),'text/csv');toast('Planilha exportada.');
}

/* ---------- ações ---------- */
Object.assign(A,{
  newEmpresa:()=>editEmpresa(),editEmpresa:el=>editEmpresa(el.dataset.id),openEmpresa:el=>go('empresa',el.dataset.id),
  newJob:el=>editJob(null,el.dataset.emp?{empresaId:el.dataset.emp}:{}),editJob:el=>editJob(el.dataset.id),openJob:el=>go('job',el.dataset.id),
  jobEtapas:el=>jobEtapas(el.dataset.id),newEntrega:el=>editEntrega(null,el.dataset.id),editEntrega:el=>editEntrega(el.dataset.id),
  newReceita:el=>editReceita(null,el.dataset.job?{jobId:el.dataset.job,valor:null}:{}),editReceita:el=>editReceita(el.dataset.id),
  exportFin,clearJobsF:()=>setU('jobsF',{}),
});
DROP.jobFase=(id,fase)=>{const j=get('jobs',id),f=FASES.find(x=>x[0]===fase);if(!j||!f)return;const et=etapasJob(j),st=f[1].find(s=>et.includes(s))||f[1][0];setJobStatus(id,st)};
export const changeActions={jobSt:el=>setJobStatus(el.dataset.id,el.value),entSt:el=>setEntStatus(el.dataset.id,el.value)};
