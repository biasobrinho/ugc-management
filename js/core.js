/* core.js — datas, utilidades, armazenamento, regras de negócio compartilhadas */
export const TZ='America/Sao_Paulo';
export const pad=n=>String(n).padStart(2,'0');
const fmtParts=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function nowBR(){const p={};for(const x of fmtParts.formatToParts(new Date()))p[x.type]=x.value;return{date:`${p.year}-${p.month}-${p.day}`,min:(+p.hour%24)*60+ +p.minute}}
export const today=()=>nowBR().date;
export const kParse=k=>{const[y,m,d]=k.split('-').map(Number);return Date.UTC(y,m-1,d)};
export const kFrom=ms=>{const d=new Date(ms);return`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`};
export const addDays=(k,n)=>kFrom(kParse(k)+n*864e5);
export const dow=k=>(new Date(kParse(k)).getUTCDay()+6)%7;
export const isKey=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k);
export const br=k=>{if(!isKey(k))return'—';const[y,m,d]=k.split('-');return`${d}/${m}/${y}`};
export const brShort=k=>{if(!isKey(k))return'—';const[,m,d]=k.split('-');return`${d}/${m}`};
export const tmin=t=>{if(!t||!/^\d{1,2}:\d{2}$/.test(t))return null;const[h,m]=t.split(':').map(Number);return h*60+m};
export const hhmm=m=>`${pad(Math.floor(m/60))}:${pad(m%60)}`;
export const dur=m=>{const h=Math.floor(m/60),r=m%60;return h?(r?`${h}h${pad(r)}`:`${h}h`):`${r}min`};
export const daysBetween=(a,b)=>Math.round((kParse(b)-kParse(a))/864e5);
export const DW=['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
export const DWS=['seg','ter','qua','qui','sex','sáb','dom'];
export const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const money=v=>v==null||v===''||isNaN(v)?'—':Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const num=v=>v==null||v===''||isNaN(v)?'—':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:1});
export const pct=v=>v==null||!isFinite(v)?'—':`${Number(v).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`;
export const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';
export const monthKey=k=>isKey(k)?k.slice(0,7):'';
export const monthLabel=mk=>{if(!mk)return'—';const[y,m]=mk.split('-');return`${MES[+m-1]} ${y}`};
export const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

/* ---------- listas de domínio ---------- */
export const FLUXO_JOB=['Aguardando briefing','Briefing recebido','Análise do briefing','Criação do roteiro','Roteiro em validação interna','Roteiro enviado para aprovação','Aguardando aprovação do roteiro','Ajustes no roteiro','Roteiro aprovado','Produção do conteúdo','Edição do conteúdo','Conteúdo enviado para aprovação','Aguardando aprovação do conteúdo','Ajustes solicitados','Conteúdo aprovado','Entregue','NF pendente','NF emitida','Pagamento previsto','Pagamento pendente','Pago','Concluído'];
export const ENT_ST=['Aguardando briefing','Roteiro em criação','Roteiro em aprovação','Roteiro aprovado','Em produção','Em edição','Enviado para aprovação','Ajustes solicitados','Aprovado','Entregue','Cancelado'];
export const ENT_FMT=['Reels','TikTok','Stories (sequência)','Vídeo','Fotos','Carrossel','Outro'];
export const PLATS=['Instagram','TikTok','YouTube','Site da marca','Anúncios','Outro'];
export const FIN_ST=['A faturar','NF pendente','NF emitida','Aguardando pagamento','Pagamento previsto','Pagamento atrasado','Pago','Cancelado'];
export const PROSP_ST=['Empresa identificada','Pesquisa realizada','Abordagem planejada','Primeiro contato realizado','Aguardando resposta','Follow-up necessário','Em negociação','Proposta enviada','Proposta aprovada','Job fechado','Sem interesse','Contato futuro'];
export const CANAIS=['Instagram (DM)','E-mail','WhatsApp','LinkedIn','Plataforma de UGC','Indicação','Evento','Outro'];
export const ATV_T=['Reunião','Mentoria','Gravação','Edição','Evento','Compromisso pessoal','Outro'];
export const POST_ST=['Ideia','Planejado','Roteirizado','Gravado','Editado','Agendado','Publicado','Cancelado'];
export const POST_F=['Reels','Carrossel','Stories','Vídeo','Foto','Live'];
export const POST_P=['Instagram','TikTok','Instagram e TikTok','YouTube'];
export const pl=(n,um,varios)=>`${n} ${n===1?um:varios}`;
export const OBJETIVOS=['Atrair empresas (clientes)','Atrair UGCs (consultoria)','Posicionamento'];
/* objetivos antigos → os três atuais (decisão do usuário em 16/12/2026) */
const OBJ_OLD={'Portfólio':'Atrair empresas (clientes)','Relacionamento com marcas':'Atrair empresas (clientes)','Conversão':'Atrair empresas (clientes)','Educação':'Atrair UGCs (consultoria)','Autoridade':'Posicionamento','Conexão':'Posicionamento','Alcance':'Posicionamento'};
function migObj(){for(const c of ['posts','ideias','publicacoes'])for(const r of Object.values(D[c]))if(r.objetivo&&OBJ_OLD[r.objetivo])r.objetivo=OBJ_OLD[r.objetivo]}
export const IDEA_ST=['Nova','Selecionada','Em desenvolvimento','Virou postagem','Descartada'];
export const ABORD=['Storytelling','Demonstração do produto','Problema e solução','Experiência pessoal','Rotina e cotidiano','Comparação','Antes e depois','Unboxing','Review','Tutorial','Benefícios','Quebra de objeções','Humor e identificação','Recomendação natural'];
export const GANCHO_CAT=['Curiosidade','Identificação','Quebra de expectativa','Problema','Desejo','Experiência','Demonstração','Opinião','Humor'];
export const CTA_OBJ=['Conversão','Visita ao perfil','Comentários','Salvamentos','Compartilhamentos','Conhecimento de marca','Clique no link'];
export const ROT_ST=['Rascunho','Em validação interna','Enviado para aprovação','Ajustes solicitados','Aprovado','Arquivado'];
export const ETAPAS_ROT=[['gancho','Gancho'],['contexto','Contextualização'],['desenvolvimento','Desenvolvimento'],['demonstracao','Demonstração'],['virada','Virada ou argumento principal'],['beneficio','Benefício ou conclusão'],['cta','CTA']];
export const MOMENTOS=['24 horas','48 horas','7 dias','30 dias','Personalizado'];
export const PORT_CAT=['Portfólio UGC','Media kit','Instagram','TikTok','Site','Cases','Vídeos publicados','Depoimentos','Apresentações comerciais','Contratos e documentos','Outros materiais'];
export const MODELO_T=['Primeiro contato','Apresentação de portfólio','Proposta comercial','Follow-up','Retomada de contato','Negociação','Agradecimento'];
export const UNIV=['Mercado UGC e oportunidades para criadores','Criação de vídeos, storytelling e retenção','Neuromarketing e comportamento do consumidor','Marketing digital e branding','Mercado financeiro, dinheiro e carreira','Marca pessoal e posicionamento','Beleza e autocuidado','Casa, lifestyle e consumo'];
export const PILARES_DEF=['Beleza e autocuidado','Casa e lifestyle','Alimentação e consumo','Bastidores de UGC','Posicionamento, marketing e Creator Economy'];
const PILAR_OLD={'Beleza e cuidados':'Beleza e autocuidado'};

