/* agenda.js — Calendário, Abordagem (CRM) e Planner de conteúdo */
import {D,list,get,save,remove,restore,uid,esc,br,brShort,today,nowBR,isKey,norm,addDays,dow,kParse,kFrom,tmin,hhmm,dur,pad,daysBetween,monthKey,monthLabel,
 DW,DWS,MES,ATV_T,POST_ST,POST_F,POST_P,OBJETIVOS,IDEA_ST,PROSP_ST,CANAIS,MODELO_T,BANK,UNIV,empNome,jobNome,entAberta,dueInfo,ideaSel} from './core.js';
import {openForm,openModal,closeModal,confirmBox,toast,tag,ex,empty,linkOut,stat,bars,ic,copyText,$} from './ui.js';
import {A,R,go,U,setU,rerender} from './nav.js';
import {head,editEmpresa,editJob,editEntrega,contatoRow} from './jobs.js';

/* ================= CALENDÁRIO ================= */
const W=()=>[D.cfg.janela[0]*60,D.cfg.janela[1]*60];
const atvEnd=i=>{const s=tmin(i.inicio);if(s==null)return null;const e=tmin(i.fim);return e!=null&&e>s?e:s+(i.tipo==='Mentoria'?90:60)};
const entEnd=i=>{const s=tmin(i.inicio);if(s==null)return null;const e=tmin(i.fim);return e!=null&&e>s?e:s+60};
/* Itens do calendário: leem direto das áreas de origem (sem cópias) */
export function calItems(k){
  const out=[];
  for(const a of list('atividades'))if(a.date===k)out.push({kind:'atv',id:a.id,date:k,t:a.inicio,titulo:a.titulo,sub:a.tipo,rec:a});
  for(const e of list('entregas'))if(e.dataPrevista===k&&e.status!=='Cancelado')out.push({kind:'ent',id:e.id,date:k,t:e.inicio,titulo:`${empNome(get('jobs',e.jobId)?.empresaId)} · ${e.nome}`,sub:e.status,rec:e});
  for(const p of list('posts'))if(p.date===k&&p.status!=='Cancelado')out.push({kind:'post',id:p.id,date:k,t:p.hora,titulo:p.titulo,sub:`${p.plataforma} · ${p.status}`,rec:p});
  for(const i of list('ideias'))if(i.date===k&&ideaSel(i))out.push({kind:'idea',id:i.id,date:k,t:'',titulo:i.titulo,sub:'Ideia selecionada',rec:i});
  return out.sort((a,b)=>(tmin(a.t)??9999)-(tmin(b.t)??9999));
}
const passF=(it,f)=>f==='tudo'||f===it.kind;
export function freeCalc(k){
  const[W0,W1]=W(),N=nowBR();
  const o={past:false,closed:false,lo:W0,busy:0,ent:0,free:0,arr:null,wins:[],untimed:[]};
  if(k<N.date){o.past=true;return o}
  if(k===N.date)o.lo=Math.max(W0,Math.min(W1,N.min));
  if(o.lo>=W1)o.closed=true;
  const arr=new Uint8Array(W1-W0),rank={1:2,2:1,3:3};
  for(const it of calItems(k)){
    let s=null,e=null,c=0;
    if(it.kind==='atv'){s=tmin(it.rec.inicio);e=atvEnd(it.rec);c=it.rec.done?2:1}
    else if(it.kind==='ent'){s=tmin(it.rec.inicio);e=entEnd(it.rec);c=3}
    else continue;
    if(s==null){o.untimed.push(it);continue}
    for(let m=Math.max(s,W0);m<Math.min(e,W1);m++){const x=m-W0;if(rank[c]>(rank[arr[x]]||0))arr[x]=c}
  }
  o.arr=arr;let run=null;
  for(let m=o.lo;m<W1;m++){const v=arr[m-W0];if(v){o.busy++;if(v===3)o.ent++;if(run){o.wins.push(run);run=null}}else{o.free++;if(run)run.e=m+1;else run={s:m,e:m+1}}}
  if(run)o.wins.push(run);return o;
}
export function freeLabel(c){if(c.past)return{t:'Já passou',cls:''};if(c.closed)return{t:'Dia encerrado',cls:''};if(c.busy===0)return{t:'Dia livre',cls:'free'};if(c.free<60)return{t:'Dia cheio',cls:'full'};return{t:`${dur(c.free)} livres`,cls:''}}
const mk=k=>`<i class="mk ${({ent:'t',atv:'s',post:'c',idea:'d'})[k]}" aria-hidden="true"></i>`;
function markers(k,f){const c={ent:0,atv:0,post:0,idea:0};for(const i of calItems(k))if(passF(i,f))c[i.kind]++;return`<span class="mks">${['ent','atv','post','idea'].filter(x=>c[x]).map(x=>`<span>${mk(x)}<span class="n">${c[x]}</span></span>`).join('')}</span>`}
export const atvFields=()=>[{k:'titulo',l:'Título',req:true},{k:'tipo',l:'Tipo',t:'select',opts:ATV_T,blank:false},{k:'date',l:'Data',t:'date',req:true},{k:'local',l:'Local'},{k:'inicio',l:'Horário inicial',t:'time'},{k:'fim',l:'Horário final',t:'time',hint:'Vazio: Mentoria 1h30, demais 1h'},{k:'done',l:'Status',t:'check',cl:'Concluída'},{k:'obs',l:'Observações',t:'textarea'}];
export function editAtv(id,pre={}){
  const a=id?get('atividades',id):{tipo:'Gravação',date:U('calSel',today()),...pre};
  openForm({title:id?'Editar atividade':'Nova atividade',fields:atvFields(),data:a,
    onSave:o=>{if(o.fim&&!o.inicio)return'Informe o horário inicial junto com o final.';if(o.inicio&&o.fim&&tmin(o.fim)<=tmin(o.inicio))return'O horário final precisa ser depois do inicial.';save('atividades',{...a,...o,id:id||uid()});setU('calSel',o.date,false);toast('Atividade salva.')},
    onDelete:id?()=>{const r=remove('atividades',id);toast('Atividade excluída.',()=>restore('atividades',r))}:null});
}
function openCalItem(kind,id){if(kind==='atv')editAtv(id);else if(kind==='ent')editEntrega(id);else if(kind==='post')editPost(id);else editIdea(id)}
export function viewCalendario(){
  const f=U('calF','tudo'),v=U('calV','semana'),N=nowBR();let sel=U('calSel',N.date);if(!isKey(sel))sel=N.date;
  const fl=[['tudo','Tudo'],['atv','Atividades'],['ent','Entregas de marcas'],['post','Postagens'],['idea','Ideias selecionadas']];
  let cal='';
  if(v==='semana'){const ws=addDays(sel,-dow(sel)),days=[...Array(7)].map((_,i)=>addDays(ws,i));
    cal=`<div class="ph"><h2>Semana de ${brShort(ws)} a ${brShort(days[6])}</h2><span class="small muted">clique num dia para ver os detalhes</span></div><div class="calsw">${timeGrid(days,sel,f)}<div class="week">${days.map(k=>{const l=freeLabel(freeCalc(k));return`<button class="day${k===N.date?' today':''}" data-a="calSel" data-d="${k}" aria-pressed="${k===sel}"><span class="dw">${DWS[dow(k)]}</span><span class="dn">${+k.slice(8)}</span>${markers(k,f)}<span class="fl ${l.cls}">${l.t}</span></button>`}).join('')}</div></div>`}
  else if(v==='mes'){const[y,m]=sel.split('-').map(Number),first=`${y}-${pad(m)}-01`,start=addDays(first,-dow(first)),last=kFrom(Date.UTC(y,m,0));const cells=[];for(let k=start;k<=last||dow(k)!==0;k=addDays(k,1))cells.push(k);
    const c={atv:0,ent:0,post:0,idea:0};for(let k=first;k<=last;k=addDays(k,1))for(const i of calItems(k))if(passF(i,f))c[i.kind]++;
    cal=`<div class="ph"><h2 style="text-transform:capitalize">${MES[m-1]} ${y}</h2><p class="small">${[['atv','atividades'],['ent','entregas'],['post','postagens'],['idea','ideias selecionadas']].filter(x=>f==='tudo'||f===x[0]).map(x=>`${mk(x[0])} ${c[x[0]]} ${x[1]}`).join(' · ')}</p></div><div class="mhead">${DWS.map(d=>`<div>${d}</div>`).join('')}</div><div class="month">${cells.map(k=>`<button class="mc${monthKey(k)!==monthKey(first)?' out':''}${k===N.date?' today':''}" data-a="calSel" data-d="${k}" aria-pressed="${k===sel}" aria-label="${br(k)}"><b>${+k.slice(8)}</b>${markers(k,f)}</button>`).join('')}</div>`}
  else{const from=N.date,to=addDays(N.date,30);const g=[];for(let k=from;k<=to;k=addDays(k,1)){const its=calItems(k).filter(i=>passF(i,f));if(its.length)g.push([k,its])}
    const late=list('entregas').filter(e=>entAberta(e)&&isKey(e.dataPrevista)&&e.dataPrevista<N.date);
    cal=`<div class="ph"><h2>Próximos 30 dias</h2></div>${late.length&&(f==='tudo'||f==='ent')?`<h3 class="late-t">Entregas atrasadas</h3>${late.map(e=>`<button class="lrow" data-a="calOpen" data-k="ent" data-id="${e.id}"><span class="tm">${brShort(e.dataPrevista)}</span>${mk('ent')}<span class="tt">${esc(empNome(get('jobs',e.jobId)?.empresaId))} · ${esc(e.nome)}</span></button>`).join('')}`:''}
    ${g.length?g.map(([k,its])=>`<div class="lgroup"><h3>${DW[dow(k)]}, ${br(k)}${k===N.date?' · hoje':''}</h3>${its.map(i=>`<button class="lrow" data-a="calOpen" data-k="${i.kind}" data-id="${i.id}"><span class="tm">${i.t?esc(i.t):'—'}</span>${mk(i.kind)}<span class="tt">${esc(i.titulo)}${ex(i.rec)}<br><span class="small muted">${esc(i.sub||'')}</span></span></button>`).join('')}</div>`).join(''):empty('Nada marcado nos próximos 30 dias com esse filtro.')}`}
  const legend=`<div class="legend">${mk('ent')} entrega de marca ${mk('atv')} atividade ${mk('post')} postagem ${mk('idea')} ideia selecionada</div>`;
  return head('Calendário',`Horário de Brasília · horas livres contadas entre ${pad(D.cfg.janela[0])}h e ${pad(D.cfg.janela[1])}h`,`<div class="seg">${[['semana','Semana'],['mes','Mês'],['lista','Próximos dias']].map(([x,l])=>`<button data-a="setU" data-k="calV" data-v="${x}" aria-pressed="${v===x}">${l}</button>`).join('')}</div><button class="btn pri" data-a="newAtv">${ic('plus',18)} Atividade</button>`)+
  `<div class="chips">${fl.map(([x,l])=>`<button class="chip" data-a="setU" data-k="calF" data-v="${x}" aria-pressed="${f===x}">${l}</button>`).join('')}<span class="nav3"><button class="btn sm" data-a="calNav" data-s="-1" aria-label="Anterior">‹</button><button class="btn sm" data-a="calSel" data-d="${N.date}">Hoje</button><button class="btn sm" data-a="calNav" data-s="1" aria-label="Próximo">›</button></span></div>
  ${v==='semana'?`<section class="panel">${cal}${legend}</section><div class="cols2 cal"><div class="colA">${freePanel(sel)}${next7(sel)}</div><div class="colB">${dayPanel(sel,f)}</div></div>`:`<div class="cols2 cal"><div class="colA"><section class="panel">${cal}${legend}</section>${freePanel(sel)}${next7(sel)}</div><div class="colB">${dayPanel(sel,f)}</div></div>`}`;
}
/* Semana em grade de horários (desktop). No celular aparece a faixa de dias. */
function timeGrid(days,sel,f){
  const[W0,W1]=W(),HH=44,N=nowBR(),px=m=>((m-W0)/60*HH).toFixed(1);
  const hrs=[];for(let h=W0/60;h<W1/60;h++)hrs.push(`<span style="top:${(h-W0/60)*HH}px">${pad(h)}h</span>`);
  const hd=days.map(k=>{const l=freeLabel(freeCalc(k));return`<button class="hd${k===N.date?' today':''}" data-a="calSel" data-d="${k}" aria-pressed="${k===sel}"><span class="dw">${DWS[dow(k)]}</span><span class="dn">${+k.slice(8)}</span><span class="fl ${l.cls}">${l.t}</span></button>`}).join('');
  const span=i=>{let s=null,e=null;if(i.kind==='atv'){s=tmin(i.rec.inicio);e=atvEnd(i.rec)}else if(i.kind==='ent'){s=tmin(i.rec.inicio);e=entEnd(i.rec)}else if(i.kind==='post'){s=tmin(i.rec.hora);e=s==null?null:s+30}return s==null?null:{s:Math.max(s,W0),e:Math.min(e,W1)}};
  const ad=[],cols=[];
  for(const k of days){
    const its=calItems(k).filter(i=>passF(i,f)),allday=[],timed=[];
    for(const i of its){const sp=span(i);if(sp&&sp.e>sp.s)timed.push({...i,...sp});else allday.push(i)}
    ad.push(`<div class="ad">${allday.map(i=>`<button class="chipev ${i.kind}" data-a="calOpen" data-k="${i.kind}" data-id="${i.id}" title="${esc(i.titulo)}">${esc(i.titulo)}</button>`).join('')}</div>`);
    timed.sort((a,b)=>a.s-b.s||b.e-a.e);const lanes=[];
    for(const x of timed){let l=lanes.findIndex(e=>e<=x.s);if(l<0){l=lanes.length;lanes.push(0)}lanes[l]=x.e;x.l=l}
    for(const x of timed){const ov=timed.filter(y=>y.s<x.e&&y.e>x.s);x.n=Math.max(...ov.map(y=>y.l))+1}
    const done=i=>(i.kind==='atv'&&i.rec.done)||(i.kind==='ent'&&!entAberta(i.rec))||(i.kind==='post'&&i.rec.status==='Publicado');
    const evs=timed.map(x=>`<button class="ev ${x.kind}${done(x)?' done':''}" style="top:${px(x.s)}px;height:${Math.max(18,(x.e-x.s)/60*HH-2).toFixed(1)}px;left:calc(${(x.l/x.n*100).toFixed(2)}% + 2px);width:calc(${(100/x.n).toFixed(2)}% - 4px)" data-a="calOpen" data-k="${x.kind}" data-id="${x.id}" title="${esc(x.titulo)}"><b>${esc(x.titulo)}</b><small>${hhmm(x.s)}–${hhmm(x.e)}</small></button>`).join('');
    const past=k<N.date?`<div class="past" style="height:100%"></div>`:k===N.date&&N.min>W0?`<div class="past" style="height:${px(Math.min(N.min,W1))}px"></div>`:'';
    const now=k===N.date&&N.min>=W0&&N.min<W1?`<div class="now" style="top:${px(N.min)}px"></div>`:'';
    cols.push(`<div class="col${k===N.date?' today':''}" style="--hh:${HH}px;height:${(W1-W0)/60*HH}px">${past}${now}${evs}</div>`);
  }
  return`<div class="tg" role="grid" aria-label="Semana em horários"><div class="corner"></div>${hd}<div class="adl">sem horário</div>${ad.join('')}<div class="hrs" style="height:${(W1-W0)/60*HH}px">${hrs.join('')}</div>${cols.join('')}</div>`;
}
function dayPanel(k,f){
  const its=calItems(k).filter(i=>passF(i,f)),N=nowBR();
  const sec=(kind,t,emp)=>{if(f!=='tudo'&&f!==kind)return'';const l=its.filter(i=>i.kind===kind);return`<div class="sec"><div class="sech">${mk(kind)}${t}<span class="n">${l.length}</span></div>${l.length?l.map(i=>calCard(i)).join(''):`<p class="small muted">${emp}</p>`}</div>`};
  return`<section class="panel"><div class="ph"><h2>${k===N.date?'Hoje':DW[dow(k)].replace(/^./,c=>c.toUpperCase())}, ${br(k)}</h2><button class="btn sm pri" data-a="newAtv" data-d="${k}">+ Atividade</button></div>
  ${sec('ent','Entregas de marcas','Nenhuma entrega neste dia.')}${sec('atv','Atividades','Nenhuma atividade.')}${sec('post','Postagens','Nenhuma postagem planejada.')}${sec('idea','Ideias selecionadas','Nenhuma ideia selecionada com esta data.')}</section>`;
}
function calCard(i){
  const r=i.rec;
  if(i.kind==='ent'){const j=get('jobs',r.jobId);return`<article class="card ent"><span class="selo">Entrega de marca</span>${ex(r)}<div class="ttl">${esc(i.titulo)}</div><p class="meta">${esc(j?.campanha||'')} · ${esc(r.formato)} · ${r.inicio?`${esc(r.inicio)}–${hhmm(entEnd(r))}`:'<span class="nohr">Horário não definido</span>'}</p><p class="meta">${esc(r.status)}</p><div class="acts"><button class="btn sm" data-a="go" data-r="job" data-arg="${r.jobId}">Abrir job</button><button class="btn sm ghost" data-a="editEntrega" data-id="${r.id}">Editar</button></div></article>`}
  if(i.kind==='atv')return`<article class="card${r.done?' done':''}"><div class="ttl">${mk('atv')} ${esc(r.titulo)}${ex(r)}${r.done?tag('Concluída','ok'):''}</div><p class="meta">${esc(r.tipo)} · ${r.inicio?`${esc(r.inicio)}–${hhmm(atvEnd(r))}${r.fim?'':' (duração padrão)'}`:'<span class="nohr">Horário não definido</span>'}${r.local?' · '+esc(r.local):''}</p>${r.obs?`<p class="obs">${esc(r.obs)}</p>`:''}<div class="acts"><button class="btn sm ${r.done?'':'ok'}" data-a="atvDone" data-id="${r.id}">${r.done?'Reabrir':'Marcar como concluída'}</button><button class="btn sm ghost" data-a="editAtv" data-id="${r.id}">Editar</button></div></article>`;
  if(i.kind==='post')return`<article class="card"><div class="ttl">${mk('post')} ${esc(r.titulo)}${ex(r)}</div><p class="meta">${r.hora?esc(r.hora):'<span class="nohr">Horário não definido</span>'} · ${esc(r.plataforma)} · ${esc(r.formato)} · ${esc(r.status)}</p><div class="acts"><button class="btn sm ghost" data-a="editPost" data-id="${r.id}">Abrir postagem</button></div></article>`;
  return`<article class="card idea sel"><div class="ttl">${mk('idea')} ${esc(r.titulo)}${ex(r)}</div><p class="meta">“${esc(r.gancho||'')}”</p><div class="acts"><button class="btn sm ghost" data-a="editIdea" data-id="${r.id}">Abrir ideia</button></div></article>`;
}
function freePanel(k){
  const c=freeCalc(k),[W0,W1]=W(),tot=W1-W0;
  const h=`<section class="panel"><div class="ph"><h2>Horários disponíveis</h2><p>${br(k)} · ${pad(D.cfg.janela[0])}h–${pad(D.cfg.janela[1])}h</p></div>`;
  if(c.past)return h+'<p class="small muted">Esse dia já passou. A disponibilidade é calculada só para hoje e dias futuros.</p>'+crit()+'</section>';
  const segs=[];if(c.lo>W0)segs.push({c:'p',s:W0,e:c.lo});let cur=null;
  for(let m=c.lo;m<W1;m++){const v=c.arr[m-W0];if(cur&&cur.c===v)cur.e=m+1;else{cur={c:v,s:m,e:m+1};segs.push(cur)}}
  const nm={0:'livre',1:'atividade',2:'concluída',3:'entrega',p:'já passou'};
  const wins=c.wins.filter(w=>w.e-w.s>=15);
  const ticks=[0,.25,.5,.75,1].map(x=>`${pad(Math.round((W0+x*tot)/60))}h`);
  return h+`<div class="tl" role="img" aria-label="${dur(c.busy)} ocupadas e ${dur(c.free)} livres">${segs.map(s=>`<div class="${s.c==='p'?'segp':s.c?'seg'+s.c:''}" style="width:${((s.e-s.s)/tot*100).toFixed(3)}%" title="${hhmm(s.s)}–${hhmm(s.e)} · ${nm[s.c]}"></div>`).join('')}</div><div class="ticks">${ticks.map(t=>`<span>${t}</span>`).join('')}</div>
  <div class="legend"><span><i class="sw" style="background:var(--free)"></i>livre</span><span><i class="sw" style="background:var(--atv)"></i>atividade</span><span><i class="sw" style="background:var(--ent)"></i>entrega</span><span><i class="sw" style="background:var(--ok)"></i>concluída</span></div>
  <div class="nums"><div><b>${dur(c.busy)}</b><span>ocupadas</span></div><div class="f"><b>${dur(c.free)}</b><span>livres</span></div><div class="e"><b>${dur(c.ent)}</b><span>comprometidas com entregas</span></div></div>
  <h3>${c.closed?'A janela do dia já encerrou.':wins.length?'Janelas para gravar, editar ou produzir':'Nenhuma janela livre de 15 minutos ou mais.'}</h3>
  <div class="wins">${wins.map(w=>`<button class="win" data-a="winAtv" data-d="${k}" data-s="${w.s}" data-e="${w.e}">${hhmm(w.s)}–${hhmm(w.e)} · ${dur(w.e-w.s)} livre<small>Criar atividade</small></button>`).join('')}</div>
  ${c.untimed.length?`<p class="small" style="margin-top:10px"><span class="nohr">Horário não definido:</span> ${c.untimed.map(i=>esc(i.titulo)).join(', ')}. Não entram no cálculo.</p>`:''}${crit()}</section>`;
}
const crit=()=>`<details class="crit"><summary>Como o cálculo é feito</summary><ul><li>Janela do dia: ${pad(D.cfg.janela[0])}h às ${pad(D.cfg.janela[1])}h (ajustável em Configurações).</li><li>Hoje, só conta o tempo a partir de agora.</li><li>Só itens com horário ocupam a agenda: atividades e entregas de marcas. Sem horário final, Mentoria dura 1h30, as demais atividades e as entregas 1h.</li><li>Horários sobrepostos contam uma vez: a conta é feita minuto a minuto.</li><li>Postagens e ideias não ocupam tempo. Atividades concluídas continuam ocupando o horário em que aconteceram.</li><li>Dia cheio: menos de 1h livre. Dia livre: nenhum compromisso com horário.</li></ul></details>`;
function next7(sel){const N=nowBR();return`<section class="panel"><h2>Próximos 7 dias · onde ainda cabe</h2><div class="next7">${[...Array(7)].map((_,i)=>{const k=addDays(N.date,i),c=freeCalc(k),l=freeLabel(c);return`<button class="n7" data-a="calSel" data-d="${k}" aria-pressed="${k===sel}"><span class="dw">${i?DW[dow(k)]:'hoje'}</span><b>${brShort(k)}</b><span class="h ${l.cls}">${c.closed?'0h':dur(c.free)}</span><span class="small muted">${l.t}</span></button>`}).join('')}</div></section>`}

