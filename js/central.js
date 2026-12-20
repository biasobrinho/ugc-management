/* central.js — Pauta de hoje (ideias com capa), Novo post (roteiro, carrossel com editor de capa, legenda) e pasta de fotos.
   As fotos ficam só neste aparelho (IndexedDB 'ugcm-fotos'); os slides guardam apenas o id da foto. */
import {D,list,get,save,persist,uid,esc,today,pl,norm,setCfg} from './core.js';
import {$,ic,toast,openModal,closeModal,copyText,empty} from './ui.js';
import {A,go,rerender,U,setU} from './nav.js';
import {ai,aiOn} from './ai.js';
import {binders} from './criacao.js';
import {head} from './jobs.js';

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

/* ---------- desenho dos slides (1080×1350) ---------- */
const W=1080,H=1350;
const COR={branco:'#FFFFFF',osso:'#F2E8DA',rosa:'#EBCAD5',mel:'#F6D9A8',ferr:'#B8502F',ameixa:'#3A1F2D',cafe:'#211713',oliva:'#626B4A'};
const CORN={branco:'branco',osso:'osso',rosa:'rosa',mel:'mel',ferr:'ferrugem',ameixa:'ameixa',cafe:'café',oliva:'oliva'};
const FONTES={forte:['900','"Sofia Sans Condensed"'],fina:['400','"Sofia Sans Condensed"'],classica:['400','"Instrument Serif"'],mao:['600','Caveat'],simples:['700','Montserrat']};
const FN={forte:'forte',fina:'fina',classica:'clássica',mao:'à mão',simples:'simples'};
const ESTILOS={cheia:'foto cheia',polaroid:'polaroid',janela:'janelinha',papel:'papel',pb:'preto e branco',liso:'sem foto'};
const FUNDOS={nada:'nenhum',faixa:'faixa',papel:'papel'};
const CORES=Object.keys(COR);
const base=s=>Object.assign({texto:'',apoio:'',estilo:'cheia',fonte:'forte',size:100,cor:null,hl:null,fundo:'nada',bg:'ameixa',foto:null,x:.08,y:.62,zoom:100},s);
const dark=c=>['ameixa','cafe','ferr','oliva'].includes(c);
const arroba=()=>D.cfg.arroba||'@biasobrinho';
function parse(t){return String(t||'').split('\n').map(l=>{const seg=[];l.split(/(\*[^*]+\*)/).forEach(p=>{if(!p)return;if(/^\*[^*]+\*$/.test(p))seg.push({t:p.slice(1,-1),h:1});else seg.push({t:p,h:0})});return seg})}
function cover(ctx,img,x,y,w,h,zoom,gray){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();const k=Math.max(w/img.width,h/img.height)*(zoom||100)/100;const iw=img.width*k,ih=img.height*k;if(gray)ctx.filter='grayscale(1) contrast(1.1)';ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);ctx.restore()}
function star(ctx,x,y,r,fill){ctx.save();ctx.translate(x,y);ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rad=i%2?r*.38:r;ctx.lineTo(Math.cos(a-Math.PI/2)*rad,Math.sin(a-Math.PI/2)*rad)}ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.restore()}
function ph(ctx,x,y,w,h){ctx.fillStyle=COR.rosa;ctx.fillRect(x,y,w,h);ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='rgba(255,255,255,.45)';for(let i=x-h;i<x+w;i+=60){ctx.beginPath();ctx.moveTo(i,y+h);ctx.lineTo(i+h,y);ctx.lineTo(i+h+26,y);ctx.lineTo(i+26,y+h);ctx.fill()}ctx.restore();star(ctx,x+w/2,y+h/2,70,'#fff')}
function rr(ctx,x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)}
function wrap(ctx,t,x,y,mw,lh){let l='',n=0;for(const w of t.split(' ')){const tt=l?l+' '+w:w;if(ctx.measureText(tt).width>mw&&l){ctx.fillText(l,x,y+n*lh);l=w;n++}else l=tt}ctx.fillText(l,x,y+n*lh)}
function framed(ctx,img,s,rot,frame){ctx.save();ctx.translate(W/2,H*.4);ctx.rotate(rot);ctx.shadowColor='rgba(0,0,0,.25)';ctx.shadowBlur=40;ctx.shadowOffsetY=16;ctx.fillStyle='#fff';
  if(frame==='polaroid'){ctx.fillRect(-380,-400,760,860);ctx.shadowColor='transparent';if(img)cover(ctx,img,-345,-365,690,690,s.zoom);else ph(ctx,-345,-365,690,690)}
  else{rr(ctx,-410,-380,820,760,34);ctx.fill();ctx.shadowColor='transparent';[COR.ferr,COR.mel,COR.oliva].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(-360+i*44,-334,13,0,7);ctx.fill()});ctx.save();rr(ctx,-380,-296,760,646,20);ctx.clip();if(img)cover(ctx,img,-380,-296,760,646,s.zoom);else ph(ctx,-380,-296,760,646);ctx.restore()}
  ctx.restore()}