/* ---------- banco interno de ideias ---------- */
export const BANK=[
{u:1,titulo:'Por que as pessoas pulam seu vídeo nos primeiros segundos',gancho:'Você não precisa começar seu vídeo mostrando o produto. Aliás, talvez esse seja o motivo de as pessoas pularem seu conteúdo.',formato:'Reels',pilar:3,angulo:'Gravar a mesma publi de dois jeitos: começando pelo produto e começando por uma situação que todo mundo reconhece. Comentar a diferença como quem conta pra amiga, sem cara de aula.',cenas:['Olhando pra câmera, produto escondido atrás das costas, falando o gancho.','Versão A: produto na cara logo no primeiro segundo. Corte seco: “e aí, ficou?”','Versão B: começa com “sabe quando você acorda e o cabelo decidiu sozinho?” e o produto só entra como solução.','Mostrar lado a lado onde o produto aparece em cada versão e por que a B segura mais.','“Comenta A ou B: qual você assistiria até o fim?”'],cta:'Comenta A ou B.',objetivo:'Autoridade em UGC para marcas e outros creators.',meta:'Conteúdo comparativo gera comentário e salvamento, os sinais que levam o vídeo pra fora da sua bolha e trazem quem quer aprender a gravar melhor.'},
{u:2,titulo:'Ninguém compra um sérum',gancho:'Ninguém compra um sérum. A pessoa compra a paz de não ver aquela espinha no dia do casamento da prima.',formato:'Carrossel',pilar:4,angulo:'Traduzir o conceito de dor e ganho do comportamento do consumidor em exemplos de beleza, casa e mercado. Fechar mostrando como isso muda um roteiro de publi.',cenas:['Capa: o gancho em letra grande.','Exemplo do sérum: o produto versus a situação que ele resolve.','Mesmo raciocínio com um organizador de geladeira: ninguém quer pote, quer abrir a geladeira sem passar raiva.','Virada: é por isso que briefing bom fala de situação, não só de ativo.','Prova: uma frase de briefing reescrita antes e depois.','“Salva pra usar no seu próximo roteiro.”'],cta:'Salva pra usar no próximo roteiro.',objetivo:'Mostrar a visão de Administração aplicada a conteúdo.',meta:'Carrossel educativo é salvo e compartilhado em DM, o que atrai seguidores que voltam pelo raciocínio, não só pelo produto.'},
{u:0,titulo:'O que entra no preço de um UGC',gancho:'Se você cobra só pelo vídeo, você está esquecendo de cobrar pelo resto.',formato:'Reels',pilar:3,angulo:'Sem citar valores de mercado: listar o que compõe o preço (roteiro, gravação, edição, revisões, prazo, direito de uso de imagem) como quem abre a planilha pra amiga.',cenas:['Gancho com uma notinha fiscal imaginária na mão.','Ir “itemizando” na tela: roteiro, gravação, edição.','Virada: “e o direito de uso? e a terceira rodada de ajustes?”','Mostrar como isso aparece numa proposta organizada.','“Quer o modelo de checklist? Comenta CHECKLIST.”'],cta:'Comenta CHECKLIST.',objetivo:'Posicionar a Bia como creator que entende negócio.',meta:'Tema de dinheiro e carreira tem alto compartilhamento entre creators iniciantes, um público grande e fiel para chegar aos 30 mil.'},
{u:5,titulo:'Seu feed é um currículo que ninguém pediu pra ler',gancho:'Seu feed é um currículo. O problema é que ninguém pediu pra ler, então ele precisa convencer em três segundos.',formato:'Carrossel',pilar:4,angulo:'Levar um aprendizado do TCC sobre marca pessoal para uma linguagem de conversa: o que uma marca enxerga quando abre o perfil de um creator.',cenas:['Capa: a frase do gancho.','O que a marca olha primeiro: bio, destaques, três últimos vídeos.','Erro comum: feed bonito que não diz o que você resolve.','Virada: posicionamento é escolher o que você não vai ser.','Prova: “o que mudei no meu perfil quando entendi isso”.','“Me conta na legenda: o que seu perfil promete?”'],cta:'Conta o que seu perfil promete.',objetivo:'Conectar o TCC à autoridade em marca pessoal.',meta:'Conteúdo de posicionamento atrai creators e profissionais de marketing, público com interesse em seguir pra acompanhar a série.'},
{u:6,titulo:'Skincare de quem acorda atrasada',gancho:'Se a sua rotina de skincare tem nove passos, ela não é rotina. É projeto.',formato:'Reels',pilar:0,angulo:'Rotina real e enxuta, gravada no tempo de verdade, com humor sobre a pressa. Produtos aparecem como parte da manhã, não como vitrine.',cenas:['Despertador tocando, cara de “de novo não”.','Três passos com cronômetro na tela.','Virada: “o passo mais importante é o que você consegue repetir amanhã”.','Pele pronta + café na mão, saindo de casa.','“Qual passo você nunca pula?”'],cta:'Qual passo você nunca pula?',objetivo:'Fortalecer o território principal: beleza e cuidados.',meta:'Beleza é o pilar com maior potencial de descoberta; formato rotina rende replays e seguidores do nicho que as marcas procuram.'},
{u:7,titulo:'A gaveta que entrega quem você é',gancho:'Me mostra sua gaveta da cozinha que eu te digo como está sua vida.',formato:'Reels',pilar:1,angulo:'Humor de observação sobre a famosa gaveta da bagunça, virando organização possível sem cara de casa de revista.',cenas:['Abrindo a gaveta devagar, suspense.','Inventário: elástico, pilha que não funciona, chave de quê?','Virada: organizar por “o que eu uso toda semana”.','Antes e depois realista, nada de revista.','“Marca aquela amiga que tem essa gaveta.”'],cta:'Marca a amiga da gaveta.',objetivo:'Identificação no pilar casa e lifestyle.',meta:'Marcações trazem perfis novos de forma orgânica; humor do cotidiano é o tipo de conteúdo que vira seguidor.'},
{u:2,titulo:'Mercado com fome é sabotagem',gancho:'Ir ao mercado com fome não é falta de planejamento. É o mercado jogando contra você.',formato:'Reels',pilar:2,angulo:'Passear pelos corredores apontando decisões de layout que influenciam a compra (altura das prateleiras, itens no caixa), explicando com leveza.',cenas:['Entrando no mercado, olhar desconfiado.','Prateleira na altura dos olhos: “aqui mora o que eles querem que você leve”.','Caixa: o chocolate que você não planejou.','Virada: “sabendo disso, o carrinho é seu”.','“Salva pra lembrar na próxima compra.”'],cta:'Salva pra próxima compra.',objetivo:'Autoridade em comportamento do consumidor.',meta:'Tema de curiosidade com aplicação prática gera compartilhamento fora do nicho, ampliando alcance para novos seguidores.'},
{u:4,titulo:'Creator também precisa de fluxo de caixa',gancho:'Recebi de três marcas no mesmo mês e, dois meses depois, cadê? Administração explica.',formato:'Carrossel',pilar:4,angulo:'Explicar fluxo de caixa com a realidade irregular de quem vive de publi, sem números inventados: separar recebido, a receber e comprometido.',cenas:['Capa: o gancho.','O problema: receita que vem em ondas.','Três colunas simples: recebido, a receber, comprometido.','Virada: o mês bom paga o mês fraco, se você deixar.','Prova: como eu organizo isso no meu calendário de entregas.','“Quer o modelo? Comenta CAIXA.”'],cta:'Comenta CAIXA.',objetivo:'Unir Administração e carreira de creator.',meta:'Conteúdo de dinheiro tem alto salvamento e traz um público que segue por utilidade contínua.'},
{u:3,titulo:'Publi que parece conversa x publi que parece comercial',gancho:'Tem publi que você assiste até o fim e nem percebe. E tem publi que você já sabe que é publi no primeiro “oi, gente”.',formato:'Reels',pilar:3,angulo:'Mostrar os sinais que fazem uma publi parecer comercial (tom, enquadramento, roteiro decorado) e como transformar briefing em conversa.',cenas:['“Oi, geeente” exagerado, corte.','Lista rápida dos sinais de comercial.','Virada: “o produto entra na conversa, não a conversa no produto”.','Trecho curto de uma entrega real em que isso acontece.','“Me segue pra ver mais bastidor de briefing.”'],cta:'Segue pra mais bastidores.',objetivo:'Reforçar a promessa: briefing em conversa, não em publi.',meta:'Conteúdo que explica o próprio diferencial converte visita em seguidor e em contato de marca.'},
{u:0,titulo:'Um dia de entrega UGC sem filtro',gancho:'Spoiler: a maior parte do trabalho não aparece no vídeo.',formato:'Stories',pilar:3,angulo:'Sequência de stories do dia real: leitura do briefing, roteiro, gravação, refação, envio. Enquete no meio pra puxar interação.',cenas:['Briefing aberto no notebook: “bora ler junto”.','Roteiro rabiscado, mostrando a situação escolhida.','Gravação com o erro que virou take bom.','Enquete: “você acha que gravei quantas vezes?”','Envio e alívio: “agora é aguardar aprovação”.'],cta:'Responde a enquete.',objetivo:'Proximidade e bastidor profissional.',meta:'Stories mantém quem já segue engajado; engajamento alto ajuda Reels a serem entregues a mais gente.'},
{u:6,titulo:'O que eu falaria pra amiga, não pra marca',gancho:'Se minha amiga me perguntasse desse produto, eu não ia falar “textura sensorial”.',formato:'Reels',pilar:0,angulo:'Resenha em linguagem de amiga: o que funcionou, pra quem serve e pra quem não serve. Honestidade como diferencial.',cenas:['Gancho segurando o produto, cara de “sério?”.','Uso real no rosto ou cabelo, sem filtro.','O que eu gostei, em uma frase.','Pra quem não serve, sem medo.','“Quer que eu teste qual próximo?”'],cta:'Sugere o próximo teste.',objetivo:'Credibilidade no pilar beleza.',meta:'Resenha honesta cria confiança, e confiança é o que faz alguém seguir esperando a próxima opinião.'},
{u:7,titulo:'Comprinhas que pareciam ótima ideia',gancho:'Toda casa tem um objeto que foi comprado num momento de otimismo.',formato:'Stories',pilar:1,angulo:'Tour bem-humorado por compras de casa que não deram certo e o que aprendi sobre consumo consciente.',cenas:['Close no objeto encostado.','“Quando comprei, eu ia mudar de vida.”','Mais dois objetos, cada um com uma legenda curta.','Virada: a pergunta que faço antes de comprar hoje.','Caixa de perguntas: “qual o seu?”'],cta:'Manda o seu na caixinha.',objetivo:'Identificação e conversa com a audiência.',meta:'Respostas na caixinha viram pauta de próximos conteúdos e fortalecem a relação com quem já segue.'},
{u:0,titulo:'Como eu leio um briefing antes de gravar',gancho:'Briefing não é lista de tarefas. É um pedido de ajuda escrito em linguagem de marca.',formato:'Reels',pilar:3,angulo:'Mostrar o briefing (sem dados da marca) e as três perguntas que a Bia faz antes de gravar: pra quem é, qual situação dói e o que a pessoa precisa sentir no final.',cenas:['Briefing impresso na mesa, caneta na boca, cara de detetive.','Primeira pergunta: pra quem é isso de verdade?','Segunda: em que momento do dia essa pessoa lembra do problema?','Virada: “quando acho a situação, o roteiro se escreve sozinho”.','“Salva e usa no seu próximo briefing.”'],cta:'Salva pro próximo briefing.',objetivo:'Mostrar método e visão estratégica.',meta:'Conteúdo de processo é salvo por creators e visto por marcas: os dois públicos que fazem o perfil crescer com qualidade.'},
{u:0,titulo:'Se eu fosse a marca, olharia isso no seu perfil',gancho:'Fiz o exercício de abrir meu próprio perfil como se eu fosse uma marca. Doeu um pouquinho.',formato:'Carrossel',pilar:3,angulo:'Autoanálise honesta do próprio perfil com olhar de contratante: o que convence, o que confunde e o que mudou depois.',cenas:['Capa: o gancho com print borrado do perfil.','O que ficou claro em três segundos.','O que confundiu: destaques demais, bio genérica.','Virada: perfil de creator é vitrine de solução, não de estética.','Prova: antes e depois da bio.','“Quer que eu analise o seu? Comenta PERFIL.”'],cta:'Comenta PERFIL.',objetivo:'Autoridade em posicionamento para creators.',meta:'Pedidos de análise nos comentários aumentam o alcance e trazem seguidores que querem ver a próxima análise.'},
{u:1,titulo:'Três ganchos para o mesmo produto',gancho:'Mesmo produto, mesma luz, mesma roupa. Só muda a primeira frase. Qual te segura?',formato:'Reels',pilar:3,angulo:'Gravar três aberturas diferentes para um mesmo item da rotina (pergunta, confissão, situação) e pedir para o público votar.',cenas:['Gancho com o produto parado na bancada.','Abertura 1: pergunta direta.','Abertura 2: confissão engraçada.','Abertura 3: situação que todo mundo já viveu.','“Vota nos comentários: 1, 2 ou 3?”'],cta:'Vota 1, 2 ou 3.',objetivo:'Ensinar retenção com prática.',meta:'Votação nos comentários é sinal forte de engajamento e leva o vídeo para quem ainda não segue.'},
{u:1,titulo:'Storytelling em 30 segundos com um batom',gancho:'Esse batom já foi a uma entrevista de emprego, a um término e a um casamento. Deixa eu contar.',formato:'Reels',pilar:0,angulo:'Usar um objeto de beleza como fio da história, mostrando como narrativa prende mais que lista de benefícios.',cenas:['Close no batom, voz em off com o gancho.','Cena 1: entrevista, nervosismo.','Cena 2: término, batom no retrovisor.','Virada: “o produto nunca foi o protagonista, eu fui”.','“Qual objeto contaria sua história?”'],cta:'Conta qual objeto seria o seu.',objetivo:'Mostrar domínio de storytelling aplicado a beleza.',meta:'História pessoal gera conexão e compartilhamento, o caminho mais natural pra virar seguidor.'},
{u:2,titulo:'Por que o pacote grande parece sempre vantagem',gancho:'Você não comprou o pacote família porque precisava. Comprou porque o pequeno pareceu caro do lado dele.',formato:'Reels',pilar:2,angulo:'Explicar o efeito de comparação de preço na gôndola com exemplos de mercado, em tom de amiga que entrega o truque.',cenas:['Segurando dois tamanhos do mesmo produto.','“Repara que o do meio existe pra você escolher o grande.”','Exemplo com café ou biscoito.','Virada: conta simples do preço por grama na calculadora do celular.','“Marca quem sempre leva o maior.”'],cta:'Marca quem sempre leva o maior.',objetivo:'Autoridade em comportamento do consumidor.',meta:'Curiosidade prática com marcação de amigos amplia alcance fora do nicho de creators.'},
{u:2,titulo:'O cheiro de casa limpa vende mais que a limpeza',gancho:'Ninguém sabe se a casa está limpa. Todo mundo sabe se está cheirosa.',formato:'Reels',pilar:1,angulo:'Falar de memória sensorial e por que produtos de limpeza investem em fragrância, com humor doméstico.',cenas:['Abrindo a porta e respirando fundo.','Casa arrumada mas sem cheiro: “não convenceu”.','Casa meio bagunçada e cheirosa: “visita elogia”.','Virada: o cérebro liga cheiro a cuidado.','“Qual cheiro é casa pra você?”'],cta:'Conta qual cheiro é casa.',objetivo:'Neuromarketing traduzido para o pilar casa.',meta:'Pergunta afetiva gera muitos comentários e atrai o público de casa e lifestyle que as marcas desse segmento procuram.'},
{u:3,titulo:'Branding não é logo',gancho:'Se trocassem o logo da sua marca favorita amanhã, você continuaria comprando. Isso é branding.',formato:'Carrossel',pilar:4,angulo:'Desmontar a confusão entre identidade visual e marca usando exemplos do dia a dia, sem citar empresas reais.',cenas:['Capa: o gancho.','Logo é assinatura. Marca é a sensação.','Exemplo: a padaria do bairro que você defende.','Virada: creator também é marca, com ou sem logo.','Prova: o que mantenho igual em todo conteúdo meu.','“Manda pra quem acha que precisa de logo pra começar.”'],cta:'Manda pra quem precisa ouvir.',objetivo:'Unir formação em Administração e marketing.',meta:'Carrossel conceitual é compartilhado em DM e atrai público de marketing, ampliando o perfil além de beleza.'},
{u:3,titulo:'UGC ou influenciador: qual a diferença',gancho:'Eu não preciso de seguidores pra marca me contratar. Calma que eu explico.',formato:'Reels',pilar:3,angulo:'Explicar de forma simples a diferença entre vender alcance e vender conteúdo, e por que as duas coisas podem andar juntas.',cenas:['Gancho com cara de quem vai causar.','Influenciador: a marca paga pelo público.','UGC: a marca paga pelo conteúdo que vai usar.','Virada: “e por que então eu quero crescer? Porque somar os dois é poder”.','“Segue pra acompanhar esse caminho.”'],cta:'Segue pra acompanhar.',objetivo:'Educar o mercado e posicionar a Bia.',meta:'Explica a própria jornada até os 30 mil e convida o público a acompanhar o processo.'},
{u:4,titulo:'O mínimo que uma creator precisa controlar',gancho:'Você não precisa de uma planilha linda. Precisa de uma planilha que você abra.',formato:'Carrossel',pilar:4,angulo:'Mostrar as colunas essenciais de controle de jobs: marca, entrega, prazo, valor, status de pagamento. Linguagem prática.',cenas:['Capa: o gancho.','Coluna 1 e 2: marca e entrega.','Prazo e status: o que mais salva.','Virada: o dinheiro só é real quando cai na conta.','Prova: como acompanho isso no meu calendário.','“Comenta PLANILHA que eu te mando o modelo.”'],cta:'Comenta PLANILHA.',objetivo:'Mostrar organização profissional.',meta:'Material útil com palavra-chave nos comentários gera interação e seguidores que voltam por mais ferramentas.'},
{u:4,titulo:'Renda que oscila pede outro jeito de pensar dinheiro',gancho:'CLT recebe todo dia cinco. Creator recebe quando o universo quer.',formato:'Reels',pilar:4,angulo:'Conversa leve sobre separar reserva para meses fracos, sem dar recomendação de investimento nem citar números.',cenas:['Calendário com o dia cinco riscado.','Mês bom: “vou pedir delivery todo dia”.','Mês fraco: silêncio.','Virada: tratar o mês bom como salário de dois meses.','“Salva pra lembrar no próximo mês bom.”'],cta:'Salva pro próximo mês bom.',objetivo:'Mostrar maturidade de gestão.',meta:'Humor com dor real de quem é autônomo gera identificação e compartilhamento entre creators.'},
{u:5,titulo:'O que meu TCC me ensinou sobre marca pessoal',gancho:'Passei meses estudando marca pessoal e a conclusão mais útil cabe num post-it.',formato:'Carrossel',pilar:4,angulo:'Transformar um aprendizado do TCC em conteúdo prático, citando o tema da pesquisa sem prometer dados que não existem.',cenas:['Capa: post-it na tela do notebook.','O tema do TCC em uma frase.','O que eu achava antes.','Virada: o aprendizado do post-it.','Prova: como aplico isso nos meus conteúdos.','“Quer a série completa? Segue.”'],cta:'Segue pra série.',objetivo:'Usar a formação como autoridade.',meta:'Série de conteúdos cria motivo para seguir e acompanhar os próximos capítulos.'},
{u:5,titulo:'Nicho não é prisão',gancho:'Escolher um nicho não é escolher uma cela. É escolher a porta por onde as pessoas entram.',formato:'Reels',pilar:4,angulo:'Explicar como a Bia tem beleza como território principal e ainda fala de casa, alimentação e carreira sem perder clareza.',cenas:['Gancho andando pela casa.','“Meu território principal é beleza.”','“Mas eu também falo de casa, comida e dinheiro.”','Virada: o fio que conecta tudo é o jeito de contar.','“E o seu fio, qual é?”'],cta:'Conta qual é seu fio.',objetivo:'Clareza de posicionamento.',meta:'Deixa claro por que seguir: quem chega por um pilar entende que vai encontrar os outros.'},
{u:6,titulo:'Make de cinco minutos para reunião online',gancho:'A câmera só pega do pescoço pra cima. Então vamos focar no que aparece.',formato:'Reels',pilar:0,angulo:'Make rápida pensada para câmera de notebook, com dicas de luz natural, em tempo real.',cenas:['Notebook aberto, reunião em cinco minutos.','Pele e corretivo só onde a câmera pega.','Luz da janela de frente.','Virada: blusa de pijama embaixo, ninguém sabe.','“Salva pra próxima call.”'],cta:'Salva pra próxima call.',objetivo:'Beleza prática para a rotina real.',meta:'Tutorial rápido e útil tem replay e salvamento, sinais que ampliam a entrega do Reels.'},
{u:6,titulo:'Cabelo no tempo seco de Brasília',gancho:'Em agosto, em Brasília, o cabelo não seca. Ele evapora.',formato:'Reels',pilar:0,angulo:'Humor regional sobre a seca, com cuidados possíveis e reconhecíveis para quem vive em clima seco.',cenas:['Previsão do tempo na tela: umidade lá embaixo.','Cabelo arrepiado, cara de resignação.','Cuidados que funcionam pra mim.','Virada: “brasiliense não tem rotina capilar, tem plano de sobrevivência”.','“Marca uma amiga de Brasília.”'],cta:'Marca uma amiga de Brasília.',objetivo:'Identidade local e beleza.',meta:'Conteúdo regional é muito compartilhado entre quem é da cidade, trazendo seguidores próximos e fiéis.'},
{u:7,titulo:'Domingo à noite: casa pronta pra semana',gancho:'Domingo à noite eu não organizo a casa. Eu negocio com a segunda-feira.',formato:'Stories',pilar:1,angulo:'Sequência de stories com a preparação da semana: roupa, cozinha, mesa de trabalho. Enquetes no meio.',cenas:['“Começou o ritual.”','Cozinha: o que deixo pronto.','Mesa de trabalho: o que sai e o que fica.','Enquete: “você faz isso ou acorda no caos?”','Cama, luz baixa: “semana, pode vir”.'],cta:'Responde a enquete.',objetivo:'Proximidade e rotina.',meta:'Stories com enquete mantém a base engajada, o que ajuda os Reels a chegarem a mais gente.'},
{u:7,titulo:'Marmita da semana sem virar refém',gancho:'Fiz marmita pra semana inteira e na quarta eu já odiava frango.',formato:'Reels',pilar:2,angulo:'Planejamento de refeições com variação mínima, humor sobre a monotonia e solução prática.',cenas:['Geladeira cheia de potes iguais.','Quarta-feira: cara de desânimo.','Virada: uma base, três temperos diferentes.','Montagem rápida dos potes variados.','“Qual tempero salva sua semana?”'],cta:'Conta seu tempero favorito.',objetivo:'Identificação no pilar alimentação.',meta:'Rotina real com humor é compartilhada e atrai o público de alimentação e consumo.'},
{u:2,titulo:'Por que embalagem bonita faz você pagar mais',gancho:'Eu sei que o creme é igual. Mas o pote é tão bonito.',formato:'Reels',pilar:0,angulo:'Falar com leveza sobre percepção de valor em beleza, sem criticar marcas e sem citar nomes.',cenas:['Dois potes lado a lado, um lindo e um simples.','“A gente compra com os olhos primeiro.”','O que a embalagem comunica antes do produto.','Virada: “tudo bem pagar pelo bonito, desde que você saiba”.','“Você é time pote bonito ou time custo-benefício?”'],cta:'Escolhe seu time.',objetivo:'Neuromarketing aplicado à beleza.',meta:'Pergunta de lado gera debate nos comentários e leva o vídeo a mais pessoas.'},
{u:1,titulo:'Como transformo um roteiro decorado em conversa',gancho:'Se você decora o roteiro, a câmera percebe. E quem assiste também.',formato:'Reels',pilar:3,angulo:'Mostrar a técnica de gravar a partir de tópicos e não de texto, com um take decorado versus um take conversado.',cenas:['Take 1: lendo, olhar travado.','Corte: “percebeu?”','Os três tópicos no papel.','Take 2: falando como quem conta pra amiga.','“Testa e me marca no seu antes e depois.”'],cta:'Me marca no seu teste.',objetivo:'Reforçar a promessa de briefing em conversa.',meta:'Mostra o diferencial na prática, convertendo creators e marcas que assistem em seguidores.'}
];

