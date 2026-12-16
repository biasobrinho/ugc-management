/* criacao.js — Briefings, análise estratégica, abordagens, ganchos e roteiros */
import {D,list,get,save,remove,restore,uid,esc,br,today,norm,isKey,ABORD,GANCHO_CAT,CTA_OBJ,ROT_ST,ETAPAS_ROT,POST_F,empNome,jobNome,pl} from './core.js';
import {openForm,openModal,closeModal,confirmBox,toast,tag,ex,empty,linkOut,ic,histHtml,copyText,formHtml,readFields,$} from './ui.js';
import {A,R,go,U,setU,rerender} from './nav.js';
import {head} from './jobs.js';
import {ai,aiOn,aiNote} from './ai.js';

const jobOpts=()=>list('jobs').map(j=>[j.id,jobNome(j.id)]);
/* ---------- BRIEFING ---------- */
export const briefFields=()=>[
 {t:'section',l:'Identificação'},{k:'jobId',l:'Job vinculado',t:'select',opts:jobOpts,blank:'Nenhum'},{k:'marca',l:'Marca'},{k:'campanha',l:'Campanha'},{k:'produto',l:'Produto'},{k:'responsavel',l:'Responsável na marca'},
 {t:'section',l:'Objetivo'},{k:'objCampanha',l:'Objetivo da campanha',t:'textarea',rows:2},{k:'objConteudo',l:'Objetivo do conteúdo',t:'textarea',rows:2},{k:'publico',l:'Público-alvo',t:'textarea',rows:2},{k:'problema',l:'Problema ou necessidade do consumidor',t:'textarea',rows:2},{k:'mensagem',l:'Principal mensagem',t:'textarea',rows:2},
 {t:'section',l:'Produto (só o que a marca informou)'},{k:'caracteristicas',l:'Características',t:'textarea',rows:2},{k:'beneficios',l:'Benefícios',t:'textarea',rows:2},{k:'diferenciais',l:'Diferenciais',t:'textarea',rows:2},{k:'uso',l:'Forma de utilização',t:'textarea',rows:2},{k:'provas',l:'Provas e evidências disponíveis',t:'textarea',rows:2},
 {t:'section',l:'Diretrizes'},{k:'obrigatorias',l:'Mensagens obrigatórias',t:'textarea',rows:2},{k:'proibidas',l:'Palavras ou expressões proibidas',t:'textarea',rows:2},{k:'restricoes',l:'Restrições',t:'textarea',rows:2},{k:'legais',l:'Informações legais',t:'textarea',rows:2},{k:'refVisuais',l:'Referências visuais',t:'textarea',rows:2},{k:'concorrentes',l:'Concorrentes (se informados)',t:'textarea',rows:2},
 {t:'section',l:'Entrega'},{k:'formato',l:'Formato'},{k:'duracao',l:'Duração',ph:'Ex.: 30 a 45 segundos'},{k:'plataforma',l:'Plataforma'},{k:'qtdVideos',l:'Quantidade de vídeos',t:'number',min:0,step:1},{k:'prazo',l:'Prazo',t:'date'},{k:'orientacoes',l:'Orientações de gravação',t:'textarea',rows:2},
 {t:'section',l:'Texto original e arquivos'},{k:'texto',l:'Briefing como veio da marca',t:'textarea',rows:6},{k:'arquivos',l:'Links de arquivos (um por linha)',t:'textarea',rows:2,hint:'PDFs e apresentações: cole o link do Drive ou similar. Arquivos .txt/.md podem ser importados abaixo.'}];