export function draw(ctx,s,opt={}){
  s=base(s);const img=s.foto?IMG[s.foto]:null,dk=dark(s.bg);
  ctx.save();ctx.clearRect(0,0,W,H);ctx.fillStyle=COR[s.bg]||COR.ameixa;ctx.fillRect(0,0,W,H);
  let est=s.estilo;if(!img&&(est==='cheia'||est==='pb'))est='liso';
  const full=est==='cheia'||est==='pb',frame=est==='polaroid'||est==='janela';
  if(full){cover(ctx,img,0,0,W,H,s.zoom,est==='pb');const g=ctx.createLinearGradient(0,H*.35,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(20,10,14,.65)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  else if(est==='liso'){ctx.globalAlpha=dk?.08:.22;ctx.fillStyle=dk?'#fff':COR.ameixa;for(let x=0;x<W;x+=90)ctx.fillRect(x,0,45,H);ctx.globalAlpha=1}
  else if(frame)framed(ctx,img,s,est==='polaroid'?-.04:.025,est);
  else if(est==='papel'){if(img){cover(ctx,img,0,0,W,H,s.zoom);ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(0,0,W,H)}else{ctx.globalAlpha=dk?.08:.2;ctx.fillStyle=dk?'#fff':COR.ameixa;for(let x=0;x<W;x+=60)for(let y=0;y<H;y+=60)if((x+y)/60%2===0)ctx.fillRect(x,y,60,60);ctx.globalAlpha=1}}
  const onPhoto=full||(est==='papel'&&img);
  const lines=parse(s.texto),f=FONTES[s.fonte]||FONTES.forte,fs=Math.round(118*s.size/100*(s.fonte==='mao'?1.15:1));
  let cor=s.cor?COR[s.cor]:s.fundo==='papel'?COR.ameixa:frame?(dk?'#fff':COR.ameixa):onPhoto?'#fff':(dk?'#fff':COR.ameixa);
  if(s.fundo==='faixa'&&!s.cor)cor=dk&&!onPhoto&&!frame?COR.ameixa:'#fff';
  const hl=s.hl?COR[s.hl]:(cor==='#fff'||cor===COR.branco?COR.rosa:COR.ferr);
  const fN=`${f[0]} ${fs}px ${f[1]}, sans-serif`,fH=`italic 400 ${Math.round(fs*1.12)}px "Instrument Serif", serif`;
  const meas=g=>{ctx.font=g.h&&s.fonte!=='mao'?fH:fN;return ctx.measureText(g.t).width};
  let k=1;const maxW=W*.84;for(const l of lines){const w=l.reduce((a,g)=>a+meas(g),0);if(w*k>maxW)k=maxW/w}
  const lh=fs*.98*k,tw=Math.max(1,...lines.map(l=>l.reduce((a,g)=>a+meas(g),0)*k)),th=lines.length*lh;
  let x=s.x*W,y=s.y*H;if(frame){y=Math.max(y,H*.78)}
  x=Math.max(30,Math.min(x,W-tw-30));y=Math.max(30,Math.min(y,H-th-(s.apoio?110:40)));
  const box={x:x-24,y:y-18,w:tw+48,h:th+28+(s.apoio?70:0)};
  if(s.fundo==='faixa'){ctx.fillStyle=dk&&!onPhoto&&!frame?'#fff':COR.ameixa;rr(ctx,box.x,box.y,box.w,box.h,10);ctx.fill()}
  if(s.fundo==='papel'){ctx.save();ctx.translate(box.x+box.w/2,box.y+box.h/2);ctx.rotate(-.025);ctx.shadowColor='rgba(0,0,0,.25)';ctx.shadowBlur=24;ctx.shadowOffsetY=8;ctx.fillStyle='#FFFDF8';ctx.fillRect(-box.w/2-10,-box.h/2-8,box.w+20,box.h+16);ctx.restore()}
  lines.forEach((l,i)=>{let cx=x;const by=y+lh*(i+.82);for(const g of l){ctx.font=(g.h&&s.fonte!=='mao'?fH:fN).replace(/(\d+)px/,(m,n)=>Math.round(n*k)+'px');ctx.fillStyle=g.h?hl:cor;if(onPhoto&&s.fundo==='nada'){ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=18}ctx.fillText(g.t,cx,by);ctx.shadowColor='transparent';cx+=ctx.measureText(g.t).width}});
  if(s.apoio){ctx.font='500 38px Montserrat, sans-serif';ctx.fillStyle=cor;ctx.globalAlpha=.9;wrap(ctx,s.apoio,x,y+th+52,Math.max(tw,600),46);ctx.globalAlpha=1}
  ctx.font='700 26px Montserrat, sans-serif';ctx.fillStyle=onPhoto||(dk&&!frame)?'rgba(255,255,255,.9)':COR.ameixa;ctx.fillText(arroba().toUpperCase(),60,80);
  if(!opt.noStar){star(ctx,W-120,140,46,dk&&est==='liso'?COR.mel:COR.rosa);star(ctx,W-200,230,22,'#fff')}
  if(opt.sel){ctx.strokeStyle=COR.ferr;ctx.lineWidth=4;ctx.setLineDash([14,10]);ctx.strokeRect(box.x,box.y,box.w,box.h);ctx.setLineDash([])}
  ctx.restore();return box}
function mini(s){const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'),s);return c}
let fontsReady=null;
const loadFonts=()=>fontsReady||(fontsReady=Promise.all(['900 40px "Sofia Sans Condensed"','400 40px "Sofia Sans Condensed"','italic 400 40px "Instrument Serif"','400 40px "Instrument Serif"','600 40px Caveat','700 40px Montserrat','500 40px Montserrat'].map(f=>document.fonts.load(f).catch(()=>{}))));

/* ---------- PAUTA DE HOJE ---------- */
const EST_SEQ=['papel','cheia','janela','polaroid','cheia','liso'],BG_SEQ=['ameixa','ferr','rosa','osso','oliva','mel'];
const naPauta=i=>(i.status==='Nova'||i.status==='Selecionada')&&i.fonte!=='anotacao';
const noBanco=i=>i.fonte==='anotacao'&&i.status!=='Descartada'&&i.status!=='Virou postagem';
function capaDe(i,n){const c=i.capa||{};const t=c.texto||String(i.titulo||'').split(' ').reduce((a,w,j,arr)=>{const lin=a[a.length-1];if((lin+' '+w).length>14&&lin)a.push(w);else a[a.length-1]=(lin?lin+' ':'')+w;return a},['']).slice(0,3).map((l,j,arr)=>j===arr.length-1&&!/\*/.test(l)?l.replace(/(\S+)$/,'*$1*'):l).join('\n');return base({texto:t,estilo:c.estilo||EST_SEQ[n%6],bg:c.bg||BG_SEQ[n%6],foto:FOTOS.length&&!['liso'].includes(c.estilo||EST_SEQ[n%6])?FOTOS[n%FOTOS.length].id:null})}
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
function fotosSeq(sl){if(!FOTOS.length)return;sl.forEach((s,i)=>{if(s.foto==null&&s.estilo!=='liso')s.foto=FOTOS[i%FOTOS.length].id})}
function slidesBase(tema,gancho){return[base({texto:capaDe({titulo:tema},0).texto,apoio:gancho?'':'',estilo:'cheia',bg:'ameixa'}),base({texto:'*1.* primeiro ponto',apoio:'explique em uma frase',estilo:'papel',bg:'osso',y:.4}),base({texto:'*2.* segundo ponto',apoio:'explique em uma frase',estilo:'janela',bg:'rosa'}),base({texto:'*3.* terceiro ponto',apoio:'explique em uma frase',estilo:'liso',bg:'ferr',y:.4}),base({texto:'salva pra\n*não esquecer*',apoio:'e me conta qual parte mais trava você',estilo:'polaroid',bg:'ameixa'})]}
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
  const v=await ai(`Monte o roteiro de um carrossel de 5 a 7 slides para o Instagram da Bia Sobrinho sobre: "${p.titulo}".${ideia?.gancho?` Gancho: "${ideia.gancho}".`:''}${ideia?.angulo||ideia?.desenvolvimento?` Ângulo: ${ideia.angulo||ideia.desenvolvimento}.`:''}${(ideia?.cenas||[]).length?` Sugestão de sequência: ${ideia.cenas.join(' | ')}.`:''}
Escreva em minúsculas, frases curtas, papo de amiga com visão de negócio. Não invente números nem resultados.
Responda só com JSON: {"fala":"mensagem curta sua para ela","slides":[{"texto":"título do slide em 1 a 3 linhas separadas por \\n, com *uma palavra* entre asteriscos para destaque","apoio":"frase de apoio curta ou vazio"}],"legenda":"legenda com CTA e até 5 hashtags"}`,{json:true,label:'Montando o roteiro'});
  const q=get('posts',id);if(!q)return;
  if(v&&Array.isArray(v.slides)&&v.slides.length){const est=['cheia','papel','janela','liso','polaroid','pb','papel'],bgs=['ameixa','osso','rosa','ferr','ameixa','cafe','mel'];const sl=v.slides.slice(0,10).map((x,i)=>base({texto:String(x.texto||''),apoio:String(x.apoio||''),estilo:i===0?q.slides[0]?.estilo||'cheia':est[i%7],bg:i===0?q.slides[0]?.bg||'ameixa':bgs[i%7],y:i%2?.42:.62}));fotosSeq(sl);
    setPost({...q,slides:sl,legenda:String(v.legenda||q.legenda||''),status:'Roteirizado',chat:[...(q.chat||[]),{r:'a',t:String(v.fala||'roteiro pronto! lê com calma e, quando gostar, clica em “aprovar roteiro”.')}]},'Roteiro feito pela IA')}
}
async function enviar(t){
  const p=curPost();if(!p){criarPost(t);return}
  const chat=[...(p.chat||[]),{r:'u',t}];
  if(!aiOn()){setPost({...p,chat:[...chat,{r:'a',t:'a IA está desligada (configure a chave em Configurações). dá pra mudar tudo à mão: aba roteiro ou o lápis em cada slide.'}]});return}
  setPost({...p,chat});
  const v=await ai(`Estamos editando um carrossel da Bia Sobrinho sobre "${p.titulo}". Slides atuais (JSON): ${JSON.stringify(p.slides.map(s=>({texto:s.texto,apoio:s.apoio})))}. Legenda atual: ${JSON.stringify(p.legenda||'')}. Conversa recente: ${chat.slice(-8).map(m=>(m.r==='u'?'ela':'você')+': '+m.t).join(' | ')}.
Faça a mudança que ela pediu por último e mantenha o resto igual. Texto dos slides em minúsculas, *uma palavra* entre asteriscos para destaque, linhas separadas por \\n.
Responda só com JSON: {"fala":"resposta curta sua","slides":[{"texto":"...","apoio":"..."}],"legenda":"..."}`,{json:true,label:'Ajustando o post'});
  const q=get('posts',p.id);if(!q)return;
  if(v&&Array.isArray(v.slides)&&v.slides.length)setPost({...q,slides:v.slides.slice(0,10).map((x,i)=>Object.assign(base(q.slides[i]||{estilo:'liso',bg:'ameixa'}),{texto:String(x.texto||''),apoio:String(x.apoio||'')})),legenda:v.legenda!=null?String(v.legenda):q.legenda,chat:[...(q.chat||[]),{r:'a',t:String(v.fala||'feito!')}]},'Ajuste pela conversa');
  else setPost({...q,chat:[...(q.chat||[]),{r:'a',t:'não consegui agora. tenta de novo daqui a pouco.'}]});
}
export function viewPost(arg){
  curId=arg&&get('posts',arg)?arg:null;const p=curPost();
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
  if(tab==='roteiro')body=`<div class="rot">${p.slides.map((s,i)=>`<div class="r"><b>${i+1}</b><div><textarea rows="2" data-rt="${i}" aria-label="Texto do slide ${i+1}">${esc(s.texto)}</textarea><input data-ra="${i}" value="${esc(s.apoio)}" placeholder="texto de apoio" aria-label="Apoio do slide ${i+1}"></div></div>`).join('')}</div><p class="small muted">uma linha aqui é uma linha no slide. *palavra* entre asteriscos fica em destaque.</p>${p.aprovado?'':`<button class="btn pri" data-a="pAprovarRot">aprovar roteiro</button>`}`;
  else if(tab==='carrossel')body=`<div class="slides">${p.slides.map((s,i)=>`<button class="sl" data-a="pEdit" data-i="${i}" aria-label="Editar slide ${i+1}"><span data-sl="${i}"></span><span class="pen">${ic('pen',16)}</span></button>`).join('')}</div>`;
  else if(tab==='legenda')body=`<textarea id="legTa" rows="10" aria-label="Legenda">${esc(p.legenda||'')}</textarea><div class="acts"><button class="btn sm" data-a="pCopLeg">copiar legenda</button><span class="small muted" id="legN">${(p.legenda||'').length} de 2.200 caracteres</span></div>`;
  else body=fotosHtml();
  return head('Novo post',`${p.titulo} · ${p.status}`,`<button class="btn" data-a="editPost" data-id="${p.id}">data e status</button><button class="btn" data-a="go" data-r="post">começar outro</button>`)+
  `<div class="pcriar"><section class="card pchat"><div class="msgs" id="msgs">${(p.chat||[]).map(m=>`<div class="m ${m.r==='u'?'u':'a'}">${esc(m.t)}</div>`).join('')}${chips}</div><form class="chatin" data-chat><input id="chatIn" placeholder="o que você quer mudar?" aria-label="Mensagem" autocomplete="off"><button class="btn pri icon" aria-label="Enviar">${ic('arrow',18)}</button></form></section>
  <section class="card"><div class="ptop"><div class="ptabs">${tabs.map(([v,l])=>`<button class="btn" data-a="pTab" data-v="${v}" aria-pressed="${tab===v}">${l}</button>`).join('')}</div><div class="acts" style="margin:0"><button class="btn sm" data-a="pAddSlide">${ic('plus',14)} slide</button><button class="btn sm pri" data-a="pBaixar">baixar tudo</button></div></div>${body}</section></div>`;
}
function fotosHtml(){return`<label class="drop" for="fotoIn"><b>solte suas fotos aqui</b> ou clique para escolher<br><span class="small muted">ficam só neste aparelho e entram nos slides automaticamente</span></label><input type="file" id="fotoIn" accept="image/*" multiple hidden><div class="fotos">${FOTOS.map(f=>`<div class="ft"><img src="${f.src}" alt="foto"><button class="btn icon sm" data-a="pFotoDel" data-id="${f.id}" aria-label="Apagar foto">${ic('x',14)}</button></div>`).join('')}</div>${FOTOS.length?'':'<p class="small muted">Sem foto, os slides saem com fundo listrado ou xadrez nas cores da marca.</p>'}`}
function bindPost(){
  const f=document.querySelector('[data-chat]');if(f)f.onsubmit=e=>{e.preventDefault();const t=$('chatIn').value.trim();if(!t)return;$('chatIn').value='';enviar(t)};
  const ms=$('msgs');if(ms)ms.scrollTop=ms.scrollHeight;
  const p=curPost();
  document.querySelectorAll('[data-rt],[data-ra]').forEach(el=>el.oninput=()=>{const q=curPost();if(!q)return;const i=+(el.dataset.rt??el.dataset.ra);q.slides[i][el.dataset.rt!=null?'texto':'apoio']=el.value;q.upd=Date.now();persist()});
  const lt=$('legTa');if(lt)lt.oninput=()=>{const q=curPost();q.legenda=lt.value;q.upd=Date.now();persist();$('legN').textContent=lt.value.length+' de 2.200 caracteres'};
  const fi=$('fotoIn');if(fi){fi.onchange=()=>{addFotos([...fi.files]);fi.value=''};const dz=document.querySelector('.drop');dz.ondragover=e=>e.preventDefault();dz.ondrop=e=>{e.preventDefault();addFotos([...e.dataTransfer.files])}}
  const need=!fotosOk||!document.fonts.check('900 20px "Sofia Sans Condensed"');
  const mount=()=>{if(p)document.querySelectorAll('[data-sl]').forEach(el=>{const s=p.slides[+el.dataset.sl];if(s&&!el.firstChild)el.appendChild(mini(s))});document.querySelectorAll('[data-mini]').forEach(el=>{const x=get('posts',el.dataset.mini);if(x&&x.slides?.[0]&&!el.firstChild)el.appendChild(mini(x.slides[0]))});if(tab==='fotos'&&need&&p)rerender()};
  if(need)loadFonts().then(fotosLoad).then(mount);else mount();
}
async function baixarTudo(){const p=curPost();if(!p)return;await loadFonts();await fotosLoad();const slug=norm(p.titulo).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'post';
  for(let i=0;i<p.slides.length;i++){const c=mini(p.slides[i]);const b=await new Promise(r=>c.toBlob(r,'image/png'));const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${slug}-${i+1}.png`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);await new Promise(r=>setTimeout(r,250))}
  toast(pl(p.slides.length,'slide baixado','slides baixados')+'.')}

/* ---------- editor de slide ---------- */
let dlg=null,ei=0,hist=[],orig=null,drag=null,box=null;
function ensureDlg(){if(dlg)return;document.body.insertAdjacentHTML('beforeend',`<dialog id="edDlg" class="eddlg" aria-labelledby="edTtl"><div class="ed"><div class="stage"><canvas id="edCv" width="${W}" height="${H}" aria-label="Slide em edição"></canvas></div><div class="pn">
  <div class="edh"><h2 id="edTtl">slide 1</h2><div class="acts" style="margin:0"><button class="btn icon" id="edPrev" aria-label="Slide anterior">‹</button><span class="small" id="edPos"></span><button class="btn icon" id="edNext" aria-label="Próximo slide">›</button></div></div>
  <label class="fl" for="edTxt">texto</label><textarea id="edTxt" rows="3"></textarea><p class="small muted">*palavra* fica em destaque. arraste o texto no slide.</p>
  <label class="fl" for="edApoio">texto de apoio</label><input id="edApoio">
  <label class="fl" for="edSize">tamanho da letra <span id="edSizeV"></span></label><input type="range" id="edSize" min="50" max="170" step="5">
  <span class="fl">visual</span><div class="cseg" id="edEstilo"></div><span class="fl">fonte</span><div class="cseg" id="edFonte"></div>
  <span class="fl">cor do texto</span><div class="csw" id="edCor"></div><span class="fl">cor do destaque</span><div class="csw" id="edHl"></div>
  <span class="fl">fundo do texto</span><div class="cseg" id="edFundo"></div><span class="fl">cor do fundo</span><div class="csw" id="edBg"></div>
  <span class="fl">foto</span><div class="thumbs" id="edFotos"></div><label class="fl" for="edZoom">aproximar foto</label><input type="range" id="edZoom" min="100" max="200" step="5">
  <div class="foot"><button class="btn icon" id="edUndo" aria-label="Desfazer">↶</button><button class="btn" id="edOrig">voltar ao original</button><button class="btn" id="edDown">baixar slide</button><button class="btn danger" id="edDel">apagar</button><button class="btn pri" id="edOk">pronto</button></div>
  <input type="file" id="edFile" accept="image/*" multiple hidden></div></div></dialog>`);
  dlg=$('edDlg');
  const cur=()=>curPost().slides[ei];
  const push=()=>{hist.push(JSON.stringify(cur()));if(hist.length>60)hist.shift();$('edUndo').disabled=false};
  const keep=()=>{const p=curPost();p.upd=Date.now();persist()};
  dlg.querySelector('.pn').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;let v=b.dataset.v||null;if(k==='addfoto'){$('edFile').click();return}push();if(k==='foto'&&v&&cur().estilo==='liso')cur().estilo='cheia';if(k==='size')v=+v;cur()[k]=v;keep();fillEd();redraw()});
  $('edFile').onchange=()=>{addFotos([...$('edFile').files]);$('edFile').value=''};
  for(const [id,k] of [['edTxt','texto'],['edApoio','apoio']]){$(id).addEventListener('focus',push);$(id).oninput=()=>{cur()[k]=$(id).value;keep();redraw()}}
  for(const [id,k] of [['edSize','size'],['edZoom','zoom']]){$(id).addEventListener('pointerdown',push);$(id).addEventListener('keydown',push);$(id).oninput=()=>{cur()[k]=+$(id).value;$('edSizeV').textContent=cur().size+'%';keep();redraw()}}
  $('edUndo').onclick=()=>{const h=hist.pop();if(h){curPost().slides[ei]=JSON.parse(h);keep();fillEd();redraw()}};
  $('edOrig').onclick=()=>{push();curPost().slides[ei]=JSON.parse(orig);keep();fillEd();redraw()};
  $('edDel').onclick=()=>{const p=curPost();if(p.slides.length<2){toast('O post precisa de pelo menos um slide.');return}const [rm]=p.slides.splice(ei,1);const at=ei;keep();dlg.close();toast('Slide apagado.',()=>{p.slides.splice(at,0,rm);keep();rerender()})};
  $('edDown').onclick=async()=>{const c=mini(cur());const b=await new Promise(r=>c.toBlob(r,'image/png'));const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`slide-${ei+1}.png`;document.body.appendChild(a);a.click();a.remove()};
  $('edOk').onclick=()=>dlg.close();
  dlg.addEventListener('close',()=>{document.body.classList.remove('lock');rerender()});
  const mv=d=>{const n=ei+d;if(n<0||n>=curPost().slides.length)return;ei=n;orig=JSON.stringify(cur());hist=[];fillEd();redraw()};
  $('edPrev').onclick=()=>mv(-1);$('edNext').onclick=()=>mv(1);
  dlg.addEventListener('keydown',e=>{if(e.target.matches('input,textarea'))return;if(e.key==='ArrowLeft')mv(-1);if(e.key==='ArrowRight')mv(1)});
  const cv=$('edCv'),pt=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}};
  cv.addEventListener('pointerdown',e=>{const p=pt(e);if(box&&p.x>=box.x&&p.x<=box.x+box.w&&p.y>=box.y&&p.y<=box.y+box.h){push();drag={dx:p.x-box.x-24,dy:p.y-box.y-18};cv.setPointerCapture(e.pointerId)}});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const p=pt(e),s=cur();s.x=Math.max(0,Math.min(1,(p.x-drag.dx)/W));s.y=Math.max(0,Math.min(1,(p.y-drag.dy)/H));redraw()});
  cv.addEventListener('pointerup',()=>{if(drag){drag=null;keep()}});
}
function fillEd(){const s=curPost().slides[ei],n=curPost().slides.length;$('edTtl').textContent='slide '+(ei+1);$('edPos').textContent=`${ei+1} de ${n}`;
  if(document.activeElement!==$('edTxt'))$('edTxt').value=s.texto;if(document.activeElement!==$('edApoio'))$('edApoio').value=s.apoio;
  $('edSize').value=s.size;$('edSizeV').textContent=s.size+'%';$('edZoom').value=s.zoom;
  const seg=(k,o,st)=>Object.entries(o).map(([v,l])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${s[k]===v}"${st?` style="${st(v)}"`:''}>${l}</button>`).join('');
  $('edEstilo').innerHTML=seg('estilo',ESTILOS);$('edFonte').innerHTML=seg('fonte',FN,v=>`font-family:${FONTES[v][1]};font-weight:${FONTES[v][0]}`);$('edFundo').innerHTML=seg('fundo',FUNDOS);
  const sw=(k,auto)=>(auto?`<button type="button" data-k="${k}" data-v="" aria-pressed="${!s[k]}" aria-label="automática" title="automática" class="auto"></button>`:'')+CORES.map(c=>`<button type="button" data-k="${k}" data-v="${c}" aria-pressed="${s[k]===c}" aria-label="${CORN[c]}" title="${CORN[c]}" style="background:${COR[c]}"></button>`).join('');
  $('edCor').innerHTML=sw('cor',1);$('edHl').innerHTML=sw('hl',1);$('edBg').innerHTML=sw('bg');
  $('edFotos').innerHTML=`<button type="button" data-k="foto" data-v="" aria-pressed="${!s.foto}" aria-label="sem foto">sem</button>`+FOTOS.map(f=>`<button type="button" data-k="foto" data-v="${f.id}" aria-pressed="${s.foto===f.id}" aria-label="foto"><img src="${f.src}" alt=""></button>`).join('')+`<button type="button" data-k="addfoto" aria-label="adicionar foto">+</button>`;
  $('edUndo').disabled=!hist.length;$('edPrev').disabled=ei===0;$('edNext').disabled=ei===n-1}
function redraw(){box=draw($('edCv').getContext('2d'),curPost().slides[ei],{sel:true})}
async function abrir(i){await loadFonts();await fotosLoad();ensureDlg();ei=i;orig=JSON.stringify(curPost().slides[i]);hist=[];fillEd();dlg.showModal();document.body.classList.add('lock');redraw()}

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
  pAddSlide:()=>{const p=curPost();if(!p)return;p.slides.push(base({texto:'novo *slide*',estilo:'liso',bg:'osso'}));p.upd=Date.now();persist();tab='carrossel';rerender();abrir(p.slides.length-1)},
  pBaixar:()=>baixarTudo(),
  pCopLeg:()=>copyText(curPost()?.legenda||''),
  pFotoDel:async el=>{const id=el.dataset.id;await fotoDel(id);for(const p of list('posts'))if(Array.isArray(p.slides))for(const s of p.slides)if(s.foto===id)s.foto=null;persist();rerender()},
});
Object.assign(binders,{pauta:bindPauta,post:bindPost});
