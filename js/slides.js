/* slides.js — desenho dos carrosséis na identidade da Bia (modelo "Sobre mim", 1080×1350).
   Fontes: títulos Bricolage Grotesque 800; destaques Newsreader itálico 600; corpo, rótulos, chips e selos Archivo.
   No texto: *palavra* = destaque em Newsreader itálico; ~palavra~ = riscado em Ferrugem; \n = quebra de linha. */
export const W=1080,H=1350,M=86,UW=908;
export const COR={osso:'#F2E8DA',ameixa:'#3A1F2D',ferr:'#B8502F',cafe:'#211713',oliva:'#626B4A'};
export const CORN={osso:'osso',ameixa:'ameixa',ferr:'ferrugem',cafe:'café',oliva:'oliva'};
const ACC='#D97B57',SALVIA='#A9B48C';
const T='"Bricolage Grotesque", "Archivo", sans-serif',N='Newsreader, Georgia, serif',A='Archivo, Arial, sans-serif';
export const ARROBA='@biasobbrinho';
/* layouts do post "Sobre mim": campos usados por cada um, com rótulo para o editor */
export const LAY={
  capa:{n:'capa',bg:'ameixa',fotos:1,f:{kicker:'pílula',pre:'frase de abertura (itálico)',titulo:'título',texto:'texto de apoio',selo:'selo inclinado'}},
  lista:{n:'chips + barra',bg:'osso',fotos:2,f:{kicker:'rótulo',titulo:'título',itens:'chips (um por linha)',extra:'barra: texto grande',texto:'barra: texto pequeno'}},
  cartao:{n:'cartão + foto',bg:'oliva',fotos:1,f:{kicker:'rótulo',titulo:'título',texto:'cartão (linha em branco separa os blocos)',selo:'selo na foto',texto2:'frase final'}},
  numerada:{n:'lista numerada',bg:'ferr',fotos:3,f:{kicker:'rótulo',titulo:'título',itens:'itens (um por linha)'}},
  faixa:{n:'faixa + colunas',bg:'osso',fotos:1,f:{kicker:'rótulo',titulo:'título',extra:'faixa (itálico)',itens:'blocos: RÓTULO | texto (um por linha)'}},
  frase:{n:'frase forte',bg:'cafe',fotos:1,f:{kicker:'rótulo',titulo:'título (use ~riscado~)',texto:'texto',selo:'selo'}},
  cta:{n:'chamada final',bg:'foto',fotos:1,f:{kicker:'pílula',titulo:'título',extra:'linha pequena da caixa',cta:'chamada da caixa'}}};
export const SEQ=['capa','lista','cartao','numerada','faixa','frase','cta'];
const dark=bg=>bg!=='osso';
/* ---------- texto ---------- */
function runs(t){const out=[];String(t||'').split(/(\*[^*\n]+\*|~[^~\n]+~)/).forEach(p=>{if(!p)return;if(/^\*.+\*$/.test(p))out.push({t:p.slice(1,-1),h:1});else if(/^~.+~$/.test(p))out.push({t:p.slice(1,-1),s:1});else out.push({t:p})});return out}
function fontOf(r,sz,hk){return r.h?`italic 600 ${Math.round(sz*hk)}px ${N}`:`800 ${sz}px ${T}`}
/* quebra o texto rico em linhas que cabem em maxW */
function layout(ctx,text,sz,maxW,hk){const lines=[];for(const para of String(text||'').split('\n')){let line=[],lw=0;const words=[];for(const r of runs(para))for(const w of r.t.split(/(\s+)/))if(w)words.push({...r,t:w});
  for(const w of words){ctx.font=fontOf(w,sz,hk);const ww=ctx.measureText(w.t).width;if(/^\s+$/.test(w.t)){if(line.length){line.push({...w,w:ww});lw+=ww}continue}
    if(lw+ww>maxW&&line.length){while(line.length&&/^\s+$/.test(line[line.length-1].t)){lw-=line.pop().w}lines.push({r:line,w:lw});line=[];lw=0}line.push({...w,w:ww});lw+=ww}
  while(line.length&&/^\s+$/.test(line[line.length-1].t)){lw-=line.pop().w}lines.push({r:line,w:lw})}return lines}