const ANALISE=[['objetivo','Qual é o objetivo comercial?'],['desejo','Qual problema ou desejo do consumidor está envolvido?'],['situacao','Qual situação cotidiana pode gerar identificação?'],['beneficio','Qual benefício merece destaque?'],['abordagem','Qual abordagem combina com o público?'],['mensagem','Qual é a mensagem principal?'],['acao','Qual ação esperamos do espectador?']];
export function newBriefing(jobId){
  const j=get('jobs',jobId);
  const b=save('briefings',{id:uid(),jobId:jobId||'',marca:j?empNome(j.empresaId):'',campanha:j?.campanha||'',produto:j?.produto||'',formato:(j?.formatos||[]).join(', '),plataforma:(j?.plataformas||[]).join(', '),prazo:j?.prazoEntrega||'',analise:{},abordagens:[]},'Briefing criado');
  if(j&&j.status==='Aguardando briefing'){save('jobs',{...j,status:'Briefing recebido'},'Status do job: Briefing recebido (briefing cadastrado)')}
  go('briefing',b.id);
}
export function viewBriefing(id){
  const b=get('briefings',id);if(!b)return head('Briefing não encontrado','')+empty('Esse briefing foi excluído.');
  const an=b.analise||{};
  return`<p class="crumb"><a href="#criacao">Criação</a> › Briefing</p>`+head(b.campanha||b.produto||'Briefing',`${b.marca||'Marca não informada'}${b.jobId?' · '+jobNome(b.jobId):''}`,`${b.jobId?`<button class="btn" data-a="go" data-r="job" data-arg="${b.jobId}">Abrir job</button>`:''}<button class="btn ghost danger" data-a="delBriefing" data-id="${id}">Excluir</button>`)+
  `<div class="cols2 wide-l"><section class="panel"><form id="bform" novalidate><h2>Briefing estruturado</h2><p class="small muted">Registre só o que a marca informou. Hipóteses criativas ficam na análise ao lado.</p>${formHtml(briefFields(),b,'b_')}
  <label class="fl full"><span>Importar texto de arquivo (.txt, .md)</span><input type="file" id="bfile" accept=".txt,.md,.csv,text/plain"></label>
  <p class="err" id="berr"></p><div class="mfoot"><button class="btn pri" type="submit">Salvar briefing</button></div></form></section>
  <div class="colB"><section class="panel"><div class="ph"><h2>Análise estratégica</h2>${aiOn()?`<button class="btn sm" data-a="aiBrief" data-id="${id}">Sugerir com IA</button>`:''}</div><p class="small muted">Para cada pergunta, diga se a resposta veio da marca ou é uma hipótese sua.</p>
  <form id="aform">${ANALISE.map(([k,l])=>`<label class="fl full"><span>${l}</span><textarea id="an_${k}" rows="2">${esc(an[k]?.t||'')}</textarea><select id="ao_${k}" class="st" aria-label="Origem"><option value="marca"${an[k]?.o==='marca'?' selected':''}>Informado pela marca</option><option value="hipotese"${an[k]?.o!=='marca'?' selected':''}>Hipótese criativa</option></select></label>`).join('')}<div class="mfoot"><button class="btn" type="submit">Salvar análise</button></div></form></section>
  <section class="panel"><div class="ph"><h2>Variações de abordagem</h2><button class="btn sm pri" data-a="newAbord" data-id="${id}">${ic('plus',16)} Abordagem</button></div>
  ${(b.abordagens||[]).length?b.abordagens.map(a=>`<article class="card"><span class="selo soft">${esc(a.categoria||'Abordagem')}</span><h3>${esc(a.nome)}</h3>${a.gancho?`<p class="hook">“${esc(a.gancho)}”</p>`:''}<p class="meta">${esc(a.conceito||'')}</p><details><summary class="small">Objetivo, justificativa, desenvolvimento e CTA</summary><dl class="kv"><dt>Objetivo</dt><dd>${esc(a.objetivo||'—')}</dd><dt>Justificativa</dt><dd>${esc(a.justificativa||'—')}</dd><dt>Desenvolvimento</dt><dd>${esc(a.desenvolvimento||'—')}</dd><dt>CTA</dt><dd>${esc(a.cta||'—')}</dd></dl></details><div class="acts"><button class="btn sm ok" data-a="abordRot" data-id="${id}" data-ab="${a.id}">Criar roteiro</button><button class="btn sm ghost" data-a="editAbord" data-id="${id}" data-ab="${a.id}">Editar</button></div></article>`).join(''):'<p class="small muted">Crie conceitos diferentes para a mesma campanha antes de escolher o roteiro.</p>'}</section></div></div>`;
}
function bindBriefing(id){
  const f=$('bform');if(!f)return;
  f.addEventListener('submit',e=>{e.preventDefault();const{o,errs}=readFields(briefFields(),'b_');if(errs.length){$('berr').textContent=errs.join(' ');return}save('briefings',{...get('briefings',id),...o},'Briefing editado');toast('Briefing salvo.')});
  $('aform').addEventListener('submit',e=>{e.preventDefault();const an={};for(const[k]of ANALISE)an[k]={t:$('an_'+k).value.trim(),o:$('ao_'+k).value};save('briefings',{...get('briefings',id),analise:an},'Análise atualizada');toast('Análise salva.')});
  $('bfile').addEventListener('change',async e=>{const fl=e.target.files[0];if(!fl)return;if(fl.size>500000){toast('Arquivo grande demais para importar como texto.');return}const t=await fl.text();const ta=$('b_texto');ta.value=(ta.value?ta.value+'\n\n':'')+t;toast('Texto importado. Clique em Salvar briefing.')});
}
const abordFields=[{k:'nome',l:'Nome',req:true},{k:'categoria',l:'Categoria',t:'select',opts:ABORD},{k:'conceito',l:'Conceito',t:'textarea',rows:2},{k:'objetivo',l:'Objetivo',t:'textarea',rows:2},{k:'justificativa',l:'Justificativa',t:'textarea',rows:2},{k:'gancho',l:'Gancho sugerido',t:'textarea',rows:2},{k:'desenvolvimento',l:'Desenvolvimento',t:'textarea',rows:3},{k:'cta',l:'CTA'}];
function editAbord(bid,aid){
  const b=get('briefings',bid),a=(b.abordagens||[]).find(x=>x.id===aid)||{};
  openForm({title:aid?'Editar abordagem':'Nova abordagem',fields:abordFields,data:a,wide:true,onSave:o=>{const abs=(b.abordagens||[]).filter(x=>x.id!==aid);const rec={...a,...o,id:aid||uid()};const list2=aid?(b.abordagens||[]).map(x=>x.id===aid?rec:x):[...abs,rec];save('briefings',{...b,abordagens:list2},aid?'Abordagem editada':`Abordagem criada: ${o.nome}`);toast('Abordagem salva.')},
    onDelete:aid?()=>{save('briefings',{...b,abordagens:b.abordagens.filter(x=>x.id!==aid)},'Abordagem excluída');toast('Abordagem excluída.')}:null});
}