/* ---------- estado ---------- */
export const COLS=['empresas','contatos','jobs','entregas','receitas','atividades','posts','ideias','briefings','roteiros','ganchos','publicacoes','seguidores','portfolio','modelos','experimentos'];
const DEF_CFG=()=>({pilares:PILARES_DEF.slice(),fluxo:FLUXO_JOB.slice(),fluxoOff:[],metaSeg:30000,lemb:{entregaDias:1,eventoMin:60,postMin:60,followDias:0,pagDias:1},push:false,aiKey:'',aiModel:'claude-opus-5-5',vistos:[],ultimoBackup:0,janela:[5,22]});
export const D={cfg:DEF_CFG(),del:{}};
for(const c of COLS)D[c]={};
export const list=c=>Object.values(D[c]);
export const get=(c,id)=>D[c][id];

let idb=null,listeners=[];
export const onChange=f=>listeners.push(f);
const emit=()=>{for(const f of listeners)try{f()}catch(e){console.error(e)}};
const LS='ugcm-v2',LS_T='ugcm-v2-t';
function snapshot(){const o={cfg:D.cfg,del:D.del};for(const c of COLS)o[c]=Object.values(D[c]);return o}
function loadSnap(o){D.del={...(o.del||{})};D.cfg={...DEF_CFG(),...(o.cfg||{})};D.cfg.lemb={...DEF_CFG().lemb,...(o.cfg?.lemb||{})};for(const c of COLS){D[c]={};for(const r of (o[c]||[]))if(r&&r.id)D[c][r.id]=r}migObj()}
let saveErr=null,lastIds=null,afterSave=null;
/* Marca como apagado (lápide) todo registro que sumiu desde o último salvamento, para a sincronização não ressuscitá-lo em outro aparelho. */
function tombstones(t){
  const cur=new Set();for(const c of COLS)for(const id in D[c])cur.add(c+':'+id);
  if(lastIds)for(const k of lastIds)if(!cur.has(k))D.del[k]=t;
  for(const k of cur)if(D.del[k])delete D.del[k];
  for(const k in D.del)if(t-D.del[k]>180*864e5)delete D.del[k];
  lastIds=cur;
}
export const setAfterSave=f=>afterSave=f;
export function persist(){
  const t=Date.now();tombstones(t);const s=snapshot();let ok=false;
  try{localStorage.setItem(LS,JSON.stringify(s));localStorage.setItem(LS_T,String(t));ok=true}catch(e){}
  if(idb){try{const tx=idb.transaction('kv','readwrite');tx.objectStore('kv').put({t,data:s},'v2');ok=true;tx.onerror=()=>saveErr&&saveErr('Não consegui salvar no armazenamento do aparelho. Faça um backup agora.')}catch(e){}}
  if(!ok&&saveErr)saveErr('Este navegador não está deixando salvar. Exporte um backup para não perder dados.');
  if(afterSave)try{afterSave()}catch(e){}
  return ok;
}
export const setSaveErr=f=>saveErr=f;
export function save(c,rec,histMsg){
  const now=Date.now();
  const old=D[c][rec.id];
  rec.criado=rec.criado||old?.criado||now;rec.upd=now;
  if(histMsg){rec.hist=[...(rec.hist||old?.hist||[]),{t:now,m:histMsg}].slice(-80)}
  D[c][rec.id]=rec;
  hooks(c,rec,old);
  persist();emit();return rec;
}
export function remove(c,id){const r=D[c][id];delete D[c][id];persist();emit();return r}
export function restore(c,rec){rec.upd=Date.now();D[c][rec.id]=rec;persist();emit()}
export function setCfg(p){D.cfg={...D.cfg,...p,cfgUpd:Date.now()};persist();emit()}
export function bulk(fn){fn();persist();emit()}