/* título rico: ajusta o tamanho para caber em maxH; devolve a altura usada */
function rich(ctx,text,x,y,{sz,maxW=UW,maxH=9999,col,hl,lh=1.02,hk=1.08,align='left',min=.55,dry=false}){
  let s=sz,L;for(;;){L=layout(ctx,text,s,maxW,hk);if(L.length*s*lh<=maxH&&L.every(l=>l.w<=maxW+1)||s<=sz*min)break;s=Math.round(s*.94)}
  const lhp=s*lh;if(!dry)L.forEach((l,i)=>{let cx=align==='center'?x-l.w/2:x;const by=y+lhp*i+s*.86;for(const r of l.r){ctx.font=fontOf(r,s,hk);ctx.fillStyle=r.h?hl:col;ctx.fillText(r.t,cx,by);if(r.s&&!/^\s+$/.test(r.t)){ctx.fillStyle=COR.ferr;ctx.fillRect(cx-4,by-s*.3,r.w+8,Math.max(5,s*.07))}cx+=r.w}});
  return L.length*lhp}
/* texto corrido em Archivo */
function body(ctx,t,x,y,{sz=42,w=UW,col,lh=1.32,wt=400,maxH=9999,align='left',dry=false}){
  let s=sz,lines;for(;;){ctx.font=`${wt} ${s}px ${A}`;lines=[];for(const p of String(t||'').split('\n')){let l='';for(const word of p.split(' ')){const tt=l?l+' '+word:word;if(ctx.measureText(tt).width>w&&l){lines.push(l);l=word}else l=tt}lines.push(l)}if(lines.length*s*lh<=maxH||s<=sz*.6)break;s=Math.round(s*.94)}
  if(!dry){ctx.fillStyle=col;lines.forEach((l,i)=>ctx.fillText(l,align==='center'?x-ctx.measureText(l).width/2:x,y+s*lh*i+s*.9))}return lines.length*s*lh}
function spaced(ctx,t,x,y,ls){let cx=x;for(const ch of t){ctx.fillText(ch,cx,y);cx+=ctx.measureText(ch).width+ls}return cx-x-ls}
function spW(ctx,t,ls){let w=0;for(const ch of t)w+=ctx.measureText(ch).width+ls;return w-ls}
function kicker(ctx,t,y,col){if(!t)return;ctx.fillStyle=col;ctx.fillRect(M,y-14,76,7);ctx.font=`700 31px ${A}`;spaced(ctx,String(t).toUpperCase(),M+98,y,5)}
function pill(ctx,t,x,y,{bg,fg,sz=30,h=66,ls=5,border,center=false,font}){ctx.font=font||`700 ${sz}px ${A}`;const txt=font?t:String(t).toUpperCase(),tw=font?ctx.measureText(txt).width:spW(ctx,txt,ls),w=tw+h*.9;const x0=center?x-w/2:x;
  rr(ctx,x0,y,w,h,h/2);if(bg){ctx.fillStyle=bg;ctx.fill()}if(border){ctx.lineWidth=3;ctx.strokeStyle=border;ctx.stroke()}ctx.fillStyle=fg;const by=y+h/2+sz*.36;if(font)ctx.fillText(txt,x0+h*.45,by);else spaced(ctx,txt,x0+h*.45,by,ls);return w}
