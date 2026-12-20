/* central.js — Pauta de hoje (ideias com capa), Novo post (roteiro, carrossel com editor de capa, legenda) e pasta de fotos.
   As fotos ficam só neste aparelho (IndexedDB 'ugcm-fotos'); os slides guardam apenas o id da foto. */
import {D,list,get,save,persist,uid,esc,today,pl,norm,setCfg} from './core.js';
import {$,ic,toast,openModal,closeModal,copyText,empty} from './ui.js';
import {A,go,rerender,U,setU} from './nav.js';
import {ai,aiOn} from './ai.js';
import {binders} from './criacao.js';
import {head} from './jobs.js';
import {W,H,COR,CORN,LAY,SEQ,FONTS,ARROBA,base,draw} from './slides.js';

/* ---------- fotos ---------- */
let FOTOS=[],fotosOk=false;const IMG={};
function idb(){return new Promise((res,rej)=>{let r;try{r=indexedDB.open('ugcm-fotos',1)}catch(e){return rej(e)}r.onupgradeneeded=()=>r.result.createObjectStore('fotos',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function imgOf(id){if(IMG[id])return Promise.resolve(IMG[id]);const f=FOTOS.find(x=>x.id===id);if(!f)return Promise.resolve(null);return new Promise(r=>{const i=new Image();i.onload=()=>{IMG[id]=i;r(i)};i.onerror=()=>r(null);i.src=f.src})}
async function fotosLoad(){if(fotosOk)return;try{const db=await idb();FOTOS=await new Promise(r=>{const q=db.transaction('fotos').objectStore('fotos').getAll();q.onsuccess=()=>r((q.result||[]).sort((a,b)=>(a.t||0)-(b.t||0)));q.onerror=()=>r([])})}catch(e){FOTOS=[]}
  await Promise.all(FOTOS.map(f=>imgOf(f.id)));fotosOk=true}
async function fotoPut(f){FOTOS.push(f);try{const db=await idb();db.transaction('fotos','readwrite').objectStore('fotos').put(f)}catch(e){toast('Este navegador não está guardando fotos. Elas somem ao fechar.')}}
async function fotoDel(id){FOTOS=FOTOS.filter(f=>f.id!==id);delete IMG[id];try{const db=await idb();db.transaction('fotos','readwrite').objectStore('fotos').delete(id)}catch(e){}}
function shrink(file){return new Promise(res=>{const u=URL.createObjectURL(file);const i=new Image();i.onload=()=>{const m=1400,k=Math.min(1,m/Math.max(i.width,i.height));const c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.85))};i.onerror=()=>{URL.revokeObjectURL(u);res(null)};i.src=u})}
async function addFotos(files){let n=0;for(const f of files){if(!f.type.startsWith('image/'))continue;const src=await shrink(f);if(!src)continue;const id=uid();await fotoPut({id,src,t:Date.now()});await imgOf(id);n++}
  if(n){toast(pl(n,'foto guardada','fotos guardadas')+' neste aparelho.');const p=curPost();if(p){fotosSeq(p.slides);persist()}if(dlg?.open){fillEd();redraw()}rerender()}}

/* ---------- desenho dos slides: identidade "Sobre mim" (slides.js) ---------- */
const imgFn=id=>IMG[id]||null;
const arroba=()=>ARROBA;
/* slides antigos (texto/apoio/estilo) viram layouts novos */
function migra(s,i,n){if(s&&s.layout&&LAY[s.layout])return base(s);s=s||{};const lay=i===0?'capa':i===n-1&&n>2?'cta':'frase';
  return base({layout:lay,titulo:String(s.texto||''),texto:lay==='cta'?'':String(s.apoio||''),cta:lay==='cta'?String(s.apoio||''):'',fotos:s.foto?[s.foto]:[],zoom:s.zoom||100})}
function migraPost(p){if(!p||!Array.isArray(p.slides))return false;let mud=false;p.slides=p.slides.map((s,i,a)=>{if(s&&s.layout&&LAY[s.layout])return s;mud=true;return migra(s,i,a.length)});return mud}
function mini(s,i=0,n=1){const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'),s,{i,n,img:imgFn});return c}
let fontsReady=null;
const loadFonts=()=>fontsReady||(fontsReady=Promise.all(FONTS.map(f=>document.fonts.load(f).catch(()=>{}))));
const fontsOk=()=>document.fonts.check('800 20px "Bricolage Grotesque"')&&document.fonts.check('italic 600 20px Newsreader');

/* ---------- PAUTA DE HOJE ---------- */
const BG_SEQ=['ameixa','oliva','ferr','cafe','osso'];
const tituloRico=t=>{const w=String(t||'').trim().split(/\s+/);if(w.length<2||/[*~]/.test(t))return String(t||'');const k=Math.max(1,Math.ceil(w.length/3));return w.slice(0,-k).join(' ')+' *'+w.slice(-k).join(' ')+'*'};
const naPauta=i=>(i.status==='Nova'||i.status==='Selecionada')&&i.fonte!=='anotacao';
const noBanco=i=>i.fonte==='anotacao'&&i.status!=='Descartada'&&i.status!=='Virou postagem';
function capaDe(i,n){return base({layout:'frase',bg:BG_SEQ[n%BG_SEQ.length],kicker:i.formato||'ideia',titulo:tituloRico(i.titulo),texto:i.gancho?String(i.gancho).slice(0,140):''})}
export function viewPauta(){
  const ids=list('ideias').filter(naPauta).sort((a,b)=>((b.status==='Selecionada')-(a.status==='Selecionada'))||((b.criado||0)-(a.criado||0)));
  const banco=list('ideias').filter(noBanco).sort((a,b)=>(b.criado||0)-(a.criado||0));
  const radar=D.cfg.radar||[];
  const tick=`<div class="ticker"><span class="lb">● no radar</span>${radar.length?radar.map(r=>/^https:\/\//.test(r.url||'')?`<a class="it" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.t)}</a>`:`<span class="it">${esc(r.t)}</span>`).join(''):`<span class="it muted">${aiOn()?'clique em “atualizar radar” para o agente pesquisar o que está em alta':'o radar pesquisa assuntos em alta com IA; configure a chave em Configurações'}</span>`}${aiOn()?'<button class="btn sm" data-a="radar">atualizar radar</button>':''}</div>`;
  const cards=ids.length?`<div class="ideias">${ids.map((i,n)=>`<article class="pidea${i.status==='Selecionada'?' fix':''}" style="--r:${(n%3-1)*1.2}deg"><div class="cv" data-cv="${i.id}" data-n="${n}">${i.status==='Selecionada'?'<span class="pin">fixada</span>':''}</div>
    <span class="tag${i.fonte==='ia'?' f':''}">${esc(i.formato||'ideia')}${i.pilar?' · '+esc(i.pilar):''}</span><h3>${esc(i.titulo)}</h3>${i.gancho?`<p>“${esc(i.gancho)}”</p>`:''}${i.exemplo?'<span class="tag ex">Exemplo</span>':''}
    <div class="pacts"><button class="btn pri" data-a="pAprovar" data-id="${i.id}">aprovar</button><button class="btn icon pn" data-a="pFixar" data-id="${i.id}" aria-label="${i.status==='Selecionada'?'Desafixar':'Fixar'}" title="${i.status==='Selecionada'?'desafixar':'fixar'}">${ic('pin',18)}</button><button class="btn icon" data-a="pRecusar" data-id="${i.id}" aria-label="Recusar" title="recusar">${ic('x',18)}</button></div></article>`).join('')}</div>`
    :empty('Sem ideias na pauta agora. Gere novas ideias ou guarde uma no banco ao lado.','<button class="btn pri" data-a="genIdeas">Gerar ideias</button>');
  const side=`<aside class="pside"><h2>banco de <em>ideias</em></h2><form class="padd" data-banco><input id="bancoIn" placeholder="ideia que veio do nada" aria-label="Nova ideia" autocomplete="off"><button class="btn pri icon" aria-label="Guardar">${ic('plus',18)}</button></form>
    ${banco.length?banco.map(b=>`<div class="bi"><b>${esc(b.titulo)}</b><div class="acts"><button class="btn sm pri" data-a="pCriar" data-id="${b.id}">criar post</button><button class="btn sm icon" data-a="pRecusar" data-id="${b.id}" aria-label="Apagar">${ic('x',14)}</button></div></div>`).join(''):'<p class="small muted">Anote aqui o que vier na cabeça. Fica guardado até você querer desenvolver.</p>'}</aside>`;
  return head('Pauta de hoje',`${pl(ids.length,'ideia na pauta','ideias na pauta')} · ${pl(banco.length,'no banco','no banco')}`,`<button class="btn pri" data-a="genIdeas">${ic('spark',16)} novas ideias</button>`)+tick+`<div class="pgrid"><div>${cards}</div>${side}</div>`;
}
function bindPauta(){
  loadFonts().then(()=>fotosLoad()).then(()=>{for(const el of document.querySelectorAll('[data-cv]')){const i=get('ideias',el.dataset.cv);if(i&&!el.querySelector('canvas'))el.prepend(mini(capaDe(i,+el.dataset.n)))}});
  const f=document.querySelector('[data-banco]');if(f)f.onsubmit=e=>{e.preventDefault();const t=$('bancoIn').value.trim();if(!t)return;save('ideias',{id:uid(),titulo:t,gancho:'',status:'Nova',fonte:'anotacao',formato:'Carrossel',pilar:'',cenas:[]});toast('Guardada no banco de ideias.')};
}
async function radar(){
  const v=await ai(`Pesquise na web o que está em alta nesta semana para criadoras de conteúdo UGC no Brasil e nos temas: beleza e autocuidado, casa e lifestyle, alimentação e consumo, mercado UGC, marketing e marca pessoal. Responda só com JSON: {"radar":[{"t":"assunto em até 50 caracteres, minúsculo","url":"link https da fonte"}]} com até 8 itens, só com fontes reais encontradas.`,{json:true,search:true,label:'Pesquisando o que está em alta'});
  if(!v||!Array.isArray(v.radar)){if(v)toast('A pesquisa não trouxe assuntos. Tente de novo.');return}
  setCfg({radar:v.radar.slice(0,8).map(r=>({t:String(r.t||'').slice(0,80),url:String(r.url||'')})).filter(r=>r.t),radarEm:today()});toast('Radar atualizado.');
}

/* ---------- NOVO POST ---------- */
let tab='roteiro',curId=null;
const curPost=()=>curId?get('posts',curId):null;
function fotosSeq(sl){if(!FOTOS.length)return;let k=0;sl.forEach(s=>{const need=LAY[s.layout]?.fotos||0;s.fotos=Array.isArray(s.fotos)?s.fotos.slice(0,need):[];for(let j=0;j<need;j++)if(!s.fotos[j]){s.fotos[j]=FOTOS[k%FOTOS.length].id;k++}})}
/* base na ordem do post "Sobre mim": capa, chips + barra, cartão, numerada, faixa, frase forte, chamada final */
function slidesBase(tema,gancho){return[
  base({layout:'capa',kicker:'novo post',pre:'olha só,',titulo:tituloRico(tema),texto:gancho?String(gancho).slice(0,120):'',selo:'arrasta →'}),
  base({layout:'lista',kicker:'o contexto',titulo:'o que você *precisa* saber',itens:['ponto um','ponto dois','ponto três'],extra:'resumo',texto:'explique em uma frase curta'}),
  base({layout:'cartao',kicker:'na prática',titulo:'como isso *funciona*',texto:'primeiro bloco do cartão\n\nsegundo bloco do cartão',selo:'dica',texto2:'uma frase que fecha a ideia.'}),
  base({layout:'numerada',kicker:'passo a passo',titulo:'faz assim:',itens:['primeiro passo','segundo passo','terceiro passo','quarto passo','quinto passo']}),
  base({layout:'faixa',kicker:'o jeito bia',titulo:'sem enrolação,',extra:'papo de amiga.',itens:['O QUE É | explique em poucas palavras','POR QUE | o motivo que importa pra ela']}),
  base({layout:'frase',kicker:'resumindo',titulo:'é *conversa,*\nnão ~publi.~',texto:'a frase que você quer que fique na cabeça.',selo:'salva esse post'}),
  base({layout:'cta',kicker:'próximo passo',titulo:'me acompanha\n*por aqui.*',extra:'quer mais disso?',cta:'segue e salva pra não esquecer'})]}
const RJSON='{"layout":"capa|lista|cartao|numerada|faixa|frase|cta","kicker":"rótulo curto em minúsculas","pre":"só na capa: abertura curta","titulo":"título curto, \\n quebra linha, *palavra* em destaque itálico, ~palavra~ riscada","texto":"texto de apoio curto","texto2":"só no cartao: frase final","itens":["só em lista (chips de 1 a 3 palavras), numerada (até 6 itens curtos) e faixa (\'RÓTULO | texto\', até 3)"],"extra":"lista: texto grande da barra; faixa: frase da faixa em itálico; cta: linha pequena da caixa","selo":"capa, cartao e frase: selo de até 3 palavras","cta":"só no cta: chamada da caixa"}';
const sOut=s=>({layout:s.layout,kicker:s.kicker,pre:s.pre,titulo:s.titulo,texto:s.texto,texto2:s.texto2,itens:s.itens,extra:s.extra,selo:s.selo,cta:s.cta});
function sIn(x,old){const lay=LAY[x?.layout]?x.layout:(old?.layout||'frase');const o=old&&old.layout===lay?old:{};const str=v=>v==null?'':String(v);
  return base({...o,layout:lay,kicker:str(x.kicker),pre:str(x.pre),titulo:str(x.titulo),texto:str(x.texto),texto2:str(x.texto2),itens:Array.isArray(x.itens)?x.itens.map(str).filter(Boolean).slice(0,6):[],extra:str(x.extra),selo:str(x.selo),cta:str(x.cta)})}
function setPost(p,msg){save('posts',p,msg)}
async function criarPost(tema,ideia){
  await loadFonts();await fotosLoad();
  const p={id:uid(),titulo:tema,tema:ideia?.universo||'',pilar:ideia?.pilar||'',objetivo:ideia?.objetivo||'',plataforma:'Instagram',formato:'Carrossel',date:'',hora:'',status:'Ideia',legenda:'',cta:ideia?.cta||'',roteiroId:'',link:'',obs:'',ideaId:ideia?.id||'',
    slides:slidesBase(tema,ideia?.gancho),aprovado:false,chat:[{r:'a',t:`vamos criar sobre “${tema}”. ${aiOn()?'vou montar o roteiro primeiro, pra você aprovar.':'a IA está desligada, então deixei uma base. edite o roteiro do seu jeito.'}`}]};
  fotosSeq(p.slides);save('posts',p,'Criado no Novo post');
  if(ideia)save('ideias',{...get('ideias',ideia.id),status:'Virou postagem',postId:p.id});
  tab='roteiro';go('post',p.id);
  if(aiOn())roteiroIA(p.id,ideia);
}
async function roteiroIA(id,ideia){
  const p=get('posts',id);
  const v=await ai(`Monte o roteiro de um carrossel de 7 slides para o Instagram da Bia Sobrinho (${ARROBA}) sobre: "${p.titulo}".${ideia?.gancho?` Gancho: "${ideia.gancho}".`:''}${ideia?.angulo||ideia?.desenvolvimento?` Ângulo: ${ideia.angulo||ideia.desenvolvimento}.`:''}${(ideia?.cenas||[]).length?` Sugestão de sequência: ${ideia.cenas.join(' | ')}.`:''}
Use os layouts do carrossel dela, de preferência nesta ordem: capa, lista, cartao, numerada, faixa, frase, cta (o primeiro é sempre capa e o último é sempre cta). Escreva em minúsculas, frases curtas, papo de amiga com visão de negócio. Títulos com no máximo 8 palavras. Não invente números nem resultados.
Responda só com JSON: {"fala":"mensagem curta sua para ela","slides":[${RJSON}],"legenda":"legenda com CTA e até 5 hashtags"}`,{json:true,label:'Montando o roteiro'});
  const q=get('posts',id);if(!q)return;
  if(v&&Array.isArray(v.slides)&&v.slides.length){const sl=v.slides.slice(0,10).map((x,i)=>{const s=sIn(x,q.slides[i]);if(!x.layout)s.layout=SEQ[i%SEQ.length];return s});fotosSeq(sl);
    setPost({...q,slides:sl,legenda:String(v.legenda||q.legenda||''),status:'Roteirizado',chat:[...(q.chat||[]),{r:'a',t:String(v.fala||'roteiro pronto! lê com calma e, quando gostar, clica em “aprovar roteiro”.')}]},'Roteiro feito pela IA')}
}
async function enviar(t){
  const p=curPost();if(!p){criarPost(t);return}
  const chat=[...(p.chat||[]),{r:'u',t}];
  if(!aiOn()){setPost({...p,chat:[...chat,{r:'a',t:'a IA está desligada (configure a chave em Configurações). dá pra mudar tudo à mão: aba roteiro ou o lápis em cada slide.'}]});return}
  setPost({...p,chat});
  const v=await ai(`Estamos editando um carrossel da Bia Sobrinho sobre "${p.titulo}". Slides atuais (JSON): ${JSON.stringify(p.slides.map(sOut))}. Legenda atual: ${JSON.stringify(p.legenda||'')}. Conversa recente: ${chat.slice(-8).map(m=>(m.r==='u'?'ela':'você')+': '+m.t).join(' | ')}.
Faça a mudança que ela pediu por último e mantenha o resto igual, inclusive o layout de cada slide. Texto em minúsculas, *palavra* em destaque, ~palavra~ riscada, \\n quebra linha.
Responda só com JSON: {"fala":"resposta curta sua","slides":[${RJSON}],"legenda":"..."}`,{json:true,label:'Ajustando o post'});
  const q=get('posts',p.id);if(!q)return;
  if(v&&Array.isArray(v.slides)&&v.slides.length){const sl=v.slides.slice(0,10).map((x,i)=>sIn(x,q.slides[i]));fotosSeq(sl);setPost({...q,slides:sl,legenda:v.legenda!=null?String(v.legenda):q.legenda,chat:[...(q.chat||[]),{r:'a',t:String(v.fala||'feito!')}]},'Ajuste pela conversa')}
  else setPost({...q,chat:[...(q.chat||[]),{r:'a',t:'não consegui agora. tenta de novo daqui a pouco.'}]});
}
export function viewPost(arg){
  curId=arg&&get('posts',arg)?arg:null;const p=curPost();if(p&&migraPost(p))persist();
  const tabs=[['roteiro','roteiro'],['carrossel','carrossel'],['legenda','legenda'],['fotos','fotos']];
  if(!p){
    const abertos=list('posts').filter(x=>Array.isArray(x.slides)&&x.status!=='Publicado'&&x.status!=='Cancelado').sort((a,b)=>(b.upd||0)-(a.upd||0));
    const fila=list('ideias').filter(i=>i.status==='Selecionada');
    return head('Novo post','Comece por um tema, uma ideia fixada na pauta ou continue um carrossel',`<button class="btn" data-a="go" data-r="pauta">abrir pauta</button>`)+
    `<div class="pcriar"><section class="card pchat"><div class="msgs"><div class="m a">sobre o que vai ser o post? escreva o tema aqui embaixo${fila.length?' ou escolha uma ideia fixada':''}.</div>${fila.length?`<div class="chips">${fila.slice(0,6).map(i=>`<button class="btn sm" data-a="pCriar" data-id="${i.id}">${esc(i.titulo)}</button>`).join('')}</div>`:''}</div><form class="chatin" data-chat><input id="chatIn" placeholder="tema do post" aria-label="Tema do post" autocomplete="off"><button class="btn pri icon" aria-label="Começar">${ic('arrow',18)}</button></form></section>
    <section class="card"><h2 class="grph">carrosséis em <em>andamento</em></h2>${abertos.length?`<div class="slides">${abertos.map(x=>`<button class="sl" data-a="go" data-r="post" data-arg="${x.id}" aria-label="Abrir ${esc(x.titulo)}"><span data-mini="${x.id}"></span><span class="slt">${esc(x.titulo)}<small>${esc(x.status)} · ${pl(x.slides.length,'slide','slides')}</small></span></button>`).join('')}</div>`:'<p class="muted">Nenhum carrossel aberto ainda.</p>'}</section></div>`;
  }
  const chips=p.aprovado?`<div class="chips">${['deixa a capa mais curta','mais emoji','sem emoji','tom mais direto'].map(q=>`<button class="btn sm" data-a="pChip" data-q="${q}">${q}</button>`).join('')}</div>`:'';
  let body='';
  if(tab==='roteiro')body=`<div class="rot">${p.slides.map((s,i)=>`<div class="r"><b>${i+1}</b><div><span class="small muted">${esc(LAY[s.layout]?.n||'')}</span><textarea rows="2" data-rt="${i}" aria-label="Título do slide ${i+1}">${esc(s.titulo)}</textarea><input data-ra="${i}" value="${esc(s.texto)}" placeholder="texto de apoio" aria-label="Texto do slide ${i+1}"></div></div>`).join('')}</div><p class="small muted">uma linha aqui é uma linha no slide. *palavra* fica em itálico de destaque e ~palavra~ sai riscada. o resto (chips, selos, itens) você muda clicando no slide, na aba carrossel.</p>${p.aprovado?'':`<button class="btn pri" data-a="pAprovarRot">aprovar roteiro</button>`}`;
  else if(tab==='carrossel')body=`<div class="slides">${p.slides.map((s,i)=>`<button class="sl" data-a="pEdit" data-i="${i}" aria-label="Editar slide ${i+1}"><span data-sl="${i}"></span><span class="pen">${ic('pen',16)}</span></button>`).join('')}</div>`;
  else if(tab==='legenda')body=`<textarea id="legTa" rows="10" aria-label="Legenda">${esc(p.legenda||'')}</textarea><div class="acts"><button class="btn sm" data-a="pCopLeg">copiar legenda</button><span class="small muted" id="legN">${(p.legenda||'').length} de 2.200 caracteres</span></div>`;
  else body=fotosHtml();
  return head('Novo post',`${p.titulo} · ${p.status}`,`<button class="btn" data-a="editPost" data-id="${p.id}">data e status</button><button class="btn" data-a="go" data-r="post">começar outro</button>`)+
  `<div class="pcriar"><section class="card pchat"><div class="msgs" id="msgs">${(p.chat||[]).map(m=>`<div class="m ${m.r==='u'?'u':'a'}">${esc(m.t)}</div>`).join('')}${chips}</div><form class="chatin" data-chat><input id="chatIn" placeholder="o que você quer mudar?" aria-label="Mensagem" autocomplete="off"><button class="btn pri icon" aria-label="Enviar">${ic('arrow',18)}</button></form></section>
  <section class="card"><div class="ptop"><div class="ptabs">${tabs.map(([v,l])=>`<button class="btn" data-a="pTab" data-v="${v}" aria-pressed="${tab===v}">${l}</button>`).join('')}</div><div class="acts" style="margin:0"><button class="btn sm" data-a="pAddSlide">${ic('plus',14)} slide</button><button class="btn sm pri" data-a="pBaixar">baixar tudo</button></div></div>${body}</section></div>`;
}
function fotosHtml(){return`<label class="drop" for="fotoIn"><b>solte suas fotos aqui</b> ou clique para escolher<br><span class="small muted">ficam só neste aparelho e entram nos slides automaticamente</span></label><input type="file" id="fotoIn" accept="image/*" multiple hidden><div class="fotos">${FOTOS.map(f=>`<div class="ft"><img src="${f.src}" alt="foto"><button class="btn icon sm" data-a="pFotoDel" data-id="${f.id}" aria-label="Apagar foto">${ic('x',14)}</button></div>`).join('')}</div>${FOTOS.length?'':'<p class="small muted">Sem foto, o slide mostra o espaço marcado “sua foto” até você escolher uma.</p>'}`}
function bindPost(){
  const f=document.querySelector('[data-chat]');if(f)f.onsubmit=e=>{e.preventDefault();const t=$('chatIn').value.trim();if(!t)return;$('chatIn').value='';enviar(t)};
  const ms=$('msgs');if(ms)ms.scrollTop=ms.scrollHeight;
  const p=curPost();
  document.querySelectorAll('[data-rt],[data-ra]').forEach(el=>el.oninput=()=>{const q=curPost();if(!q)return;const i=+(el.dataset.rt??el.dataset.ra);q.slides[i][el.dataset.rt!=null?'titulo':'texto']=el.value;q.upd=Date.now();persist()});
  const lt=$('legTa');if(lt)lt.oninput=()=>{const q=curPost();q.legenda=lt.value;q.upd=Date.now();persist();$('legN').textContent=lt.value.length+' de 2.200 caracteres'};
  const fi=$('fotoIn');if(fi){fi.onchange=()=>{addFotos([...fi.files]);fi.value=''};const dz=document.querySelector('.drop');dz.ondragover=e=>e.preventDefault();dz.ondrop=e=>{e.preventDefault();addFotos([...e.dataTransfer.files])}}
  const need=!fotosOk||!fontsOk();
  const mount=()=>{if(p)document.querySelectorAll('[data-sl]').forEach(el=>{const j=+el.dataset.sl,s=p.slides[j];if(s&&!el.firstChild)el.appendChild(mini(s,j,p.slides.length))});document.querySelectorAll('[data-mini]').forEach(el=>{const x=get('posts',el.dataset.mini);if(x&&x.slides?.[0]&&!el.firstChild){migraPost(x);el.appendChild(mini(x.slides[0],0,x.slides.length))}});if(tab==='fotos'&&need&&p)rerender()};
  if(need)loadFonts().then(fotosLoad).then(mount);else mount();
}
async function baixarTudo(){const p=curPost();if(!p)return;await loadFonts();await fotosLoad();const slug=norm(p.titulo).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'post';
  for(let i=0;i<p.slides.length;i++){const c=mini(p.slides[i],i,p.slides.length);const b=await new Promise(r=>c.toBlob(r,'image/png'));const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${slug}-${i+1}.png`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);await new Promise(r=>setTimeout(r,250))}
  toast(pl(p.slides.length,'slide baixado','slides baixados')+'.')}

/* ---------- editor de slide: layout do post "Sobre mim", cor de fundo da marca, textos e fotos ---------- */
let dlg=null,ei=0,hist=[],orig=null,slot=0;
const BGS=['ameixa','osso','oliva','ferr','cafe'];
function ensureDlg(){if(dlg)return;document.body.insertAdjacentHTML('beforeend',`<dialog id="edDlg" class="eddlg" aria-labelledby="edTtl"><div class="ed"><div class="stage"><canvas id="edCv" width="${W}" height="${H}" aria-label="Slide em edição"></canvas></div><div class="pn">
  <div class="edh"><h2 id="edTtl">slide 1</h2><div class="acts" style="margin:0"><button class="btn icon" id="edPrev" aria-label="Slide anterior">‹</button><span class="small" id="edPos"></span><button class="btn icon" id="edNext" aria-label="Próximo slide">›</button></div></div>
  <span class="fl">layout</span><div class="cseg" id="edLay"></div>
  <span class="fl">cor do fundo</span><div class="csw" id="edBg"></div>
  <div id="edFields"></div><p class="small muted">*palavra* fica em itálico de destaque e ~palavra~ sai riscada.</p>
  <div id="edFotoBox"><span class="fl">fotos</span><div class="cseg" id="edSlots"></div><div class="thumbs" id="edFotos"></div>
  <label class="fl" for="edZoom">aproximar foto</label><input type="range" id="edZoom" min="100" max="200" step="5">
  <label class="fl" for="edFy">posição da foto (em cima ↔ embaixo)</label><input type="range" id="edFy" min="0" max="100" step="5"></div>
  <div class="foot"><button class="btn icon" id="edUndo" aria-label="Desfazer">↶</button><button class="btn" id="edOrig">voltar ao original</button><button class="btn" id="edDown">baixar slide</button><button class="btn danger" id="edDel">apagar</button><button class="btn pri" id="edOk">pronto</button></div>
  <input type="file" id="edFile" accept="image/*" multiple hidden></div></div></dialog>`);
  dlg=$('edDlg');
  const cur=()=>curPost().slides[ei];
  const push=()=>{hist.push(JSON.stringify(cur()));if(hist.length>60)hist.shift();$('edUndo').disabled=false};
  const keep=()=>{const p=curPost();p.upd=Date.now();persist()};
  dlg.querySelector('.pn').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,v=b.dataset.v||'';if(k==='addfoto'){$('edFile').click();return}
    if(k==='slot'){slot=+v;fillEd();return}
    push();const s=cur();
    if(k==='layout'){s.layout=v;s.bg=null;fotosSeq([s])}
    else if(k==='bg')s.bg=v||null;
    else if(k==='foto'){s.fotos=Array.isArray(s.fotos)?s.fotos:[];s.fotos[slot]=v||null}
    keep();fillEd(true);redraw()});
  dlg.querySelector('#edFields').addEventListener('focusin',e=>{if(e.target.matches('[data-f]'))push()});
  dlg.querySelector('#edFields').addEventListener('input',e=>{const el=e.target.closest('[data-f]');if(!el)return;const f=el.dataset.f;cur()[f]=f==='itens'?el.value.split('\n').map(x=>x.trim()).filter(Boolean):el.value;keep();redraw()});
  $('edFile').onchange=()=>{addFotos([...$('edFile').files]);$('edFile').value=''};
  for(const [id,k] of [['edZoom','zoom'],['edFy','fy']]){$(id).addEventListener('pointerdown',push);$(id).addEventListener('keydown',push);$(id).oninput=()=>{cur()[k]=+$(id).value;keep();redraw()}}
  $('edUndo').onclick=()=>{const h=hist.pop();if(h){curPost().slides[ei]=JSON.parse(h);keep();fillEd(true);redraw()}};
  $('edOrig').onclick=()=>{push();curPost().slides[ei]=JSON.parse(orig);keep();fillEd(true);redraw()};
  $('edDel').onclick=()=>{const p=curPost();if(p.slides.length<2){toast('O post precisa de pelo menos um slide.');return}const [rm]=p.slides.splice(ei,1);const at=ei;keep();dlg.close();toast('Slide apagado.',()=>{p.slides.splice(at,0,rm);keep();rerender()})};
  $('edDown').onclick=async()=>{const p=curPost();const c=mini(cur(),ei,p.slides.length);const b=await new Promise(r=>c.toBlob(r,'image/png'));const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`slide-${ei+1}.png`;document.body.appendChild(a);a.click();a.remove()};
  $('edOk').onclick=()=>dlg.close();
  dlg.addEventListener('close',()=>{document.body.classList.remove('lock');rerender()});
  const mv=d=>{const n=ei+d;if(n<0||n>=curPost().slides.length)return;ei=n;slot=0;orig=JSON.stringify(cur());hist=[];fillEd(true);redraw()};
  $('edPrev').onclick=()=>mv(-1);$('edNext').onclick=()=>mv(1);
  dlg.addEventListener('keydown',e=>{if(e.target.matches('input,textarea'))return;if(e.key==='ArrowLeft')mv(-1);if(e.key==='ArrowRight')mv(1)});
}
function fillEd(fields){const p=curPost(),s=p.slides[ei],n=p.slides.length,L=LAY[s.layout]||LAY.capa;$('edTtl').textContent='slide '+(ei+1);$('edPos').textContent=`${ei+1} de ${n}`;
  $('edLay').innerHTML=Object.entries(LAY).map(([k,l])=>`<button type="button" data-k="layout" data-v="${k}" aria-pressed="${s.layout===k}">${esc(l.n)}</button>`).join('');
  const auto=L.bg==='foto'?'foto':CORN[L.bg];
  $('edBg').innerHTML=`<button type="button" data-k="bg" data-v="" aria-pressed="${!s.bg}" aria-label="do layout (${auto})" title="do layout (${auto})" class="auto"></button>`+BGS.map(c=>`<button type="button" data-k="bg" data-v="${c}" aria-pressed="${s.bg===c}" aria-label="${CORN[c]}" title="${CORN[c]}" style="background:${COR[c]}"></button>`).join('');
  if(fields||!$('edFields').childElementCount||$('edFields').dataset.lay!==s.layout+ei){$('edFields').dataset.lay=s.layout+ei;
    $('edFields').innerHTML=Object.entries(L.f).map(([f,lb])=>{const id='edF_'+f,v=f==='itens'?(s.itens||[]).join('\n'):String(s[f]||'');const big=f==='titulo'||f==='itens'||(f==='texto'&&s.layout==='cartao');
      return`<label class="fl" for="${id}">${esc(lb)}</label>${big?`<textarea id="${id}" data-f="${f}" rows="${f==='itens'?4:3}">${esc(v)}</textarea>`:`<input id="${id}" data-f="${f}" value="${esc(v)}">`}`}).join('')}
  const nf=L.fotos;$('edFotoBox').hidden=!nf;if(slot>=nf)slot=0;const fs=s.fotos||[];
  $('edSlots').innerHTML=nf>1?Array.from({length:nf},(_,j)=>`<button type="button" data-k="slot" data-v="${j}" aria-pressed="${slot===j}">foto ${j+1}</button>`).join(''):'';
  $('edFotos').innerHTML=`<button type="button" data-k="foto" data-v="" aria-pressed="${!fs[slot]}" aria-label="sem foto">sem</button>`+FOTOS.map(f=>`<button type="button" data-k="foto" data-v="${f.id}" aria-pressed="${fs[slot]===f.id}" aria-label="foto"><img src="${f.src}" alt=""></button>`).join('')+`<button type="button" data-k="addfoto" aria-label="adicionar foto">+</button>`;
  $('edZoom').value=s.zoom||100;$('edFy').value=s.fy??35;
  $('edUndo').disabled=!hist.length;$('edPrev').disabled=ei===0;$('edNext').disabled=ei===n-1}
function redraw(){const p=curPost();draw($('edCv').getContext('2d'),p.slides[ei],{i:ei,n:p.slides.length,img:imgFn})}
async function abrir(i){await loadFonts();await fotosLoad();ensureDlg();ei=i;slot=0;orig=JSON.stringify(curPost().slides[i]);hist=[];fillEd(true);dlg.showModal();document.body.classList.add('lock');redraw()}

/* ---------- ações ---------- */
Object.assign(A,{
  radar:()=>radar(),
  pAprovar:el=>{const i=get('ideias',el.dataset.id);toast('Aprovada: abrindo no Novo post.');criarPost(i.titulo,i)},
  pCriar:el=>{const i=get('ideias',el.dataset.id);criarPost(i.titulo,i)},
  pFixar:el=>{const i=get('ideias',el.dataset.id);save('ideias',{...i,status:i.status==='Selecionada'?'Nova':'Selecionada'});toast(i.status==='Selecionada'?'Ideia desafixada.':'Ideia fixada. Ela também aparece como selecionada no planner.')},
  pRecusar:el=>{const i=get('ideias',el.dataset.id),st=i.status;save('ideias',{...i,status:'Descartada'});toast('Ideia descartada.',()=>save('ideias',{...get('ideias',i.id),status:st}))},
  pTab:el=>{tab=el.dataset.v;rerender()},
  pChip:el=>enviar(el.dataset.q),
  pAprovarRot:()=>{const p=curPost();tab='carrossel';setPost({...p,aprovado:true,status:p.status==='Ideia'?'Roteirizado':p.status,chat:[...(p.chat||[]),{r:'u',t:'aprovei o roteiro ✓'},{r:'a',t:`seu carrossel tá pronto, ${pl(p.slides.length,'slide','slides')}. clica num slide pra editar.`}]},'Roteiro aprovado')},
  pEdit:el=>abrir(+el.dataset.i),
  pAddSlide:()=>{const p=curPost();if(!p)return;p.slides.push(base({layout:'frase',kicker:'novo slide',titulo:'novo *slide*'}));p.upd=Date.now();persist();tab='carrossel';rerender();abrir(p.slides.length-1)},
  pBaixar:()=>baixarTudo(),
  pCopLeg:()=>copyText(curPost()?.legenda||''),
  pFotoDel:async el=>{const id=el.dataset.id;await fotoDel(id);for(const p of list('posts'))if(Array.isArray(p.slides))for(const s of p.slides)if(Array.isArray(s.fotos))s.fotos=s.fotos.map(f=>f===id?null:f);persist();rerender()},
});
Object.assign(binders,{pauta:bindPauta,post:bindPost});