/* Efeitos colaterais entre áreas (sem duplicar dados) */
function hooks(c,rec,old){
  if(c==='jobs'){
    const auto=list('receitas').find(r=>r.jobId===rec.id&&r.auto);
    const v=+rec.valor||0;
    if(v>0&&!auto&&!rec.exemploSemFin){const r={id:uid(),jobId:rec.id,empresaId:rec.empresaId,valor:v,status:'A faturar',dataPrevista:rec.prazoPagamento||'',dataRecebimento:'',nf:'',valorFaturado:null,tipo:(rec.formatos||[]).join(', '),obs:'',auto:true,criado:Date.now(),upd:Date.now(),exemplo:rec.exemplo||undefined};D.receitas[r.id]=r}
    else if(auto&&auto.status!=='Pago'&&auto.status!=='Cancelado'&&v>0&&auto.valor!==v&&old&&+old.valor===+auto.valor){auto.valor=v;auto.upd=Date.now()}
    if(rec.empresaId&&D.empresas[rec.empresaId]&&!old){const e=D.empresas[rec.empresaId];if(e.pStatus&&e.pStatus!=='Job fechado'){e.pStatus='Job fechado';e.hist=[...(e.hist||[]),{t:Date.now(),m:`Job fechado: ${rec.campanha||'campanha'}`}]}}
  }
  if(c==='roteiros'&&rec.jobId&&D.jobs[rec.jobId]){
    const j=D.jobs[rec.jobId],fl=D.cfg.fluxo,cur=fl.indexOf(j.status);
    const map={'Em validação interna':'Roteiro em validação interna','Enviado para aprovação':'Aguardando aprovação do roteiro','Ajustes solicitados':'Ajustes no roteiro','Aprovado':'Roteiro aprovado'};
    const target=map[rec.status];
    if(target&&(!old||old.status!==rec.status)){
      const ti=fl.indexOf(target),okEtapa=!(j.etapas&&j.etapas.length)||j.etapas.includes(target);
      const ajuste=rec.status==='Ajustes solicitados';
      if(ti>=0&&okEtapa&&(ti>cur||(ajuste&&cur<=fl.indexOf('Roteiro aprovado')))){j.status=target;j.upd=Date.now();j.hist=[...(j.hist||[]),{t:Date.now(),m:`Status do job atualizado pelo roteiro “${rec.titulo}”: ${target}`}]}
    }
  }
  if(c==='receitas'&&rec.jobId&&D.jobs[rec.jobId]&&(!old||old.status!==rec.status)){
    const j=D.jobs[rec.jobId],fl=D.cfg.fluxo,cur=fl.indexOf(j.status);
    const map={'NF pendente':'NF pendente','NF emitida':'NF emitida','Pagamento previsto':'Pagamento previsto','Aguardando pagamento':'Pagamento pendente','Pagamento atrasado':'Pagamento pendente','Pago':'Pago'};
    const target=map[rec.status];const ti=fl.indexOf(target);
    if(target&&ti>cur&&cur>=fl.indexOf('Entregue')){j.status=target;j.upd=Date.now();j.hist=[...(j.hist||[]),{t:Date.now(),m:`Status do job atualizado pelo financeiro: ${target}`}]}
  }
}