function selo(ctx,t,cx,cy,{bg,fg,border,sz=30,rot=-4}){ctx.save();ctx.translate(cx,cy);ctx.rotate(rot*Math.PI/180);ctx.font=`700 ${sz}px ${A}`;const txt=String(t).toUpperCase(),w=spW(ctx,txt,4)+56,h=sz+34;rr(ctx,-w/2,-h/2,w,h,h/2);if(bg){ctx.fillStyle=bg;ctx.fill()}if(border){ctx.lineWidth=3;ctx.strokeStyle=border;ctx.stroke()}ctx.fillStyle=fg;spaced(ctx,txt,-w/2+28,sz*.36,4);ctx.restore()}
function rr(ctx,x,y,w,h,r){ctx.beginPath();const q=Math.min(r,w/2,h/2);ctx.moveTo(x+q,y);ctx.arcTo(x+w,y,x+w,y+h,q);ctx.arcTo(x+w,y+h,x,y+h,q);ctx.arcTo(x,y+h,x,y,q);ctx.arcTo(x,y,x+w,y,q);ctx.closePath()}
/* ---------- fotos ---------- */
function shape(ctx,k,x,y,w,h){ctx.beginPath();if(k==='capa'){const r=367;ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h);ctx.lineTo(x+r,y+h);ctx.arc(x+r,y+h-r,r,Math.PI/2,Math.PI);ctx.closePath()}else if(k==='arco'){const r=w/2;ctx.moveTo(x,y+h);ctx.lineTo(x,y+r);ctx.arc(x+r,y+r,r,Math.PI,0);ctx.lineTo(x+w,y+h);ctx.closePath()}else if(k==='full')ctx.rect(x,y,w,h);else rr(ctx,x,y,w,h,49)}
function foto(ctx,img,x,y,w,h,{k='rr',zoom=100,fy=35,bg}){ctx.save();shape(ctx,k,x,y,w,h);ctx.clip();
  if(img){const z=Math.max(w/img.width,h/img.height)*(zoom||100)/100,iw=img.width*z,ih=img.height*z;const oy=(h-ih)*Math.min(1,Math.max(0,(fy??35)/100));ctx.drawImage(img,x+(w-iw)/2,y+oy,iw,ih)}
  else{ctx.fillStyle=bg==='osso'?'rgba(58,31,45,.10)':'rgba(242,232,218,.14)';ctx.fillRect(x,y,w,h);ctx.font=`600 28px ${A}`;ctx.fillStyle=bg==='osso'?'rgba(58,31,45,.45)':'rgba(242,232,218,.55)';const t='sua foto';ctx.fillText(t,x+w/2-ctx.measureText(t).width/2,y+h/2+10)}
  ctx.restore()}