/* ---------- ROTEIRO ---------- */
const blankCena=()=>({id:uid(),imagem:'',fala:'',texto:'',obs:'',duracao:null,enquadramento:'',elemento:'',broll:false,audio:'',edicao:''});
export function newRoteiro(pre={}){
  const j=get('jobs',pre.jobId),b=get('briefings',pre.briefingId),a=b&&(b.abordagens||[]).find(x=>x.id===pre.abordagemId);
  const est={};for(const[k]of ETAPAS_ROT)est[k]='';
  if(a){est.gancho=a.gancho||'';est.desenvolvimento=a.desenvolvimento||'';est.cta=a.cta||''}
  const r=save('roteiros',{id:uid(),titulo:a?.nome||(j?`${j.campanha} · roteiro`:'Novo roteiro'),jobId:pre.jobId||b?.jobId||'',briefingId:pre.briefingId||'',abordagemId:pre.abordagemId||'',marca:j?empNome(j.empresaId):b?.marca||'',campanha:j?.campanha||b?.campanha||'',produto:j?.produto||b?.produto||'',formato:(j?.formatos||[])[0]||b?.formato||'Reels',status:'Rascunho',versao:1,versoes:[],etapasOn:ETAPAS_ROT.map(x=>x[0]),estrutura:est,cenas:[blankCena()],ctas:[],comentarios:[],duracaoAlvo:''},'Roteiro criado (versão 1)');
  if(r.jobId){const jj=get('jobs',r.jobId);const fl=D.cfg.fluxo;if(jj&&fl.indexOf(jj.status)<fl.indexOf('Criação do roteiro'))save('jobs',{...jj,status:'Criação do roteiro'},`Status do job: Criação do roteiro (roteiro “${r.titulo}”)`)}
  go('roteiro',r.id);
}
const CENA_COLS=[['imagem','Imagem/ação'],['fala','Fala/locução'],['texto','Texto na tela'],['obs','Observações'],['duracao','Duração (s)'],['enquadramento','Enquadramento'],['elemento','Produto/elemento em cena'],['broll','B-roll'],['audio','Áudio'],['edicao','Orientações de edição']];
export function viewRoteiro(id){
  const r=get('roteiros',id);if(!r)return head('Roteiro não encontrado','')+empty('Esse roteiro foi excluído.');
  const on=r.etapasOn||ETAPAS_ROT.map(x=>x[0]);const tot=(r.cenas||[]).reduce((s,c)=>s+(+c.duracao||0),0);
  const ganchos=list('ganchos');
  return`<p class="crumb"><a href="#criacao">Criação</a> › Roteiro</p>`+head(r.titulo,`${r.marca||'—'} · ${r.campanha||'—'}${r.produto?' · '+r.produto:''}`,`<span class="dirty" id="dirty" hidden>Alterações não salvas</span><button class="btn" data-a="rotVersao" data-id="${id}">Salvar nova versão</button><button class="btn pri" data-a="rotSave" data-id="${id}">Salvar</button>`)+
  `<div id="rot" data-id="${id}"><section class="panel"><div class="fg">
   <label class="fl"><span>Título</span><input id="r_titulo" value="${esc(r.titulo)}"></label>
   <label class="fl"><span>Job vinculado</span><select id="r_jobId"><option value="">Nenhum</option>${jobOpts().map(([v,l])=>`<option value="${v}"${v===r.jobId?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
   <label class="fl"><span>Formato</span><input id="r_formato" value="${esc(r.formato||'')}"></label>
   <label class="fl"><span>Duração alvo</span><input id="r_duracaoAlvo" value="${esc(r.duracaoAlvo||'')}" placeholder="Ex.: 30s"></label>
   <label class="fl"><span>Status e aprovação</span><select id="r_status">${ROT_ST.map(s=>`<option${s===r.status?' selected':''}>${s}</option>`).join('')}</select></label>
   <div class="fl"><span>Versão atual</span><b class="big">v${r.versao||1}</b>${r.aprovadoEm?`<small class="hint">Aprovado em ${br(r.aprovadoEm)}</small>`:''}</div></div>
   ${r.jobId?`<p class="small">Job: <a href="#job/${r.jobId}">${esc(jobNome(r.jobId))}</a> · Ao mudar o status para “Enviado para aprovação”, “Ajustes” ou “Aprovado”, o job avança a etapa correspondente sem mexer nas outras.</p>`:''}
   ${r.briefingId&&get('briefings',r.briefingId)?`<p class="small">Briefing: <a href="#briefing/${r.briefingId}">abrir</a></p>`:''}</section>
  <section class="panel"><div class="ph"><h2>Estrutura narrativa</h2><p>Ative só as etapas que fazem sentido para este conteúdo.</p></div>
   <div class="multi">${ETAPAS_ROT.map(([k,l])=>`<label class="mchip"><input type="checkbox" class="etOn" value="${k}"${on.includes(k)?' checked':''}><span>${l}</span></label>`).join('')}</div>
   <div class="fg">${ETAPAS_ROT.map(([k,l])=>`<label class="fl full etf" data-k="${k}"${on.includes(k)?'':' hidden'}><span>${l}${k==='gancho'&&ganchos.length?` <select class="st sm" id="gPick" aria-label="Usar gancho do banco"><option value="">Usar gancho do banco…</option>${ganchos.map(g=>`<option value="${g.id}">${esc(g.texto.slice(0,70))}</option>`).join('')}</select>`:''}</span><textarea id="e_${k}" rows="${k==='desenvolvimento'?4:2}">${esc(r.estrutura?.[k]||'')}</textarea>${k==='gancho'?`<button type="button" class="btn sm ghost" data-a="saveGancho" data-id="${id}">Guardar no banco de ganchos</button>`:''}</label>`).join('')}</div></section>
  <section class="panel"><div class="ph"><h2>Roteiro técnico</h2><p>Duração estimada total: <b id="totDur">${tot}s</b></p></div>
   <div class="cenas" id="cenas">${(r.cenas||[]).map((c,i)=>cenaHtml(c,i)).join('')}</div><button class="btn" data-a="addCena">${ic('plus',16)} Adicionar cena</button></section>
  <div class="cols2"><section class="panel"><div class="ph"><h2>Variações de CTA</h2><button class="btn sm" data-a="addCta">${ic('plus',16)} CTA</button></div><div id="ctas">${(r.ctas||[]).map(ctaHtml).join('')||'<p class="small muted" id="noCta">Nenhuma variação ainda.</p>'}</div></section>
  <section class="panel"><h2>Comentários</h2>${(r.comentarios||[]).map(c=>`<p class="comment"><span class="small muted">${new Date(c.t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · v${c.v||'?'}</span><br>${esc(c.texto)}</p>`).join('')||'<p class="small muted">Sem comentários.</p>'}
   <label class="fl full"><span>Novo comentário</span><textarea id="newCom" rows="2" placeholder="Ex.: marca pediu para tirar a palavra “milagroso”"></textarea></label><button class="btn sm" data-a="addCom" data-id="${id}">Adicionar comentário</button></section></div>
  <section class="panel"><div class="ph"><h2>Versões</h2>${aiOn()?`<button class="btn sm" data-a="aiRot" data-id="${id}">Analisar roteiro com IA</button>`:''}</div>
   ${(r.versoes||[]).length?`<div class="scroll"><table class="tbl"><thead><tr><th>Versão</th><th>Data</th><th>Nota</th><th></th></tr></thead><tbody>${r.versoes.slice().reverse().map(v=>`<tr><td>v${v.n}</td><td>${new Date(v.t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}</td><td>${esc(v.nota||'—')}</td><td><button class="btn sm ghost" data-a="rotCmp" data-id="${id}" data-n="${v.n}">Comparar com atual</button><button class="btn sm ghost" data-a="rotDup" data-id="${id}" data-n="${v.n}">Duplicar como novo roteiro</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Use “Salvar nova versão” antes de mudanças grandes ou ao enviar para aprovação. As versões anteriores ficam guardadas para comparar.</p>'}
   ${(r.analises||[]).length?`<h3>Análises por IA</h3>${r.analises.slice().reverse().map(a=>`<details class="crit"><summary>${br(a.data)} · v${a.v}</summary><div class="obs">${esc(a.texto)}</div></details>`).join('')}`:''}
   <h3>Histórico de alterações</h3>${histHtml(r.hist)}<div class="acts"><button class="btn sm ghost danger" data-a="delRoteiro" data-id="${id}">Excluir roteiro</button></div></section></div>`;
}
function cenaHtml(c,i){return`<div class="cena" data-id="${c.id}"><div class="cn"><b>Cena ${i+1}</b><span><button class="btn sm ghost icon" data-a="cenaUp" aria-label="Subir cena">${ic('up',16)}</button><button class="btn sm ghost icon" data-a="cenaDown" aria-label="Descer cena">${ic('down',16)}</button><button class="btn sm ghost icon" data-a="cenaDel" aria-label="Remover cena">${ic('x',16)}</button></span></div><div class="cg">${CENA_COLS.map(([k,l])=>k==='broll'?`<label class="fl chkl"><input type="checkbox" data-c="broll"${c.broll?' checked':''}> <span>Precisa de B-roll</span></label>`:k==='duracao'?`<label class="fl"><span>${l}</span><input type="number" min="0" step="1" inputmode="numeric" data-c="duracao" value="${c.duracao??''}"></label>`:['imagem','fala'].includes(k)?`<label class="fl wide"><span>${l}</span><textarea rows="2" data-c="${k}">${esc(c[k]||'')}</textarea></label>`:`<label class="fl"><span>${l}</span><input data-c="${k}" value="${esc(c[k]||'')}"></label>`).join('')}</div></div>`}
function ctaHtml(c){return`<div class="ctarow" data-id="${c.id}"><select data-c="objetivo" class="st" aria-label="Objetivo do CTA">${CTA_OBJ.map(o=>`<option${o===c.objetivo?' selected':''}>${o}</option>`).join('')}</select><input data-c="texto" value="${esc(c.texto||'')}" placeholder="Ex.: Salva pra testar amanhã" aria-label="Texto do CTA"><button class="btn sm ghost icon" data-a="ctaDel" aria-label="Remover CTA">${ic('x',16)}</button></div>`}
function readRot(id){
  const r=get('roteiros',id),v=k=>$('r_'+k).value.trim();
  const etapasOn=[...document.querySelectorAll('.etOn:checked')].map(i=>i.value),est={};for(const[k]of ETAPAS_ROT)est[k]=$('e_'+k).value;
  const cenas=[...document.querySelectorAll('#cenas .cena')].map(el=>{const c={id:el.dataset.id};el.querySelectorAll('[data-c]').forEach(i=>{const k=i.dataset.c;c[k]=i.type==='checkbox'?i.checked:k==='duracao'?(i.value===''?null:Math.max(0,+i.value)):i.value});return c});
  const ctas=[...document.querySelectorAll('#ctas .ctarow')].map(el=>({id:el.dataset.id,objetivo:el.querySelector('[data-c=objetivo]').value,texto:el.querySelector('[data-c=texto]').value}));
  return{...r,titulo:v('titulo')||r.titulo,jobId:v('jobId'),formato:v('formato'),duracaoAlvo:v('duracaoAlvo'),status:v('status'),etapasOn,estrutura:est,cenas,ctas};
}
const snapOf=r=>({titulo:r.titulo,estrutura:r.estrutura,etapasOn:r.etapasOn,cenas:r.cenas,ctas:r.ctas,status:r.status,formato:r.formato});
let dirty=false;
export function rotSave(id,quiet){
  if(!$('rot'))return;const old=get('roteiros',id);if(!old)return;const r=readRot(id);
  if(r.status==='Aprovado'&&old.status!=='Aprovado')r.aprovadoEm=today();
  if(r.jobId!==old.jobId){const j=get('jobs',r.jobId);if(j){r.marca=empNome(j.empresaId);r.campanha=j.campanha;r.produto=j.produto||r.produto}}
  save('roteiros',r,old.status!==r.status?`Status: ${r.status}`:'Roteiro editado');dirty=false;const d=$('dirty');if(d)d.hidden=true;if(!quiet)toast(r.status==='Aprovado'&&old.status!=='Aprovado'&&r.jobId?'Roteiro aprovado. O job avançou para “Roteiro aprovado”.':'Roteiro salvo.');
}
export const rotDirty=()=>dirty;
function bindRoteiro(id){
  const root=$('rot');if(!root)return;dirty=false;
  root.addEventListener('input',e=>{dirty=true;$('dirty').hidden=false;if(e.target.dataset.c==='duracao'){$('totDur').textContent=[...document.querySelectorAll('[data-c=duracao]')].reduce((s,i)=>s+(+i.value||0),0)+'s'}});
  root.addEventListener('change',e=>{dirty=true;$('dirty').hidden=false;if(e.target.classList.contains('etOn')){document.querySelector(`.etf[data-k="${e.target.value}"]`).hidden=!e.target.checked}if(e.target.id==='gPick'&&e.target.value){const g=get('ganchos',e.target.value);$('e_gancho').value=g.texto;save('ganchos',{...g,roteiroId:id});e.target.value=''}});
}
function versao(id){
  openModal(`<h2 id="mTitle">Salvar nova versão</h2><p class="small muted">A versão atual fica guardada no histórico e o roteiro passa para a próxima versão.</p><label class="fl full"><span>O que mudou?</span><input id="vNota" data-focus placeholder="Ex.: ajustes pedidos pela marca"></label><div class="mfoot"><button class="btn ghost" data-close>Cancelar</button><button class="btn pri" id="vOk">Salvar versão</button></div>`);
  $('vOk').onclick=()=>{rotSave(id,true);const r=get('roteiros',id);const n=r.versao||1;save('roteiros',{...r,versoes:[...(r.versoes||[]),{n,t:Date.now(),nota:$('vNota').value.trim(),snap:JSON.parse(JSON.stringify(snapOf(r)))}],versao:n+1},`Versão ${n} guardada; agora editando v${n+1}`);closeModal();toast(`Versão ${n} guardada.`)};
}
function comparar(id,n){
  if($('rot'))rotSave(id,true);const r=get('roteiros',id),v=(r.versoes||[]).find(x=>x.n===n);if(!v)return;const a=v.snap,b=snapOf(r);
  const rows=[];const cmp=(l,x,y)=>{if(String(x??'')!==String(y??''))rows.push(`<tr><th>${esc(l)}</th><td class="old">${esc(x||'—')}</td><td class="new">${esc(y||'—')}</td></tr>`)};
  cmp('Título',a.titulo,b.titulo);cmp('Status',a.status,b.status);for(const[k,l]of ETAPAS_ROT)cmp(l,a.estrutura?.[k],b.estrutura?.[k]);
  const mx=Math.max(a.cenas?.length||0,b.cenas?.length||0);for(let i=0;i<mx;i++){const ca=a.cenas?.[i]||{},cb=b.cenas?.[i]||{};for(const[k,l]of CENA_COLS)cmp(`Cena ${i+1} · ${l}`,k==='broll'?(ca[k]?'sim':''):ca[k],k==='broll'?(cb[k]?'sim':''):cb[k])}
  cmp('CTAs',(a.ctas||[]).map(c=>`${c.objetivo}: ${c.texto}`).join(' | '),(b.ctas||[]).map(c=>`${c.objetivo}: ${c.texto}`).join(' | '));
  openModal(`<h2 id="mTitle">v${n} × atual (v${r.versao})</h2>${rows.length?`<div class="scroll"><table class="tbl diff"><thead><tr><th>Campo</th><th>v${n}</th><th>Atual</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`:'<p>Nenhuma diferença.</p>'}<div class="mfoot"><button class="btn" data-close>Fechar</button></div>`,{wide:true});
}
function dupVersao(id,n){const r=get('roteiros',id),v=(r.versoes||[]).find(x=>x.n===n);const nr=save('roteiros',{...r,...JSON.parse(JSON.stringify(v.snap)),id:uid(),titulo:`${v.snap.titulo} (cópia da v${n})`,status:'Rascunho',versao:1,versoes:[],comentarios:[],analises:[],hist:[],aprovadoEm:''},`Duplicado da v${n} de “${r.titulo}”`);toast('Cópia criada.');go('roteiro',nr.id)}

/* ---------- lista da Criação ---------- */
/* Lista de roteiros com prévia ao lado */
function rotSplit(rs){
  let id=U('crSel','');if(!rs.some(r=>r.id===id))id=rs[0].id;const r=get('roteiros',id);
  const dt=x=>new Date(x).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit'});
  const item=x=>`<button class="ritem" data-a="setU" data-k="crSel" data-v="${x.id}" aria-pressed="${x.id===id}"><b>${esc(x.titulo)}${ex(x)}</b><small>${esc(x.marca||'Sem marca')} · ${esc(x.status)} · v${x.versao||1} · ${dt(x.upd)}</small></button>`;
  const on=r.etapasOn||ETAPAS_ROT.map(x=>x[0]),cen=r.cenas||[],tot=cen.reduce((s,c)=>s+(+c.duracao||0),0);
  const et=ETAPAS_ROT.filter(([k])=>on.includes(k)).map(([k,l])=>`<li><div><b>${l}</b><span>${r.estrutura?.[k]?esc(r.estrutura[k]):'<i>não preenchido</i>'}</span></div></li>`).join('');
  const prev=`<section class="panel rprev"><div class="ph"><div><h2>${esc(r.titulo)}</h2><p class="small muted">${esc(r.marca||'Sem marca')}${r.campanha?' · '+esc(r.campanha):''}${r.formato?' · '+esc(r.formato):''}</p></div><button class="btn pri sm" data-a="go" data-r="roteiro" data-arg="${r.id}">Abrir e editar</button></div>
  <dl class="kv rk"><dt>Status</dt><dd>${tag(r.status,r.status==='Aprovado'?'ok':'')}</dd><dt>Versão</dt><dd>v${r.versao||1}</dd><dt>Cenas</dt><dd>${cen.length}${tot?` · ${tot}s no total`:''}</dd><dt>Atualizado</dt><dd>${new Date(r.upd).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})}</dd></dl>
  <h3 class="lgh">Estrutura</h3><ol class="etlist">${et}</ol></section>`;
  return`<div class="split"><div class="rlist">${rs.map(item).join('')}</div>${prev}</div>`;
}
export function viewCriacao(){
  const sub=U('crSub','roteiros');
  const tabs=[['roteiros','Campanhas e roteiros'],['briefings','Briefings'],['ganchos','Banco de ganchos']];
  let body='';
  if(sub==='roteiros'){
    const f=U('crF',{}),q=norm(f.q);
    let rs=list('roteiros').filter(r=>(!f.emp||get('jobs',r.jobId)?.empresaId===f.emp)&&(!f.job||r.jobId===f.job)&&(!f.st||r.status===f.st)&&(!f.fmt||norm(r.formato).includes(norm(f.fmt)))&&(!f.de||new Date(r.upd).toISOString().slice(0,10)>=f.de)&&(!q||norm(`${r.titulo} ${r.marca} ${r.campanha} ${r.produto}`).includes(q))).sort((a,b)=>b.upd-a.upd);
    body=`<div class="filters"><input type="search" placeholder="Buscar por título, marca ou produto" value="${esc(f.q||'')}" data-f="crF.q" aria-label="Buscar roteiros"><select data-f="crF.emp" aria-label="Empresa"><option value="">Todas as empresas</option>${list('empresas').map(e=>`<option value="${e.id}"${f.emp===e.id?' selected':''}>${esc(e.nome)}</option>`).join('')}</select><select data-f="crF.job" aria-label="Campanha"><option value="">Todas as campanhas</option>${jobOpts().map(([v,l])=>`<option value="${v}"${f.job===v?' selected':''}>${esc(l)}</option>`).join('')}</select><select data-f="crF.st" aria-label="Status"><option value="">Todos os status</option>${ROT_ST.map(s=>`<option${s===f.st?' selected':''}>${s}</option>`).join('')}</select><input data-f="crF.fmt" placeholder="Formato" value="${esc(f.fmt||'')}" aria-label="Formato"><details class="more"${f.de?' open':''}><summary>Período</summary><label class="inl">Editado desde <input type="date" data-f="crF.de" value="${esc(f.de||'')}"></label></details></div>`+
    (rs.length?rotSplit(rs):empty(list('roteiros').length?'Nenhum roteiro com esses filtros.':'Nenhum roteiro ainda. Comece pelo briefing: organize o raciocínio, crie abordagens e depois escreva o roteiro.','<button class="btn pri" data-a="newBriefing">Novo briefing</button>'));
  }else if(sub==='briefings'){
    const bs=list('briefings').sort((a,b)=>b.upd-a.upd);
    body=bs.length?`<div class="cards">${bs.map(b=>`<article class="card" data-a="go" data-r="briefing" data-arg="${b.id}" tabindex="0"><span class="selo soft">Briefing</span>${ex(b)}<h3>${esc(b.campanha||b.produto||'Sem título')}</h3><p class="meta">${esc(b.marca||'—')}${b.jobId?' · job vinculado':''}</p><p class="meta">${(b.abordagens||[]).length} abordagem(ns) · ${Object.values(b.analise||{}).filter(x=>x.t).length}/7 perguntas respondidas</p></article>`).join('')}</div>`:empty('Nenhum briefing cadastrado.','<button class="btn pri" data-a="newBriefing">Novo briefing</button>');
  }else{
    const fc=U('gcCat',''),gs=list('ganchos').filter(g=>!fc||g.categoria===fc).sort((a,b)=>b.criado-a.criado);
    body=`<div class="toolbar"><select data-f="gcCat" aria-label="Categoria"><option value="">Todas as categorias</option>${GANCHO_CAT.map(c=>`<option${c===fc?' selected':''}>${c}</option>`).join('')}</select><button class="btn pri" data-a="newGancho">${ic('plus',16)} Gancho</button></div>`+
    (gs.length?`<div class="cards">${gs.map(g=>`<article class="card"><span class="selo soft">${esc(g.categoria||'Gancho')}</span>${ex(g)}<p class="hook">“${esc(g.texto)}”</p>${g.obs?`<p class="meta">${esc(g.obs)}</p>`:''}<p class="meta">${g.roteiroId&&get('roteiros',g.roteiroId)?`Usado em <a href="#roteiro/${g.roteiroId}">${esc(get('roteiros',g.roteiroId).titulo)}</a>`:'Não associado a roteiro'}</p><div class="acts"><button class="btn sm" data-a="copyGancho" data-id="${g.id}">${ic('copy',16)} Copiar</button><button class="btn sm ghost" data-a="editGancho" data-id="${g.id}">Editar</button></div></article>`).join('')}</div>`:empty('Banco de ganchos vazio.'));
  }
  return head('Criação',`${pl(list('roteiros').length,'roteiro','roteiros')} · ${pl(list('briefings').length,'briefing','briefings')}`,`<button class="btn" data-a="newBriefing">Novo briefing</button><button class="btn pri" data-a="newRoteiro">${ic('plus',18)} Roteiro</button>`)+`<div class="tabs">${tabs.map(([v,l])=>`<button data-a="setU" data-k="crSub" data-v="${v}" aria-selected="${sub===v}">${l}</button>`).join('')}</div>`+body;
}
function editGancho(id,pre={}){const g=id?get('ganchos',id):{categoria:'Identificação',...pre};openForm({title:id?'Editar gancho':'Novo gancho',fields:[{k:'texto',l:'Gancho',t:'textarea',rows:3,req:true},{k:'categoria',l:'Categoria',t:'select',opts:GANCHO_CAT,blank:false},{k:'roteiroId',l:'Roteiro associado',t:'select',opts:()=>list('roteiros').map(r=>[r.id,r.titulo]),blank:'Nenhum'},{k:'obs',l:'Observações'}],data:g,onSave:o=>{save('ganchos',{...g,...o,id:id||uid()});toast('Gancho salvo.')},onDelete:id?()=>{const r=remove('ganchos',id);toast('Gancho excluído.',()=>restore('ganchos',r))}:null})}

/* ---------- IA ---------- */
async function aiBrief(id){
  const b=get('briefings',id);
  const prompt=`Analise este briefing de UGC para a criadora Bia Sobrinho ("Transformo briefing em conversa, não em publi"; visão estratégica da Administração, papo de amiga). Use SOMENTE informações do briefing; quando inferir algo, trate como hipótese. Não invente características, resultados ou benefícios do produto.
Briefing (JSON): ${JSON.stringify({...b,analise:undefined,abordagens:undefined,hist:undefined})}
Responda só com JSON: {"analise":{"objetivo":{"t":"","o":"marca|hipotese"},"desejo":{...},"situacao":{...},"beneficio":{...},"abordagem":{...},"mensagem":{...},"acao":{...}},"abordagens":[{"nome":"","categoria":"uma de: ${ABORD.join(', ')}","conceito":"","objetivo":"","justificativa":"","gancho":"","desenvolvimento":"","cta":""}]} com 3 abordagens diferentes, em português do Brasil, tom adulto, espontâneo e sem cara de anúncio.`;
  const v=await ai(prompt,{json:true,label:'Analisando o briefing'});if(!v)return;
  const an={...(b.analise||{})};for(const[k]of ANALISE){const x=v.analise?.[k];if(x&&x.t&&!an[k]?.t)an[k]={t:String(x.t),o:x.o==='marca'?'marca':'hipotese'}}
  const abs=(Array.isArray(v.abordagens)?v.abordagens:[]).slice(0,5).map(a=>({id:uid(),nome:String(a.nome||'Abordagem'),categoria:ABORD.includes(a.categoria)?a.categoria:'',conceito:String(a.conceito||''),objetivo:String(a.objetivo||''),justificativa:String(a.justificativa||''),gancho:String(a.gancho||''),desenvolvimento:String(a.desenvolvimento||''),cta:String(a.cta||''),ia:true}));
  save('briefings',{...b,analise:an,abordagens:[...(b.abordagens||[]),...abs]},'Sugestões de IA adicionadas');toast(`IA preencheu as perguntas vazias e sugeriu ${abs.length} abordagens. Revise antes de usar.`);
}
async function aiRot(id){
  rotSave(id,true);const r=get('roteiros',id),b=get('briefings',r.briefingId);
  const prompt=`Você revisa roteiros UGC da Bia Sobrinho (briefing em conversa, não em publi; tom adulto, próximo, divertido). Analise o roteiro abaixo${b?' considerando o briefing':''}. Seja específico e prático, em português do Brasil. Não invente informações do produto.
${b?`Briefing: ${JSON.stringify({objetivo:b.objConteudo||b.objCampanha,publico:b.publico,mensagem:b.mensagem,obrigatorias:b.obrigatorias,proibidas:b.proibidas})}\n`:''}Roteiro: ${JSON.stringify(snapOf(r))}
Responda em texto corrido curto com as seções: Gancho; Narrativa; Clareza da mensagem; CTA; Riscos (termos proibidos, promessas sem prova); Três ajustes recomendados.`;
  const t=await ai(prompt,{label:'Analisando o roteiro'});if(!t)return;
  save('roteiros',{...get('roteiros',id),analises:[...(r.analises||[]),{data:today(),v:r.versao||1,texto:t}]},'Análise de IA registrada');
  openModal(`<h2 id="mTitle">Análise do roteiro (IA)</h2><div class="obs">${esc(t)}</div><p class="small muted">${aiNote()}</p><div class="mfoot"><button class="btn" data-close>Fechar</button></div>`,{wide:true});
}

/* ---------- ações ---------- */
Object.assign(A,{
  newBriefing:el=>newBriefing(el.dataset.job||''),delBriefing:el=>confirmBox('Excluir briefing?','Os roteiros criados a partir dele continuam existindo.','Excluir',()=>{const r=remove('briefings',el.dataset.id);toast('Briefing excluído.',()=>restore('briefings',r));go('criacao')}),
  newAbord:el=>editAbord(el.dataset.id),editAbord:el=>editAbord(el.dataset.id,el.dataset.ab),abordRot:el=>newRoteiro({briefingId:el.dataset.id,abordagemId:el.dataset.ab}),
  newRoteiro:el=>newRoteiro({jobId:el.dataset.job||''}),rotSave:el=>rotSave(el.dataset.id),rotVersao:el=>versao(el.dataset.id),rotCmp:el=>comparar(el.dataset.id,+el.dataset.n),rotDup:el=>dupVersao(el.dataset.id,+el.dataset.n),
  delRoteiro:el=>confirmBox('Excluir roteiro?','Todas as versões dele também serão excluídas.','Excluir',()=>{dirty=false;const r=remove('roteiros',el.dataset.id);toast('Roteiro excluído.',()=>restore('roteiros',r));go('criacao')}),
  addCena:()=>{const w=$('cenas');w.insertAdjacentHTML('beforeend',cenaHtml(blankCena(),w.children.length));renum();dirty=true;$('dirty').hidden=false},
  cenaDel:el=>{el.closest('.cena').remove();renum();dirty=true;$('dirty').hidden=false},
  cenaUp:el=>{const c=el.closest('.cena');if(c.previousElementSibling)c.parentNode.insertBefore(c,c.previousElementSibling);renum();dirty=true;$('dirty').hidden=false},
  cenaDown:el=>{const c=el.closest('.cena');if(c.nextElementSibling)c.parentNode.insertBefore(c.nextElementSibling,c);renum();dirty=true;$('dirty').hidden=false},
  addCta:()=>{$('noCta')?.remove();$('ctas').insertAdjacentHTML('beforeend',ctaHtml({id:uid(),objetivo:'Comentários',texto:''}));dirty=true;$('dirty').hidden=false},
  ctaDel:el=>{el.closest('.ctarow').remove();dirty=true;$('dirty').hidden=false},
  addCom:el=>{const t=$('newCom').value.trim();if(!t){toast('Escreva o comentário.');return}rotSave(el.dataset.id,true);const r=get('roteiros',el.dataset.id);save('roteiros',{...r,comentarios:[...(r.comentarios||[]),{t:Date.now(),v:r.versao||1,texto:t}]},'Comentário adicionado');toast('Comentário adicionado.')},
  saveGancho:el=>{const t=$('e_gancho').value.trim();if(!t){toast('Escreva o gancho primeiro.');return}editGancho(null,{texto:t,roteiroId:el.dataset.id})},
  newGancho:()=>editGancho(),editGancho:el=>editGancho(el.dataset.id),copyGancho:el=>copyText(get('ganchos',el.dataset.id).texto),
  aiBrief:el=>aiBrief(el.dataset.id),aiRot:el=>aiRot(el.dataset.id),
});
function renum(){document.querySelectorAll('#cenas .cena .cn b').forEach((b,i)=>b.textContent=`Cena ${i+1}`)}
export const binders={briefing:bindBriefing,roteiro:bindRoteiro};