/* ---------- carregar, migrar, backup ---------- */
function idbOpen(){return new Promise((res,rej)=>{const r=indexedDB.open('ugccontrol',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
const idbGet=k=>new Promise(res=>{try{const r=idb.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}});
export async function boot(){
  let lsT=0,lsData=null;
  try{lsT=+localStorage.getItem(LS_T)||0;lsData=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){}
  if(lsData)loadSnap(lsData);
  let status='Salvo neste navegador';
  try{
    idb=await idbOpen();
    const v2=await idbGet('v2');
    if(v2&&v2.data&&v2.t>lsT)loadSnap(v2.data);
    if(!v2&&!lsData){
      const old=await idbGet('dados');let items=old&&Array.isArray(old.items)?old.items:null;
      if(!items){try{items=JSON.parse(localStorage.getItem('calendario-bia-v1')||'null')}catch(e){}}
      if(Array.isArray(items)&&items.length)migrateV1(items);
    }
    persist();
    let pers=false;try{pers=navigator.storage&&navigator.storage.persist?await navigator.storage.persist():false}catch(e){}
    status=pers?'Salvo neste aparelho (protegido)':'Salvo neste aparelho';
  }catch(e){if(!lsData)persist()}
  emit();return status;
}
/* Converte os dados do UGCControl (calendário) para a nova estrutura */
export function migrateV1(items){
  const now=Date.now();const empBy={};const jobBy={};
  const stMap={briefing:'Aguardando briefing',producao:'Em produção',aprovacao:'Enviado para aprovação',ajustes:'Ajustes solicitados',aprovado:'Aprovado',entregue:'Entregue'};
  const postMap={'Postado':'Publicado'};
  for(const i of items){
    if(!i||!i.id)continue;
    const ex=i.exemplo?{exemplo:true}:{};
    if(i.kind==='atv')D.atividades[i.id]={id:i.id,titulo:i.titulo,tipo:i.tipo==='Pessoal'?'Compromisso pessoal':(i.tipo||'Outro'),date:i.date,inicio:i.inicio||'',fim:i.fim||'',local:i.local||'',obs:i.obs||'',done:!!i.done,criado:i.criado||now,upd:now,...ex};
    else if(i.kind==='ent'){
      const nk=norm(i.marca);let e=empBy[nk];
      if(!e){e={id:uid(),nome:i.marca||'Marca',segmento:'',site:'',instagram:'',contato:'',email:'',telefone:'',obs:'',pStatus:'',criado:now,upd:now,...ex};D.empresas[e.id]=e;empBy[nk]=e}
      const jk=e.id+'|'+norm(i.campanha||i.titulo);let j=jobBy[jk];
      if(!j){j={id:uid(),empresaId:e.id,campanha:i.campanha||i.titulo,produto:'',descricao:'',dataFechamento:'',valor:null,qtdEntregas:1,formatos:[i.formato||'Reels'],plataformas:[],prazoEntrega:i.prazo||i.date,prazoAprovacao:'',prazoPublicacao:'',direitosUso:'',prazoAds:'',exclusividade:'',linkContrato:'',linkBriefing:i.link||'',obs:'',status:i.status==='entregue'?'Entregue':i.status==='briefing'?'Briefing recebido':'Produção do conteúdo',etapas:[],criado:now,upd:now,hist:[{t:now,m:'Importado do UGCControl'}],...ex};D.jobs[j.id]=j;jobBy[jk]=j}
      D.entregas[i.id]={id:i.id,jobId:j.id,nome:i.titulo,formato:i.formato==='Stories'?'Stories (sequência)':(i.formato||'Reels'),qtd:1,dataPrevista:i.date,inicio:i.inicio||'',fim:i.fim||'',status:stMap[i.status]||'Em produção',link:'',dataEnvio:'',dataAprovacao:'',obs:i.obs||'',criado:i.criado||now,upd:now,...ex};
    }
    else if(i.kind==='post')D.posts[i.id]={id:i.id,titulo:i.titulo,tema:'',pilar:PILAR_OLD[i.pilar]||i.pilar||PILARES_DEF[0],objetivo:'',plataforma:i.plataforma==='Ambas'?'Instagram e TikTok':(i.plataforma||'Instagram'),formato:i.formato||'Reels',date:i.date,hora:i.hora||'',legenda:i.legenda||'',cta:'',roteiroId:'',link:'',status:postMap[i.status]||i.status||'Ideia',obs:i.obs||'',criado:i.criado||now,upd:now,...ex};
    else if(i.kind==='idea')D.ideias[i.id]={id:i.id,titulo:i.titulo,gancho:i.gancho,pilar:PILAR_OLD[i.pilar]||i.pilar,formato:i.formato,objetivo:i.objetivo||'',angulo:i.angulo,cta:i.cta,referencias:'',cenas:i.cenas||[],meta:i.meta||'',universo:i.universo||'',fonte:i.fonte||'banco',date:i.date,status:i.postId?'Virou postagem':i.sel?'Selecionada':'Nova',postId:i.postId||'',criado:i.criado||now,upd:now,...ex};
  }
}
export function exportJSON(){return{app:'Bia Sobrinho | UGC Management',versao:2,exportadoEm:new Date().toISOString(),dados:snapshot()}}
export function importJSON(obj,replace){
  let snap=null;
  if(obj&&obj.dados&&typeof obj.dados==='object')snap=obj.dados;
  else if(obj&&Array.isArray(obj.itens)){const keep=snapshot();for(const c of COLS)D[c]={};migrateV1(obj.itens);const s=snapshot();loadSnap(keep);snap=s}
  if(!snap)throw new Error('formato');
  const before=snapshot();
  if(replace){loadSnap({...snap,cfg:{...snap.cfg,aiKey:D.cfg.aiKey}})}
  else{for(const c of COLS)for(const r of (snap[c]||[])){if(!r||!r.id)continue;const cur=D[c][r.id];if(!cur||(+r.upd||0)>=(+cur.upd||0))D[c][r.id]=r}}
  persist();emit();return before;
}
export function restoreSnap(s){loadSnap(s);persist();emit()}
/* Sincronização: dados sem o que é só deste aparelho, e aplicação do resultado da junção */
export const LOCAL_CFG=['aiKey','push'];
export function syncSnapshot(){const s=JSON.parse(JSON.stringify(snapshot()));for(const k of LOCAL_CFG)delete s.cfg[k];return s}
export function applySynced(s){const keep={};for(const k of LOCAL_CFG)keep[k]=D.cfg[k];loadSnap({...s,cfg:{...s.cfg,...keep}});lastIds=null;persist();emit()}
export function clearAll(){const keepKey=D.cfg.aiKey;loadSnap({cfg:{aiKey:keepKey}});persist();emit()}

/* ---------- consultas compartilhadas ---------- */
export const empNome=id=>D.empresas[id]?.nome||'Sem empresa';
export const jobNome=id=>{const j=D.jobs[id];return j?`${empNome(j.empresaId)} · ${j.campanha||'Campanha'}`:'Sem job'};
export const jobAtivo=j=>!['Concluído','Pago'].includes(j.status)&&!j.cancelado;
export const entAberta=e=>!['Entregue','Cancelado'].includes(e.status);
export function finStatus(r){if(['Pago','Cancelado'].includes(r.status))return r.status;if(isKey(r.dataPrevista)&&r.dataPrevista<today())return'Pagamento atrasado';return r.status}
export const finAberto=r=>!['Pago','Cancelado'].includes(r.status);
export function entPrazo(e){return e.dataPrevista||D.jobs[e.jobId]?.prazoEntrega||''}
export function dueInfo(k){if(!isKey(k))return{t:'sem prazo',d:null,cls:''};const d=daysBetween(today(),k);return d<0?{t:`atrasado ${-d}d`,d,cls:'late'}:d===0?{t:'hoje',d,cls:'late'}:d===1?{t:'amanhã',d,cls:'soon'}:d<=3?{t:`em ${d} dias`,d,cls:'soon'}:{t:`em ${d} dias`,d,cls:''}}
export const ideaSel=i=>['Selecionada','Em desenvolvimento'].includes(i.status);
