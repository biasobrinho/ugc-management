/* ai.js — integração opcional com a API da Anthropic (chave da própria usuária, guardada só neste aparelho) */
import {D} from './core.js';
import {toast,openModal,closeModal} from './ui.js';
export const aiOn=()=>!!(D.cfg.aiKey&&D.cfg.aiKey.startsWith('sk-'));
export const aiNote=()=>'Gerado por IA a partir dos dados cadastrados. Não é pesquisa em tempo real, a menos que as fontes estejam listadas com link.';
const SYS='Você é assistente de estratégia da Bia Sobrinho, criadora de conteúdo UGC em Brasília. Posicionamento: "Transformo briefing em conversa, não em publi." Assinatura: visão estratégica da Administração, papo de amiga. Fale em português do Brasil, tom adulto, próximo, espontâneo e com autoridade. Nunca invente dados, resultados, referências ou características de produtos. Separe correlação, hipótese e causalidade.';
function busy(label){openModal(`<h2 id="mTitle">${label}…</h2><p class="small muted">Isso pode levar até um minuto.</p><div class="spinner" aria-hidden="true"></div>`)}
export async function ai(prompt,{json=false,label='Consultando a IA',search=false}={}){
  if(!aiOn()){toast('Configure a chave da API em Configurações para usar a IA.');return null}
  busy(label);
  const body={model:D.cfg.aiModel||'claude-opus-5-5',max_tokens:16000,system:SYS,thinking:{type:'adaptive'},output_config:{effort:'medium'},fallbacks:'default',messages:[{role:'user',content:prompt}]};
  if(search)body.tools=[{type:'web_search_20260318',name:'web_search',max_uses:6}];
  const urls=new Set();let text='';
  try{
    for(let turn=0;turn<4;turn++){
      const res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':D.cfg.aiKey,'anthropic-version':'2026-10-21','anthropic-beta':'server-side-fallback-2026-07-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(body)});
      if(!res.ok){let m='';try{m=(await res.json()).error?.message||''}catch(e){}throw new Error(res.status===401?'Chave da API inválida.':res.status===429?'Limite de uso da API atingido. Tente de novo em instantes.':res.status===529||res.status>=500?'A API está instável agora. Tente de novo em instantes.':`Erro ${res.status}${m?': '+m:''}`)}
      const r=await res.json();
      for(const b of r.content||[]){if(b.type==='text')text+=b.text;if(b.type==='web_search_tool_result'&&Array.isArray(b.content))for(const x of b.content)if(x.url)urls.add(x.url)}
      if(r.stop_reason==='refusal')throw new Error('A IA recusou este pedido.');
      if(r.stop_reason==='pause_turn'){body.messages=[...body.messages,{role:'assistant',content:r.content}];continue}
      break;
    }
  }catch(e){closeModal();toast(e.message&&!/Failed to fetch/.test(e.message)?e.message:'Sem conexão com a API. Verifique a internet.');return null}
  closeModal();
  if(!json)return text.trim();
  try{const s=text.slice(Math.min(...['{','['].map(c=>{const i=text.indexOf(c);return i<0?1e9:i})));const end=Math.max(s.lastIndexOf('}'),s.lastIndexOf(']'));const v=JSON.parse(s.slice(0,end+1));if(search&&v&&typeof v==='object')v.__urls=[...urls];return v}
  catch(e){toast('A IA respondeu num formato inesperado. Tente de novo.');return null}
}
