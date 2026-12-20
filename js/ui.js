/* ui.js — modal, formulários, avisos, componentes */
import {esc,uid,isKey,br,money} from './core.js';
export const $=id=>document.getElementById(id);
export const qs=(s,el=document)=>el.querySelector(s);

/* ícones de traço simples */
const P={
eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
play:'<circle cx="12" cy="12" r="9"/><path d="M10 8.8l5 3.2-5 3.2z"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
alert:'<path d="M12 3.5l9 16.5H3z"/><path d="M12 10v4M12 17h.01"/>',
home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
jobs:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
crm:'<path d="M4 20c0-3 3-5 6-5s6 2 6 5"/><circle cx="10" cy="8" r="4"/><path d="M17 11l2 2 3-4"/>',
plan:'<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
pen:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
money:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
cog:'<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>',
bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
pin:'<path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/>',
spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
img:'<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
up:'<path d="M12 19V5M6 11l6-6 6 6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
};
export const ic=(n,s=20)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]||''}</svg>`;

/* aviso */
let tT=null,undoFn=null;
export function toast(msg,undo){const t=$('toast');$('toastMsg').textContent=msg;undoFn=undo||null;$('toastUndo').hidden=!undo;t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>{t.hidden=true;undoFn=null},undo?7000:3500)}
export function initToast(){$('toastUndo').addEventListener('click',()=>{if(undoFn)undoFn();$('toast').hidden=true;undoFn=null})}

/* modal (pilha simples de um nível + retorno) */
let onClose=null;
export function openModal(html,{wide=false,close}={}){const m=$('mod');m.className='mod'+(wide?' wide':'');m.innerHTML=html;$('ov').hidden=false;document.body.classList.add('lock');onClose=close||null;setTimeout(()=>{const f=m.querySelector('[data-focus]')||m.querySelector('input:not([type=hidden]):not([type=checkbox]),select,textarea');f&&f.focus({preventScroll:true})},40)}
export function closeModal(){$('ov').hidden=true;$('mod').innerHTML='';document.body.classList.remove('lock');const f=onClose;onClose=null;f&&f()}
export const modalOpen=()=>!$('ov').hidden;
export function initModal(){
  $('ov').addEventListener('mousedown',e=>{if(e.target.id==='ov')closeModal()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modalOpen())closeModal()});
  $('mod').addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeModal()});
}
export function confirmBox(title,text,okLabel,onOk,danger=true){
  openModal(`<h2 id="mTitle">${esc(title)}</h2><p>${esc(text)}</p><div class="mfoot"><button type="button" class="btn ghost" data-close>Cancelar</button><button type="button" class="btn ${danger?'rust':'pri'}" id="cfOk" data-focus>${esc(okLabel)}</button></div>`);
  $('cfOk').onclick=()=>{closeModal();onOk()};
}

/* ---------- motor de formulários ---------- */
/* campo: {k,l,t,opts,req,full,hint,ph,min,step,rows,show(data)} */
function optHtml(opts,cur){return opts.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}"${String(v)===String(cur??'')?' selected':''}>${esc(l)}</option>`}).join('')}
export function fieldHtml(f,v,pre='f_'){
  const id=pre+f.k,req=f.req?' required':'',ph=f.ph?` placeholder="${esc(f.ph)}"`:'';
  let inp='';
  switch(f.t){
    case'textarea':inp=`<textarea id="${id}" rows="${f.rows||3}"${ph}${req}>${esc(v??'')}</textarea>`;break;
    case'select':inp=`<select id="${id}"${req}>${f.blank!==false?`<option value="">${esc(f.blank||'Selecione')}</option>`:''}${optHtml(typeof f.opts==='function'?f.opts():f.opts,v)}</select>`;break;
    case'multi':{const opts=typeof f.opts==='function'?f.opts():f.opts;const cur=Array.isArray(v)?v:[];inp=`<div class="multi" id="${id}" role="group">${opts.map(o=>{const[val,l]=Array.isArray(o)?o:[o,o];return`<label class="mchip"><input type="checkbox" value="${esc(val)}"${cur.includes(val)?' checked':''}><span>${esc(l)}</span></label>`}).join('')}</div>`;break}
    case'check':inp=`<span class="chk"><input type="checkbox" id="${id}"${v?' checked':''}> <span>${esc(f.cl||'Sim')}</span></span>`;break;
    case'money':inp=`<input id="${id}" type="text" inputmode="decimal" value="${v==null||v===''?'':esc(String(v).replace('.',','))}" placeholder="0,00"${req}>`;break;
    case'number':inp=`<input id="${id}" type="number" inputmode="decimal" value="${v==null?'':esc(v)}" ${f.min!=null?`min="${f.min}"`:''} step="${f.step||'any'}"${ph}${req}>`;break;
    default:inp=`<input id="${id}" type="${f.t||'text'}" value="${esc(v??'')}"${ph}${req}${f.t==='url'?' inputmode="url"':''}>`;
  }
  return`<label class="fl${f.full||f.t==='textarea'||f.t==='multi'?' full':''}" ${f.t==='multi'||f.t==='check'?'':`for="${id}"`}><span>${esc(f.l)}${f.req?' *':''}</span>${inp}${f.hint?`<small class="hint">${esc(f.hint)}</small>`:''}</label>`;
}
export function parseMoney(s){if(s==null)return null;s=String(s).trim();if(!s)return null;s=s.replace(/[R$\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=Number(s);return isFinite(n)?n:NaN}
export function readFields(fields,pre='f_',root=document){
  const o={},errs=[];
  for(const f of fields){
    if(f.t==='section')continue;
    const el=root.querySelector('#'+pre+f.k);if(!el)continue;
    let v;
    if(f.t==='multi')v=[...el.querySelectorAll('input:checked')].map(i=>i.value);
    else if(f.t==='check')v=el.checked;
    else if(f.t==='money'){v=parseMoney(el.value);if(Number.isNaN(v)){errs.push(`${f.l}: valor inválido.`);v=null}}
    else if(f.t==='number'){v=el.value===''?null:Number(el.value);if(v!=null&&!isFinite(v)){errs.push(`${f.l}: número inválido.`);v=null}}
    else v=el.value.trim();
    if(f.req&&(v==null||v===''||(Array.isArray(v)&&!v.length)))errs.push(`Preencha “${f.l}”.`);
    if((f.t==='url')&&v&&!/^https?:\/\//i.test(v))errs.push(`${f.l}: o link precisa começar com https://`);
    if(f.t==='email'&&v&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))errs.push(`${f.l}: e-mail inválido.`);
    o[f.k]=v;
  }
  return{o,errs};
}
export function formHtml(fields,data,pre='f_'){
  let h='<div class="fg">';
  for(const f of fields){
    if(f.t==='section'){h+=`<h3 class="fsec">${esc(f.l)}</h3>`;continue}
    h+=fieldHtml(f,data?.[f.k],pre);
  }
  return h+'</div>';
}
/* abre formulário em modal; onSave(obj) retorna string de erro ou nada */
export function openForm({title,fields,data={},onSave,onDelete,extra='',wide=false,saveLabel='Salvar',note=''}){
  openModal(`<form id="gform" novalidate><h2 id="mTitle">${esc(title)}</h2>${note?`<p class="small muted" style="margin-bottom:10px">${esc(note)}</p>`:''}${formHtml(fields,data)}${extra}<p class="err" id="ferr" role="alert"></p>
  <div class="mfoot">${onDelete?'<button type="button" class="btn ghost danger" id="fDel" style="margin-right:auto">Excluir</button>':''}<button type="button" class="btn ghost" data-close>Cancelar</button><button type="submit" class="btn pri">${esc(saveLabel)}</button></div></form>`,{wide:wide||fields.length>8});
  $('gform').addEventListener('submit',e=>{e.preventDefault();const{o,errs}=readFields(fields);if(errs.length){$('ferr').textContent=errs.join(' ');return}const r=onSave(o);if(typeof r==='string'){$('ferr').textContent=r;return}closeModal()});
  if(onDelete)$('fDel').onclick=()=>{closeModal();onDelete()};
}

/* ---------- pequenos componentes ---------- */
export const tag=(t,cls='')=>`<span class="tag ${cls}">${esc(t)}</span>`;
export const ex=r=>r&&r.exemplo?'<span class="tag ex">Exemplo</span>':'';
export const empty=(t,btn='')=>`<div class="empty"><p>${esc(t)}</p>${btn}</div>`;
export const linkOut=(u,l='Abrir link')=>/^https?:\/\//i.test(u||'')?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`:'';
export function stat(v,l,cls='',src=''){return`<div class="stat ${cls}"${src?` title="${esc(src)}"`:''}><b>${v}</b><span>${esc(l)}</span></div>`}
export function bars(rows,fmt=v=>v){const max=Math.max(1,...rows.map(r=>r.v||0));return`<div class="bars">${rows.map(r=>`<div class="brow"><span class="bl">${esc(r.l)}</span><span class="bt"><i style="width:${((r.v||0)/max*100).toFixed(1)}%;${r.c?`background:${r.c}`:''}"></i></span><span class="bv">${fmt(r.v)}</span></div>`).join('')}</div>`}
export function histHtml(h){if(!h||!h.length)return'<p class="small muted">Sem alterações registradas.</p>';return`<ul class="hist">${h.slice().reverse().map(x=>`<li><span>${new Date(x.t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}</span> ${esc(x.m)}</li>`).join('')}</ul>`}
export async function copyText(t){try{await navigator.clipboard.writeText(t);toast('Copiado.')}catch(e){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copiado.')}catch(e2){toast('Não consegui copiar. Selecione o texto e copie manualmente.')}ta.remove()}}
export function download(name,text,type='application/json'){const b=new Blob([text],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}

/* ---------- arrastar e soltar em quadros (mouse: arrasta direto; toque: segure meio segundo) ---------- */
export const DROP={};
let dg=null,skipClick=false;
const zoneAt=(x,y)=>document.elementFromPoint(x,y)?.closest('[data-drop]');
function dgStart(){
  const r=dg.el.getBoundingClientRect();dg.dx=dg.x0-r.left;dg.dy=dg.y0-r.top;
  const g=dg.el.cloneNode(true);g.classList.add('dghost');g.style.width=r.width+'px';document.body.appendChild(g);dg.g=g;
  dg.el.classList.add('dgsrc');dg.on=true;document.body.classList.add('dragging');dg.from=dg.el.closest('[data-drop]');
  if(navigator.vibrate&&dg.touch)navigator.vibrate(15);dgMove(dg.x0,dg.y0);
}
function dgMove(x,y){
  dg.g.style.transform=`translate(${x-dg.dx}px,${y-dg.dy}px)`;
  const z=zoneAt(x,y);if(z!==dg.over){dg.over?.classList.remove('over');dg.over=z;z?.classList.add('over')}
  const b=dg.el.closest('.kanban');if(b){const r=b.getBoundingClientRect();if(x<r.left+40)b.scrollLeft-=14;else if(x>r.right-40)b.scrollLeft+=14}
}
function dgEnd(drop){
  clearTimeout(dg?.t);if(!dg)return;
  if(dg.on){dg.g.remove();dg.el.classList.remove('dgsrc');document.body.classList.remove('dragging');dg.over?.classList.remove('over');skipClick=true;setTimeout(()=>skipClick=false,50);
    const z=dg.over;if(drop&&z&&z!==dg.from)DROP[z.dataset.drop]?.(dg.el.dataset.drag,z.dataset.v)}
  dg=null;
}
document.addEventListener('pointerdown',e=>{
  if(e.button>0)return;const el=e.target.closest('[data-drag]');if(!el||e.target.closest('select,button,input,textarea,a'))return;
  dg={el,x0:e.clientX,y0:e.clientY,touch:e.pointerType!=='mouse',on:false};
  if(dg.touch)dg.t=setTimeout(()=>{if(dg&&!dg.on)dgStart()},450);
});
document.addEventListener('pointermove',e=>{
  if(!dg)return;const d=Math.hypot(e.clientX-dg.x0,e.clientY-dg.y0);
  if(!dg.on){if(dg.touch){if(d>8){clearTimeout(dg.t);dg=null}}else if(d>6)dgStart();return}
  dgMove(e.clientX,e.clientY);
});
document.addEventListener('touchmove',e=>{if(dg?.on)e.preventDefault()},{passive:false});
document.addEventListener('pointerup',()=>dgEnd(true));
document.addEventListener('pointercancel',()=>{if(dg&&!dg.on){clearTimeout(dg.t);dg=null}else dgEnd(false)});
document.addEventListener('click',e=>{if(skipClick){e.stopPropagation();e.preventDefault();skipClick=false}},true);
document.addEventListener('contextmenu',e=>{if(dg?.touch)e.preventDefault()});
