/* nav.js — registro de ações e rotas (evita dependências circulares) */
export const A={};
export const R={route:'visao',arg:'',sub:{}};
let renderFn=()=>{};
export const setRender=f=>renderFn=f;
export const rerender=()=>renderFn();
export function go(route,arg=''){const h='#'+route+(arg?'/'+arg:'');if(location.hash!==h)location.hash=h;else rerender()}
/* estado de UI por tela (filtros, abas) persistido */
const UK='ugcm-ui';
let ui={};try{ui=JSON.parse(localStorage.getItem(UK)||'{}')}catch(e){}
export const U=(k,def)=>ui[k]??def;
export function setU(k,v,re=true){ui[k]=v;try{localStorage.setItem(UK,JSON.stringify(ui))}catch(e){}if(re)rerender()}