/* ---------- desenho ---------- */
export function base(s){return Object.assign({layout:'capa',bg:null,kicker:'',pre:'',titulo:'',texto:'',texto2:'',itens:[],extra:'',selo:'',cta:'',fotos:[],zoom:100,fy:35},s||{})}
export function draw(ctx,s0,{i=0,n=1,img=()=>null}={}){
  const s=base(s0),L=LAY[s.layout]?s.layout:'capa',bgK=s.bg||(LAY[L].bg==='foto'?'ameixa':LAY[L].bg),bg=COR[bgK]||COR.ameixa,dk=dark(bgK);
  const ink=dk?COR.osso:COR.ameixa,acc=dk?ACC:COR.ferr,kc=bgK==='osso'?(L==='faixa'?COR.oliva:COR.ferr):bgK==='cafe'?ACC:COR.osso;
  const fx=j=>img((s.fotos||[])[j]),fo={zoom:s.zoom,fy:s.fy,bg:bgK};let onPhoto=false;
  ctx.save();ctx.clearRect(0,0,W,H);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.textBaseline='alphabetic';
  const top=96,bot=1232;
  if(L==='capa'){
    foto(ctx,fx(0),389,0,691,810,{...fo,k:'capa'});
    if(s.kicker)pill(ctx,s.kicker,M,70,{bg:COR.ferr,fg:COR.osso});
    let y=bot;const th=s.texto?body(ctx,s.texto,M,0,{sz:42,col:ink,w:820,dry:true,maxH:150}):0;y-=th;if(s.texto)body(ctx,s.texto,M,y,{sz:42,col:ink,w:820,maxH:150});
    const tH=rich(ctx,s.titulo,M,0,{sz:158,col:ink,hl:acc,lh:.98,maxH:420,dry:true});y-=tH+18;rich(ctx,s.titulo,M,y,{sz:158,col:ink,hl:acc,lh:.98,maxH:420});
    if(s.pre){ctx.font=`italic 600 104px ${N}`;ctx.fillStyle=ACC;ctx.fillText(s.pre,M,y-14)}
    if(s.selo)selo(ctx,s.selo,890,Math.min(830,y-90),{bg:COR.osso,fg:COR.ameixa});
  }
  else if(L==='lista'){
    kicker(ctx,s.kicker,top+14,kc);let y=top+52;y+=rich(ctx,s.titulo,M,y,{sz:95,col:ink,hl:acc,hk:1.085,maxH:330})+22;
    const it=(s.itens||[]).filter(Boolean).slice(0,5);if(it.length){let x=M;it.forEach((c,j)=>{ctx.font=`600 36px ${A}`;const w=ctx.measureText(c).width+56;if(x+w>M+UW){x=M;y+=80}rr(ctx,x,y,w,64,32);if(j===1){ctx.fillStyle=COR.oliva;ctx.fill();ctx.fillStyle=COR.osso}else{ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.stroke();ctx.fillStyle=ink}ctx.fillText(c,x+28,y+44);x+=w+16});y+=64+34}
    if(s.extra||s.texto){rr(ctx,M,y,UW,148,30);ctx.fillStyle=COR.ameixa;ctx.fill();ctx.font=`800 63px ${T}`;ctx.fillStyle=COR.osso;const ew=Math.min(ctx.measureText(s.extra).width,470);ctx.fillText(s.extra,M+34,y+96,470);if(s.texto)body(ctx,s.texto,M+34+ew+40,y+30,{sz:30,col:COR.osso,w:UW-ew-110,maxH:96});y+=148+34}
    const h=Math.max(180,Math.min(454,bot-y));foto(ctx,fx(0),M,y,437,h,fo);foto(ctx,fx(1),M+471,y,437,h,fo);
  }
  else if(L==='cartao'){
    kicker(ctx,s.kicker,top+14,kc);let y=top+52;y+=rich(ctx,s.titulo,M,y,{sz:112,col:ink,hl:ink,maxH:360})+30;
    const t2=s.texto2?body(ctx,s.texto2,M,0,{sz:44,col:ink,dry:true,maxH:120}):0;const ch=Math.max(260,Math.min(540,bot-y-(t2?t2+24:0)));
    rr(ctx,M,y,438,ch,40);ctx.fillStyle=COR.osso;ctx.fill();
    const ps=String(s.texto||'').split(/\n\s*\n/);let cy=y+34;ps.forEach((p,j)=>{if(j){ctx.fillStyle='rgba(58,31,45,.25)';ctx.fillRect(M+34,cy+4,370,2);cy+=30}cy+=body(ctx,p,M+34,cy,{sz:34,col:COR.ameixa,w:370,maxH:(ch-68)/ps.length})});
    foto(ctx,fx(0),M+470,y,438,ch,fo);if(s.selo)selo(ctx,s.selo,M+470+150,y+ch-50,{bg:COR.ferr,fg:COR.osso,sz:34});
    if(s.texto2)body(ctx,s.texto2,M,y+ch+24,{sz:44,col:ink,maxH:120});
  }
  else if(L==='numerada'){
    kicker(ctx,s.kicker,top+14,kc);let y=top+52;y+=rich(ctx,s.titulo,M,y,{sz:112,col:ink,hl:ink,maxH:250})+30;
    const it=(s.itens||[]).filter(Boolean).slice(0,6),rows=Math.ceil(it.length/2)||0,rowH=110,gap=18,listH=rows*(rowH+gap);
    const ph=Math.max(200,Math.min(389,bot-y-listH-30));[0,1,2].forEach(j=>foto(ctx,fx(j),M+j*310,y,288,ph,{...fo}));y+=ph+30;
    it.forEach((t,j)=>{const full=j===it.length-1&&it.length%2===1,c=j%2,x=full||c===0?M:M+UW/2+9,w=full?UW:UW/2-9,yy=y+Math.floor(j/2)*(rowH+gap);rr(ctx,x,yy,w,rowH,26);ctx.fillStyle='rgba(242,232,218,.14)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='rgba(242,232,218,.45)';ctx.stroke();
      ctx.beginPath();ctx.arc(x+20+34,yy+rowH/2,34,0,7);ctx.fillStyle=COR.osso;ctx.fill();ctx.font=`700 32px ${A}`;ctx.fillStyle=bg;const nt=String(j+1);ctx.fillText(nt,x+54-ctx.measureText(nt).width/2,yy+rowH/2+11);
      {const o={sz:39,wt:600,col:COR.osso,w:w-124,maxH:rowH-24,lh:1.1};const th=body(ctx,t,0,0,{...o,dry:true});body(ctx,t,x+104,yy+(rowH-th)/2-4,o)}});
  }
  else if(L==='faixa'){
    kicker(ctx,s.kicker,top+14,kc);let y=top+52;y+=rich(ctx,s.titulo,M,y,{sz:110,col:ink,hl:acc,maxH:250})+26;
    if(s.extra){ctx.fillStyle=COR.ferr;ctx.fillRect(0,y,W,178);ctx.font=`italic 600 130px ${N}`;ctx.fillStyle=COR.osso;ctx.fillText(s.extra,M,y+128,UW);y+=178+46}
    const ph=Math.max(260,Math.min(497,bot-y));foto(ctx,fx(0),M,y,324,ph,fo);
    let cy=y+6;const cw=UW-324-40,cx=M+324+40;(s.itens||[]).filter(Boolean).slice(0,3).forEach((l,j)=>{const [lb,...rest]=String(l).split('|');const tx=rest.join('|').trim();ctx.font=`700 31px ${A}`;ctx.fillStyle=j%2?COR.ferr:COR.oliva;spaced(ctx,(tx?lb:'').trim().toUpperCase(),cx,cy+30,5);cy+=(tx?52:0);cy+=body(ctx,tx||lb,cx,cy,{sz:40,col:COR.ameixa,w:cw,maxH:(ph-60)/2})+30});
  }
  else if(L==='frase'){
    ctx.beginPath();ctx.arc(70,-30,313,0,7);ctx.lineWidth=4;ctx.strokeStyle=COR.ferr;ctx.stroke();
    kicker(ctx,s.kicker,top+14,kc);let y=top+56;y+=rich(ctx,s.titulo,M,y,{sz:127,col:ink,hl:acc,hk:1.087,maxH:560})+34;
    const has=fx(0)||(s.fotos||[]).length,tw=has?520:UW;const bh=s.texto?body(ctx,s.texto,M,y,{sz:42,col:ink,w:tw,maxH:bot-y-(s.selo?110:0)}):0;
    if(has){const ph=Math.max(300,Math.min(475,bot-y));foto(ctx,fx(0),W-M-335,y,335,ph,{...fo,k:'arco'})}
    if(s.selo){ctx.save();ctx.font=`700 33px ${A}`;const w=spW(ctx,s.selo.toUpperCase(),4)+56;ctx.restore();selo(ctx,s.selo,M+w/2+6,Math.min(bot-40,y+bh+60),{border:COR.oliva,fg:SALVIA,sz:33})}
  }
  else if(L==='cta'){
    const im=fx(0);if(im||(s.fotos||[]).length){foto(ctx,im,0,0,W,H,{...fo,k:'full'});const g=ctx.createLinearGradient(0,H*.3,0,H);g.addColorStop(0,'rgba(33,23,19,0)');g.addColorStop(1,'rgba(33,23,19,.92)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);onPhoto=true}
    if(s.kicker)pill(ctx,s.kicker,W/2,64,{bg:COR.ameixa,fg:COR.osso,center:true,h:70});
    const pillH=s.cta||s.extra?0:0;let y=bot-96-30;
    ctx.font=`700 52px ${A}`;const aw=ctx.measureText(ARROBA).width+80;rr(ctx,W/2-aw/2,y,aw,96,48);ctx.fillStyle=COR.osso;ctx.fill();ctx.fillStyle=COR.ameixa;ctx.fillText(ARROBA,W/2-aw/2+40,y+66);
    if(s.cta||s.extra){y-=158+24;rr(ctx,W/2-390,y,780,158,40);ctx.fillStyle=COR.ferr;ctx.fill();ctx.fillStyle=COR.osso;ctx.font=`700 28px ${A}`;const ex=String(s.extra||'').toUpperCase();if(ex)spaced(ctx,ex,W/2-spW(ctx,ex,5)/2,y+58,5);ctx.font=`700 42px ${A}`;const c=String(s.cta||'');ctx.fillText(c,W/2-Math.min(700,ctx.measureText(c).width)/2,y+(ex?116:92),700)}
    const tH=rich(ctx,s.titulo,W/2,0,{sz:114,col:COR.osso,hl:ACC,hk:1.088,maxH:420,align:'center',dry:true});rich(ctx,s.titulo,W/2,y-24-tH,{sz:114,col:COR.osso,hl:ACC,hk:1.088,maxH:420,align:'center'});
  }
  /* rodapé */
  ctx.globalAlpha=.78;ctx.font=`600 31px ${A}`;ctx.fillStyle=onPhoto||dk?COR.osso:COR.ameixa;ctx.fillText(ARROBA,M,1296);const pg=`${String(i+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}`;ctx.fillText(pg,W-M-ctx.measureText(pg).width,1296);ctx.globalAlpha=1;
  ctx.restore()}
export const FONTS=['800 40px "Bricolage Grotesque"','700 40px "Bricolage Grotesque"','italic 600 40px Newsreader','400 40px Archivo','600 40px Archivo','700 40px Archivo'];