/* ================= ABORDAGEM (CRM) ================= */
export const contatoFields=()=>[{k:'empresaId',l:'Empresa',t:'select',opts:()=>list('empresas').sort((a,b)=>a.nome.localeCompare(b.nome)).map(e=>[e.id,e.nome]),req:true},{k:'data',l:'Data do contato',t:'date',req:true},{k:'canal',l:'Canal utilizado',t:'select',opts:CANAIS},{k:'mensagem',l:'Mensagem enviada',t:'textarea'},{k:'resposta',l:'Resposta recebida',t:'textarea',hint:'Deixe vazio se ainda não respondeu'},{k:'proximaAcao',l:'Próxima ação'},{k:'followup',l:'Data do follow-up',t:'date'},{k:'feito',l:'Follow-up',t:'check',cl:'Já realizado'}];
export function editContato(id,pre={}){
  const c=id?get('contatos',id):{data:today(),...pre};
  openForm({title:id?'Editar contato':'Registrar contato',fields:contatoFields(),data:c,onSave:o=>{
    const rec=save('contatos',{...c,...o,id:id||uid()});const e=get('empresas',o.empresaId);
    if(e&&!id){const up={...e};if(!up.primeiraAbordagem)up.primeiraAbordagem=o.data;if(!up.pStatus||['Empresa identificada','Pesquisa realizada','Abordagem planejada'].includes(up.pStatus))up.pStatus=o.resposta?'Em negociação':'Aguardando resposta';else if(o.resposta&&['Aguardando resposta','Follow-up necessário','Primeiro contato realizado'].includes(up.pStatus))up.pStatus='Em negociação';save('empresas',up,`Contato registrado (${o.canal||'canal não informado'})`)}
    toast('Contato registrado.')},onDelete:id?()=>{const r=remove('contatos',id);toast('Contato excluído.',()=>restore('contatos',r))}:null});
}
const PFASES=[['Identificada',['Empresa identificada','Pesquisa realizada','Abordagem planejada']],['Abordada',['Primeiro contato realizado','Aguardando resposta','Follow-up necessário']],['Negociação',['Em negociação','Proposta enviada','Proposta aprovada']],['Fechada',['Job fechado']],['Sem interesse ou futuro',['Sem interesse','Contato futuro']]];
export function crmKPIs(){
  const ps=list('empresas').filter(e=>e.pStatus),cs=list('contatos');
  const comContato=new Set(cs.map(c=>c.empresaId)),comResp=new Set(cs.filter(c=>c.resposta).map(c=>c.empresaId));
  const prop=ps.filter(e=>['Proposta enviada','Proposta aprovada','Job fechado'].includes(e.pStatus)).length;
  const fech=ps.filter(e=>e.pStatus==='Job fechado').length;
  return{prospectadas:ps.length,abordagens:cs.length,taxaResp:comContato.size?comResp.size/comContato.size*100:null,propostas:prop,conversao:comContato.size?fech/comContato.size*100:null,
    potencial:ps.filter(e=>['Em negociação','Proposta enviada'].includes(e.pStatus)).reduce((s,e)=>s+(+e.valorPotencial||0),0),
    aguardando:ps.filter(e=>['Aguardando resposta','Primeiro contato realizado'].includes(e.pStatus)).length,negoc:ps.filter(e=>['Em negociação','Proposta enviada'].includes(e.pStatus)).length};
}
export function viewAbordagem(){
  const sub=U('crmSub','funil'),k=crmKPIs(),pc=v=>v==null?'—':`${v.toLocaleString('pt-BR',{maximumFractionDigits:0})}%`;
  const tabs=[['funil','Funil'],['lista','Empresas'],['follow','Follow-ups'],['modelos','Modelos de mensagem']];
  let body='';const ps=list('empresas').filter(e=>e.pStatus);
  if(sub==='funil')body=ps.length?`<div class="kanban k5">${PFASES.map(([s,sts],i)=>{const es=ps.filter(e=>sts.includes(e.pStatus));return`<section class="kcol f${[1,2,3,6,5][i]}"><h3>${esc(s)} <span class="muted">${es.length}</span></h3>${es.map(e=>`<article class="card" data-a="openEmpresa" data-id="${e.id}" tabindex="0"><b>${esc(e.nome)}</b>${ex(e)}<p class="meta">${esc(e.segmento||'')}${e.valorPotencial?' · '+Number(e.valorPotencial).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):''}</p><select class="st" data-a="pSt" data-id="${e.id}" aria-label="Status">${PROSP_ST.map(x=>`<option${x===e.pStatus?' selected':''}>${esc(x)}</option>`).join('')}</select></article>`).join('')||'<p class="empty-col">Nenhuma empresa nesta fase.</p>'}</section>`}).join('')}</div>`:empty('Nenhuma empresa em prospecção. Cadastre marcas que você quer abordar e acompanhe cada etapa até o job fechado.','<button class="btn pri" data-a="newProsp">Adicionar empresa</button>');
  else if(sub==='lista'){const q=norm(U('crmQ',''));const es=ps.filter(e=>!q||norm(e.nome+' '+e.segmento).includes(q));body=`<div class="filters"><input type="search" placeholder="Buscar" value="${esc(U('crmQ',''))}" data-f="crmQ" aria-label="Buscar empresas em prospecção"></div>`+(es.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Empresa</th><th>Status</th><th>Último contato</th><th>Próximo follow-up</th></tr></thead><tbody>${es.map(e=>{const cs=list('contatos').filter(c=>c.empresaId===e.id).sort((a,b)=>(b.data||'').localeCompare(a.data||''));const fu=cs.filter(c=>c.followup&&!c.feito).map(c=>c.followup).sort()[0];return`<tr class="click" data-a="openEmpresa" data-id="${e.id}"><td><b>${esc(e.nome)}</b>${ex(e)}</td><td>${esc(e.pStatus)}</td><td>${br(cs[0]?.data)}</td><td>${fu?`${br(fu)} ${tag(dueInfo(fu).t,dueInfo(fu).cls)}`:'—'}</td></tr>`}).join('')}</tbody></table></div>`:empty('Nada encontrado.'))}
  else if(sub==='follow'){const fs=list('contatos').filter(c=>c.followup&&!c.feito).sort((a,b)=>a.followup.localeCompare(b.followup));body=fs.length?fs.map(c=>`<div class="panel tight"><b><a href="#empresa/${c.empresaId}">${esc(empNome(c.empresaId))}</a></b>${contatoRow(c)}</div>`).join(''):empty('Nenhum follow-up pendente.')}
  else body=viewModelos();
  return head('Abordagem',`${k.prospectadas} empresa(s) em prospecção · ${k.negoc} em negociação`,`<button class="btn" data-a="newContato">Registrar contato</button><button class="btn pri" data-a="newProsp">${ic('plus',18)} Empresa</button>`)+
  `<div class="stats">${stat(k.prospectadas,'empresas prospectadas')}${stat(k.abordagens,'abordagens realizadas','','Contatos registrados')}${stat(pc(k.taxaResp),'taxa de resposta','','Empresas com alguma resposta ÷ empresas contatadas')}${stat(k.propostas,'propostas enviadas')}${stat(pc(k.conversao),'conversão em jobs','ok','Empresas com job fechado ÷ empresas contatadas')}${stat(k.potencial?k.potencial.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'—','em negociação','','Soma do valor potencial em negociação ou proposta enviada')}</div>`+
  `<div class="tabs">${tabs.map(([v,l])=>`<button data-a="setU" data-k="crmSub" data-v="${v}" aria-selected="${sub===v}">${l}</button>`).join('')}</div>`+body;
}
const DEF_MODELOS=[
 ['Primeiro contato','Primeiro contato · tom de conversa','Oi, {contato}! Tudo bem? Sou a Bia Sobrinho, criadora UGC aqui de Brasília. Acompanho a {empresa} e tenho uma ideia de conteúdo para {produto} que parte de uma situação bem real do dia a dia, sem cara de publi. Posso te mandar meu portfólio?'],
 ['Apresentação de portfólio','Portfólio','Oi, {contato}! Segue meu portfólio: {link}. Meu trabalho é transformar briefing em conversa: entendo o objetivo da marca e encontro a situação do cotidiano em que o produto faz sentido. Se fizer sentido para a {empresa}, monto uma proposta.'],
 ['Proposta comercial','Proposta','Oi, {contato}! Conforme conversamos, a proposta para {empresa} inclui: [entregas], prazo de [prazo] e uso de imagem por [período]. Valor: [valor]. Fico à disposição para ajustar o escopo.'],
 ['Follow-up','Follow-up leve','Oi, {contato}! Passando para saber se conseguiu ver minha mensagem sobre {produto}. Se agora não for o momento, me conta que eu volto a falar mais para frente.'],
 ['Retomada de contato','Retomada','Oi, {contato}! Falamos há um tempo sobre conteúdo para a {empresa}. Tenho uma ideia nova que combina com o momento da marca. Posso te mostrar?'],
 ['Negociação','Negociação','Oi, {contato}! Entendo o orçamento. Para caber, posso ajustar: [opção A] ou [opção B]. O que faz mais sentido para vocês?'],
 ['Agradecimento','Agradecimento','Oi, {contato}! Obrigada pela parceria com a {empresa}. Foi muito bom transformar esse briefing em conversa. Conta comigo para as próximas!']];
export function ensureModelos(){if(!list('modelos').length&&!D.cfg.modelosInit){for(const[tipo,titulo,texto]of DEF_MODELOS){const r={id:uid(),tipo,titulo,texto,criado:Date.now(),upd:Date.now()};D.modelos[r.id]=r}D.cfg.modelosInit=true}}
function viewModelos(){
  const ms=list('modelos').sort((a,b)=>MODELO_T.indexOf(a.tipo)-MODELO_T.indexOf(b.tipo));
  const emps=list('empresas').sort((a,b)=>a.nome.localeCompare(b.nome));
  return`<div class="toolbar"><label class="inl">Personalizar para <select id="mdEmp" data-f="mdEmp"><option value="">— escolha uma empresa —</option>${emps.map(e=>`<option value="${e.id}"${U('mdEmp','')===e.id?' selected':''}>${esc(e.nome)}</option>`).join('')}</select></label><button class="btn pri" data-a="newModelo">${ic('plus',16)} Modelo</button></div>
  <p class="small muted">Campos automáticos: {empresa}, {contato}, {produto}, {link}. Trechos entre colchetes você completa antes de enviar.</p>
  <div class="cards">${ms.map(m=>`<article class="card"><span class="selo soft">${esc(m.tipo)}</span><h3>${esc(m.titulo)}</h3><p class="obs">${esc(fillModelo(m.texto))}</p><div class="acts"><button class="btn sm pri" data-a="copyModelo" data-id="${m.id}">${ic('copy',16)} Copiar</button><button class="btn sm ghost" data-a="editModelo" data-id="${m.id}">Editar</button></div></article>`).join('')||empty('Nenhum modelo.')}</div>`;
}
function fillModelo(t){const e=get('empresas',U('mdEmp',''));const port=list('portfolio').find(p=>p.destaque&&p.link)||list('portfolio').find(p=>p.link);
  return t.replace(/\{empresa\}/g,e?.nome||'{empresa}').replace(/\{contato\}/g,(e?.contato||'').split(' ')[0]||'{contato}').replace(/\{produto\}/g,e?(list('jobs').find(j=>j.empresaId===e.id)?.produto||'o produto'):'{produto}').replace(/\{link\}/g,port?.link||'{link}')}
function editModelo(id){const m=id?get('modelos',id):{tipo:'Primeiro contato'};openForm({title:id?'Editar modelo':'Novo modelo',fields:[{k:'tipo',l:'Tipo',t:'select',opts:MODELO_T,blank:false},{k:'titulo',l:'Título',req:true},{k:'texto',l:'Mensagem',t:'textarea',rows:7,req:true}],data:m,onSave:o=>{save('modelos',{...m,...o,id:id||uid()});toast('Modelo salvo.')},onDelete:id?()=>{const r=remove('modelos',id);toast('Modelo excluído.',()=>restore('modelos',r))}:null})}

/* ================= PLANNER ================= */
const pilares=()=>D.cfg.pilares;
export const postFields=()=>[{k:'titulo',l:'Título',req:true},{k:'tema',l:'Tema'},{k:'pilar',l:'Pilar',t:'select',opts:pilares},{k:'objetivo',l:'Objetivo estratégico',t:'select',opts:OBJETIVOS},{k:'plataforma',l:'Plataforma',t:'select',opts:POST_P,blank:false},{k:'formato',l:'Formato',t:'select',opts:POST_F,blank:false},{k:'date',l:'Data',t:'date'},{k:'hora',l:'Horário',t:'time'},{k:'status',l:'Status',t:'select',opts:POST_ST,blank:false},{k:'roteiroId',l:'Roteiro vinculado',t:'select',opts:()=>list('roteiros').map(r=>[r.id,r.titulo]),blank:'Nenhum'},{k:'legenda',l:'Legenda',t:'textarea'},{k:'cta',l:'CTA'},{k:'link',l:'Link da publicação',t:'url',ph:'https://'},{k:'obs',l:'Observações',t:'textarea',rows:5}];
export function editPost(id,pre={}){
  const p=id?get('posts',id):{status:'Planejado',plataforma:'Instagram',formato:'Reels',pilar:pilares()[0],...pre};
  openForm({title:id?'Editar postagem':'Nova postagem',fields:postFields(),data:p,wide:true,onSave:o=>{if(o.status==='Publicado'&&!o.date)return'Informe a data em que foi publicada.';const rec=save('posts',{...p,...o,id:id||uid()},id&&p.status!==o.status?`Status: ${o.status}`:null);toast(o.status==='Publicado'&&p.status!=='Publicado'?'Postagem publicada. Registre as métricas em Performance.':'Postagem salva.')},
    onDelete:id?()=>{const r=remove('posts',id);const ids=list('ideias').filter(i=>i.postId===id);ids.forEach(i=>save('ideias',{...i,postId:'',status:'Selecionada'}));toast('Postagem excluída.',()=>{restore('posts',r);ids.forEach(i=>save('ideias',i))})}:null});
}
export const ideaFields=()=>[{k:'titulo',l:'Tema ou título',req:true},{k:'gancho',l:'Gancho',t:'textarea',rows:2},{k:'pilar',l:'Pilar',t:'select',opts:pilares},{k:'formato',l:'Formato',t:'select',opts:POST_F},{k:'objetivo',l:'Objetivo',t:'select',opts:OBJETIVOS},{k:'status',l:'Status de desenvolvimento',t:'select',opts:IDEA_ST,blank:false},{k:'date',l:'Data (para aparecer no calendário)',t:'date'},{k:'angulo',l:'Ângulo criativo',t:'textarea'},{k:'cta',l:'CTA'},{k:'referencias',l:'Referências',t:'textarea',rows:2}];
export function editIdea(id,pre={}){
  const i=id?get('ideias',id):{status:'Nova',pilar:pilares()[0],formato:'Reels',...pre};
  const extra=i.cenas&&i.cenas.length||i.contexto?`<details class="crit" open><summary>Desenvolvimento da ideia</summary>${i.contexto?`<p><b>Contexto:</b> ${esc(i.contexto)}</p>`:''}${i.desenvolvimento?`<p><b>Desenvolvimento:</b> ${esc(i.desenvolvimento)}</p>`:''}${(i.cenas||[]).length?`<ol>${i.cenas.map(c=>`<li>${esc(c)}</li>`).join('')}</ol>`:''}${i.objetivoTxt||i.objetivoEstrategico?`<p><b>Objetivo estratégico:</b> ${esc(i.objetivoTxt||i.objetivoEstrategico)}</p>`:''}${i.justificativa||i.meta?`<p><b>Justificativa:</b> ${esc(i.justificativa||i.meta)}</p>`:''}<p class="small muted">${i.fonte==='ia'?'Gerada por IA a partir do posicionamento. Não é pesquisa em tempo real.':'Do banco interno. Não é tendência verificada.'}</p></details>`:'';
  openForm({title:id?'Ideia':'Nova ideia',fields:ideaFields(),data:i,extra,wide:true,onSave:o=>{save('ideias',{...i,...o,id:id||uid()});toast('Ideia salva.')},onDelete:id?()=>{const r=remove('ideias',id);toast('Ideia excluída.',()=>restore('ideias',r))}:null});
}
export function ideaToPost(id){
  const i=get('ideias',id);if(!i)return;
  const obs=[i.gancho&&`Gancho: ${i.gancho}`,i.angulo&&`Ângulo: ${i.angulo}`,i.contexto&&`Contexto: ${i.contexto}`,i.desenvolvimento&&`Desenvolvimento: ${i.desenvolvimento}`,(i.cenas||[]).length&&`Cenas:\n${i.cenas.map((c,n)=>`${n+1}. ${c}`).join('\n')}`,i.referencias&&`Referências: ${i.referencias}`].filter(Boolean).join('\n\n');
  const fm=POST_F.includes(i.formato)?i.formato:'Reels';
  const p=save('posts',{id:uid(),titulo:i.titulo,tema:i.universo||'',pilar:i.pilar,objetivo:i.objetivo||'',plataforma:'Instagram',formato:fm,date:i.date||'',hora:'',status:'Planejado',legenda:'',cta:i.cta||'',roteiroId:'',link:'',obs,ideaId:i.id,...(i.exemplo?{exemplo:true}:{})});
  save('ideias',{...i,status:'Virou postagem',postId:p.id});toast('Ideia virou postagem planejada.');editPost(p.id);
}
function distribuicao(ps){
  const pc={},oc={};for(const p of ps){pc[p.pilar||'Sem pilar']=(pc[p.pilar||'Sem pilar']||0)+1;oc[p.objetivo||'Sem objetivo']=(oc[p.objetivo||'Sem objetivo']||0)+1}
  return{pc,oc};
}
function recomendacoes(ps){
  const out=[];const n=ps.length;if(n<4){out.push(`Com ${n} postagem(ns) no período, ainda é cedo para falar em desequilíbrio. As leituras abaixo valem a partir de 4 postagens.`);return out}
  const{pc,oc}=distribuicao(ps);
  for(const pl of pilares())if(!pc[pl])out.push(`Nenhuma postagem do pilar “${pl}” no período.`);
  for(const[pl,c]of Object.entries(pc))if(c/n>.5)out.push(`“${pl}” concentra ${Math.round(c/n*100)}% das postagens. Se não for intencional, distribua melhor.`);
  if(!oc['Portfólio']&&!oc['Relacionamento com marcas'])out.push('Nenhum conteúdo de portfólio ou relacionamento com marcas: eles ajudam diretamente na prospecção.');
  if(!oc['Conexão'])out.push('Nenhum conteúdo de conexão no período: são eles que aproximam quem já segue.');
  if(oc['Sem objetivo'])out.push(`${oc['Sem objetivo']} postagem(ns) sem objetivo estratégico definido.`);
  const pubs=list('publicacoes');const byP={};for(const p of pubs){const m=lastMed(p);const e=engRate(m);if(e!=null){(byP[p.pilar]=byP[p.pilar]||[]).push(e)}}
  const avg=Object.entries(byP).filter(([,a])=>a.length>=3).map(([k,a])=>[k,a.reduce((s,x)=>s+x,0)/a.length]).sort((a,b)=>b[1]-a[1]);
  if(avg.length>=2)out.push(`Nos resultados registrados, “${avg[0][0]}” tem a maior taxa média de engajamento (${avg[0][1].toFixed(1)}%, ${byP[avg[0][0]].length} publicações). É uma correlação, não prova de causa: vale testar mais conteúdos desse pilar.`);
  if(!out.length)out.push('Distribuição equilibrada entre pilares e objetivos neste período.');
  return out;
}
export const lastMed=p=>(p.medicoes||[]).slice().sort((a,b)=>(a.data||'').localeCompare(b.data||''))?.pop()||null;
export function engRate(m){if(!m||!(m.alcance>0))return null;const k=['curtidas','comentarios','compart','salvos'];if(k.some(x=>m[x]==null))return null;return k.reduce((s,x)=>s+m[x],0)/m.alcance*100}
export function viewPlanner(){
  const sub=U('plSub','semana'),N=nowBR();let ref=U('plRef',N.date);if(!isKey(ref))ref=N.date;
  const tabs=[['semana','Semana'],['mes','Calendário do mês'],['lista','Lista'],['ideias','Backlog de ideias']];
  let body='';
  if(sub==='ideias')body=viewIdeias();
  else{
    let from,to,label;
    if(sub==='semana'){from=addDays(ref,-dow(ref));to=addDays(from,6);label=`Semana de ${brShort(from)} a ${brShort(to)}`}
    else if(sub==='mes'){from=ref.slice(0,8)+'01';const[y,m]=ref.split('-').map(Number);to=kFrom(Date.UTC(y,m,0));label=monthLabel(monthKey(ref))}
    else{from='0000-01-01';to='9999-12-31';label='Todas as postagens'}
    const fp=U('plPilar',''),fs=U('plSt','');
    let ps=list('posts').filter(p=>(sub==='lista'||(p.date>=from&&p.date<=to))&&(!fp||p.pilar===fp)&&(!fs||p.status===fs)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||(a.hora||'').localeCompare(b.hora||''));
    const semData=sub!=='lista'?list('posts').filter(p=>!p.date&&p.status!=='Cancelado'):[];
    const pv=ps.filter(p=>p.status!=='Cancelado');const{pc,oc}=distribuicao(pv);
    const card=p=>`<article class="card post" data-a="editPost" data-id="${p.id}" tabindex="0"><div class="ttl">${mk('post')} ${esc(p.titulo)}${ex(p)}</div><p class="meta">${br(p.date)}${p.hora?' '+esc(p.hora):''} · ${esc(p.plataforma)} · ${esc(p.formato)}</p><p class="meta">${esc(p.pilar||'Sem pilar')}${p.objetivo?' · '+esc(p.objetivo):''}</p><select class="st" data-a="postSt" data-id="${p.id}" aria-label="Status">${POST_ST.map(s=>`<option${s===p.status?' selected':''}>${s}</option>`).join('')}</select></article>`;
    let grid;
    if(sub==='semana'){const days=[...Array(7)].map((_,i)=>addDays(from,i));grid=`<div class="wkcols">${days.map(k=>`<section class="wkc${k===N.date?' today':''}"><h3>${DWS[dow(k)]} ${brShort(k)}</h3>${ps.filter(p=>p.date===k).map(card).join('')}<button class="btn sm ghost add" data-a="newPost" data-d="${k}">+ Postagem</button></section>`).join('')}</div>`}
    else if(sub==='mes'){
      let dSel=U('plDay',N.date);if(monthKey(dSel)!==monthKey(from))dSel=monthKey(N.date)===monthKey(from)?N.date:from;
      const start=addDays(from,-dow(from)),cells=[];for(let k=start;k<=to||dow(k)!==0;k=addDays(k,1))cells.push(k);
      const ideas=list('ideias').filter(i=>ideaSel(i)&&isKey(i.date));
      const cell=k=>{const pk=ps.filter(p=>p.date===k),ik=ideas.filter(i=>i.date===k);return`<button class="mc${monthKey(k)!==monthKey(from)?' out':''}${k===N.date?' today':''}" data-a="setU" data-k="plDay" data-v="${k}" aria-pressed="${k===dSel}" aria-label="${br(k)}"><b>${+k.slice(8)}</b>${pk.slice(0,2).map(p=>`<span class="pt${p.status==='Publicado'?' done':''}">${esc(p.titulo)}</span>`).join('')}${ik.slice(0,1).map(i=>`<span class="pt idea">${esc(i.titulo)}</span>`).join('')}${pk.length+ik.length>3?`<span class="small muted">+${pk.length+ik.length-3}</span>`:''}</button>`};
      const dp=ps.filter(p=>p.date===dSel),di=ideas.filter(i=>i.date===dSel);
      grid=`<div class="cols2 cal plcal"><section class="panel"><div class="mhead">${DWS.map(d=>`<div>${d}</div>`).join('')}</div><div class="month">${cells.map(cell).join('')}</div><div class="legend">${mk('post')} postagem ${mk('idea')} ideia selecionada</div></section>
      <section class="panel"><div class="ph"><h2>${DW[dow(dSel)].replace(/^./,c=>c.toUpperCase())}, ${br(dSel)}</h2><button class="btn sm pri" data-a="newPost" data-d="${dSel}">+ Postagem</button></div>${dp.length?dp.map(card).join(''):'<p class="small muted">Nenhuma postagem neste dia.</p>'}${di.length?`<h3 class="lgh">Ideias selecionadas</h3>${di.map(i=>`<button class="lrow" data-a="editIdea" data-id="${i.id}">${mk('idea')} <span class="tt">${esc(i.titulo)}</span></button>`).join('')}`:''}</section></div>`;
    }
    else grid=ps.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Data</th><th>Postagem</th><th>Plataforma · formato</th><th>Pilar</th><th>Status</th></tr></thead><tbody>${ps.map(p=>`<tr class="click" data-a="editPost" data-id="${p.id}"><td data-l="Data">${br(p.date)}${p.hora?' '+esc(p.hora):''}</td><td data-l="Postagem"><b>${esc(p.titulo)}</b>${ex(p)}</td><td data-l="Plataforma">${esc(p.plataforma)} · ${esc(p.formato)}</td><td data-l="Pilar">${esc(p.pilar||'—')}</td><td data-l="Status"><select class="st" data-a="postSt" data-id="${p.id}" aria-label="Status">${POST_ST.map(s=>`<option${s===p.status?' selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>`:empty('Nenhuma postagem neste período.');
    const nav=sub!=='lista'?`<span class="nav3"><button class="btn sm" data-a="plNav" data-s="-1" aria-label="Anterior">‹</button><button class="btn sm" data-a="setU" data-k="plRef" data-v="${N.date}">Hoje</button><button class="btn sm" data-a="plNav" data-s="1" aria-label="Próximo">›</button></span>`:'';
    body=`<div class="toolbar"><h2>${esc(label)}</h2>${nav}<select data-f="plPilar" aria-label="Pilar"><option value="">Todos os pilares</option>${pilares().map(x=>`<option${x===fp?' selected':''}>${esc(x)}</option>`).join('')}</select><select data-f="plSt" aria-label="Status"><option value="">Todos os status</option>${POST_ST.map(x=>`<option${x===fs?' selected':''}>${x}</option>`).join('')}</select></div>${grid}
    ${semData.length?`<details class="crit"><summary>${semData.length} postagem(ns) ainda sem data</summary><div class="cards">${semData.map(card).join('')}</div></details>`:''}
    ${sub!=='lista'?`<div class="cols2"><section class="panel"><h2>Distribuição por pilar</h2>${pv.length?bars(pilares().map(l=>({l,v:pc[l]||0})).concat(pc['Sem pilar']?[{l:'Sem pilar',v:pc['Sem pilar']}]:[])):'<p class="small muted">Sem postagens no período.</p>'}</section><section class="panel"><h2>Distribuição por objetivo</h2>${pv.length?bars(OBJETIVOS.map(l=>({l,v:oc[l]||0})).filter(r=>r.v).concat(oc['Sem objetivo']?[{l:'Sem objetivo',v:oc['Sem objetivo']}]:[])):'<p class="small muted">Sem postagens no período.</p>'}</section></div>
    <section class="panel"><h2>Leitura do equilíbrio</h2><ul class="recs">${recomendacoes(pv).map(r=>`<li>${esc(r)}</li>`).join('')}</ul><p class="small muted">Sem proporção fixa: são alertas calculados a partir das postagens planejadas e dos resultados registrados em Performance.</p></section>`:''}`;
  }
  return head('Planner de conteúdo',`${list('posts').filter(p=>p.status!=='Publicado'&&p.status!=='Cancelado').length} postagem(ns) por publicar · ${list('ideias').filter(i=>i.status!=='Virou postagem').length} ideia(s) no backlog`,`<button class="btn" data-a="genIdeas">Gerar ideias</button><button class="btn pri" data-a="newPost">${ic('plus',18)} Postagem</button>`)+
  `<div class="tabs">${tabs.map(([v,l])=>`<button data-a="setU" data-k="plSub" data-v="${v}" aria-selected="${sub===v}">${l}</button>`).join('')}</div>`+body;
}
function viewIdeias(){
  const fp=U('idP',''),fs=U('idS',''),q=norm(U('idQ',''));
  const is=list('ideias').filter(i=>(!fp||i.pilar===fp)&&(!fs||i.status===fs)&&(!q||norm(`${i.titulo} ${i.gancho} ${i.angulo}`).includes(q))).sort((a,b)=>(b.criado||0)-(a.criado||0));
  return`<div class="toolbar"><input type="search" placeholder="Buscar ideia" value="${esc(U('idQ',''))}" data-f="idQ" aria-label="Buscar ideias"><select data-f="idP" aria-label="Pilar"><option value="">Todos os pilares</option>${pilares().map(x=>`<option${x===fp?' selected':''}>${esc(x)}</option>`).join('')}</select><select data-f="idS" aria-label="Status"><option value="">Todos os status</option>${IDEA_ST.map(x=>`<option${x===fs?' selected':''}>${x}</option>`).join('')}</select><button class="btn" data-a="newIdea">${ic('plus',16)} Ideia</button></div>`+
  (is.length?`<div class="cards">${is.map(i=>`<article class="card idea${ideaSel(i)?' sel':''}"><div class="ttl">${ideaSel(i)?mk('idea'):''} ${esc(i.titulo)}${ex(i)}</div><p class="meta">${esc(i.formato||'')} · ${esc(i.pilar||'')}${i.objetivo?' · '+esc(i.objetivo):''} · incluída ${br(kFrom(i.criado||Date.now()).slice(0,10))}</p>${i.gancho?`<p class="hook">“${esc(i.gancho)}”</p>`:''}<p class="meta">${tag(i.status,i.status==='Virou postagem'?'ok':ideaSel(i)?'rust':'')}${i.date?` · ${br(i.date)}`:''}${i.fonte==='ia'?' · IA':''}</p>
  <div class="acts">${!ideaSel(i)&&i.status!=='Virou postagem'?`<button class="btn sm rust" data-a="ideaSel" data-id="${i.id}">Selecionar</button>`:''}${i.status!=='Virou postagem'?`<button class="btn sm ok" data-a="ideaPost" data-id="${i.id}">Virar postagem</button>`:i.postId&&get('posts',i.postId)?`<button class="btn sm" data-a="editPost" data-id="${i.postId}">Ver postagem</button>`:''}<button class="btn sm ghost" data-a="editIdea" data-id="${i.id}">Abrir</button></div></article>`).join('')}</div>`:empty(list('ideias').length?'Nenhuma ideia com esses filtros.':'Backlog de ideias vazio. Use “Gerar ideias” ou cadastre as suas.','<button class="btn pri" data-a="genIdeas">Gerar ideias</button>'));
}

/* ---------- ações ---------- */
Object.assign(A,{
  calSel:el=>setU('calSel',el.dataset.d),calOpen:el=>openCalItem(el.dataset.k,el.dataset.id),
  calNav:el=>{const s=+el.dataset.s,v=U('calV','semana'),sel=U('calSel',today());if(v==='mes'){const[y,m]=sel.split('-').map(Number);const d=new Date(Date.UTC(y,m-1+s,1));setU('calSel',kFrom(d.getTime()))}else setU('calSel',addDays(sel,7*s))},
  newAtv:el=>editAtv(null,el.dataset.d?{date:el.dataset.d}:{}),editAtv:el=>editAtv(el.dataset.id),
  atvDone:el=>{const a=get('atividades',el.dataset.id);save('atividades',{...a,done:!a.done});toast(a.done?'Atividade reaberta.':'Atividade concluída.')},
  winAtv:el=>editAtv(null,{date:el.dataset.d,inicio:hhmm(+el.dataset.s),fim:hhmm(+el.dataset.e)}),
  newProsp:()=>editEmpresa(null,{pStatus:'Empresa identificada'}),newContato:el=>{if(!list('empresas').length){toast('Cadastre a empresa primeiro.');editEmpresa(null,{pStatus:'Empresa identificada'});return}editContato(null,el.dataset.id?{empresaId:el.dataset.id}:{})},
  editContato:el=>editContato(el.dataset.id),followDone:el=>{const c=get('contatos',el.dataset.id);save('contatos',{...c,feito:true});toast('Follow-up marcado como feito.')},
  newModelo:()=>editModelo(),editModelo:el=>editModelo(el.dataset.id),copyModelo:el=>copyText(fillModelo(get('modelos',el.dataset.id).texto)),
  newPost:el=>editPost(null,el.dataset.d?{date:el.dataset.d}:{}),editPost:el=>editPost(el.dataset.id),
  plNav:el=>{const s=+el.dataset.s,sub=U('plSub','semana'),r=U('plRef',today());if(sub==='mes'){const[y,m]=r.split('-').map(Number);setU('plRef',kFrom(Date.UTC(y,m-1+s,1)))}else setU('plRef',addDays(r,7*s))},
  newIdea:()=>editIdea(),editIdea:el=>editIdea(el.dataset.id),ideaPost:el=>ideaToPost(el.dataset.id),
  ideaSel:el=>{const i=get('ideias',el.dataset.id);save('ideias',{...i,status:'Selecionada',date:i.date||''});toast(i.date?'Ideia selecionada. Ela aparece no calendário.':'Ideia selecionada. Dê uma data para ela aparecer no calendário.')},
});
export const changeActions2={
  pSt:el=>{const e=get('empresas',el.dataset.id);save('empresas',{...e,pStatus:el.value},`Prospecção: ${el.value}`);toast('Status atualizado.');if(el.value==='Job fechado'&&!list('jobs').some(j=>j.empresaId===e.id))confirmBox('Criar o job agora?',`Você marcou ${e.nome} como job fechado. Quer cadastrar o job para ele aparecer em Jobs, Calendário e Financeiro?`,'Criar job',()=>editJob(null,{empresaId:e.id}),false)},
  postSt:el=>{const p=get('posts',el.dataset.id);save('posts',{...p,status:el.value},`Status: ${el.value}`);toast(el.value==='Publicado'?'Publicada. Registre as métricas em Performance.':'Status atualizado.')},
};
