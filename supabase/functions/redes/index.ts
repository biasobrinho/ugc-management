// Edge Function "redes": conecta Instagram e TikTok e puxa as métricas para o Supabase da Bia.
// Segredos (Edge Functions > Secrets): IG_CLIENT_ID, IG_CLIENT_SECRET, TT_CLIENT_KEY, TT_CLIENT_SECRET, REDES_CRON.
// Opcional: REDES_REDIRECT (padrão: endereço do app no GitHub Pages).
// Ao criar a função no painel, DESLIGUE "Verify JWT": a função confere o login ela mesma.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string, d = "") => Deno.env.get(k) ?? d;
const REDIRECT = env("REDES_REDIRECT", "https://biasobrinho.github.io/ugc-management/");
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
class Erro extends Error { constructor(msg: string, public status = 400) { super(msg); } }

// ---------- utilidades ----------
const diaSP = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
const DIA = 86400e3;
// Momento da medição: [nome, horas desde a publicação, janela em horas]. A coleta roda a cada 12 h.
const MOMENTOS: [string, number, number][] = [["24 horas", 24, 16], ["48 horas", 48, 16], ["7 dias", 168, 24], ["30 dias", 720, 48]];
const JANELA_DIAS = 35; // publicações mais novas que isso têm as métricas atualizadas a cada coleta

async function hmac(txt: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env("REDES_CRON") + ":state"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(txt)));
  return btoa(String.fromCharCode(...s)).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" }[c]!));
}
async function novoState(rede: string, uid: string) {
  const base = `${rede}.${uid}.${Date.now()}`;
  return `${base}.${await hmac(base)}`;
}
async function lerState(state: string, uid: string) {
  const p = (state || "").split(".");
  if (p.length !== 4) throw new Erro("Retorno de login inválido. Tente conectar de novo.");
  const [rede, u, t, sig] = p;
  if (sig !== await hmac(`${rede}.${u}.${t}`) || u !== uid) throw new Erro("Retorno de login não confere. Tente conectar de novo.");
  if (Date.now() - +t > 20 * 60e3) throw new Erro("O login demorou demais. Tente conectar de novo.");
  return rede;
}

async function pegar(url: string, init?: RequestInit) {
  const r = await fetch(url, init);
  const t = await r.text();
  let b: any = null;
  try { b = JSON.parse(t); } catch { b = { raw: t.slice(0, 300) }; }
  if (!r.ok || (b?.error && b.error.code && b.error.code !== "ok")) {
    const m = b?.error?.message || b?.error_message || b?.error_description || b?.error?.code || b?.raw || `HTTP ${r.status}`;
    throw new Erro(String(m), 502); // erro da rede social, não do login do app
  }
  return b;
}
const form = (o: Record<string, string>) => ({
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams(o).toString(),
});
const n = (v: unknown) => (v == null || v === "" || !isFinite(Number(v)) ? undefined : Number(v));
const limpo = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

// ---------- Instagram (API do Instagram com login do Instagram) ----------
const IG = "https://graph.instagram.com";
const igAuthUrl = (state: string) =>
  "https://www.instagram.com/oauth/authorize?" + new URLSearchParams({
    enable_fb_login: "0", force_authentication: "1", client_id: env("IG_CLIENT_ID"), redirect_uri: REDIRECT,
    response_type: "code", scope: "instagram_business_basic,instagram_business_manage_insights", state,
  });

async function igConectar(code: string) {
  const curto = await pegar("https://api.instagram.com/oauth/access_token", form({
    client_id: env("IG_CLIENT_ID"), client_secret: env("IG_CLIENT_SECRET"), grant_type: "authorization_code",
    redirect_uri: REDIRECT, code: code.replace(/#_$/, ""),
  }));
  const longo = await pegar(`${IG}/access_token?` + new URLSearchParams({
    grant_type: "ig_exchange_token", client_secret: env("IG_CLIENT_SECRET"), access_token: curto.access_token,
  }));
  const me = await pegar(`${IG}/me?` + new URLSearchParams({ fields: "user_id,username", access_token: longo.access_token }));
  return {
    conta_id: String(me.user_id ?? curto.user_id ?? ""), usuario: me.username ? "@" + me.username : null,
    access_token: longo.access_token, refresh_token: null,
    expira_em: new Date(Date.now() + (longo.expires_in || 60 * 86400) * 1000).toISOString(), refresh_expira_em: null,
  };
}

async function igRenovar(c: any) {
  // o token longo vale 60 dias; renova quando faltam menos de 15
  if (c.expira_em && new Date(c.expira_em).getTime() - Date.now() > 15 * DIA) return c;
  const b = await pegar(`${IG}/refresh_access_token?` + new URLSearchParams({ grant_type: "ig_refresh_token", access_token: c.access_token }));
  const novo = { ...c, access_token: b.access_token, expira_em: new Date(Date.now() + (b.expires_in || 60 * 86400) * 1000).toISOString() };
  await db.from("redes_contas").update({ access_token: novo.access_token, expira_em: novo.expira_em }).eq("user_id", c.user_id).eq("rede", "instagram");
  return novo;
}

function igValor(d: any) {
  if (d?.total_value?.value != null) return d.total_value.value;
  const v = d?.values?.[0]?.value;
  return typeof v === "object" ? undefined : v;
}
async function igInsights(id: string, metricas: string[], tk: string) {
  const b = await pegar(`${IG}/${id}/insights?` + new URLSearchParams({ metric: metricas.join(","), access_token: tk }));
  const o: Record<string, number> = {};
  for (const d of b.data || []) { const v = n(igValor(d)); if (v !== undefined) o[d.name] = v; }
  return o;
}

async function igColetar(c: any, primeira: boolean) {
  c = await igRenovar(c);
  const tk = c.access_token;
  const me = await pegar(`${IG}/me?` + new URLSearchParams({ fields: "user_id,username,followers_count", access_token: tk }));
  const corte = Date.now() - JANELA_DIAS * DIA;
  const itens: any[] = [];
  let url: string | null = `${IG}/me/media?` + new URLSearchParams({
    fields: "id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count", limit: "50", access_token: tk,
  });
  while (url && itens.length < 100) {
    const b: any = await pegar(url);
    for (const m of b.data || []) itens.push(m);
    const ultimo = b.data?.[b.data.length - 1];
    if (!b.paging?.next || (ultimo && new Date(ultimo.timestamp).getTime() < corte) || (primeira && itens.length >= 50)) break;
    url = b.paging.next;
  }
  const midias = [];
  for (const m of itens) {
    const t = new Date(m.timestamp).getTime();
    if (!primeira && t < corte) continue;
    if (m.media_product_type === "STORY") continue;
    const reel = m.media_product_type === "REELS";
    let base: Record<string, number> = {};
    try { base = await igInsights(m.id, ["reach", "views", "likes", "comments", "saved", "shares"], tk); }
    catch { // métrica nova ainda indisponível para o post: tenta o essencial
      try { base = await igInsights(m.id, ["reach", "likes", "comments", "saved", "shares"], tk); } catch { base = {}; }
    }
    const extra: Record<string, number> = {};
    for (const k of reel ? ["ig_reels_avg_watch_time", "reels_skip_rate"] : ["profile_visits", "follows"]) {
      try { Object.assign(extra, await igInsights(m.id, [k], tk)); } catch { /* não disponível para esta publicação */ }
    }
    const metricas = limpo({
      views: base.views, alcance: base.reach,
      curtidas: base.likes ?? n(m.like_count), comentarios: base.comments ?? n(m.comments_count),
      compart: base.shares, salvos: base.saved,
      visitas: extra.profile_visits, seguidores: extra.follows,
      tempoMedio: extra.ig_reels_avg_watch_time != null ? Math.round(extra.ig_reels_avg_watch_time / 100) / 10 : undefined,
      pulo3s: extra.reels_skip_rate,
    });
    const tipo = reel ? "Reels" : m.media_type === "CAROUSEL_ALBUM" ? "Carrossel" : m.media_type === "VIDEO" ? "Vídeo" : "Foto";
    midias.push({ midia_id: m.id, publicado_em: new Date(t).toISOString(), link: m.permalink, legenda: m.caption || "", tipo, duracao: null, metricas });
  }
  return { usuario: me.username ? "@" + me.username : c.usuario, seguidores: n(me.followers_count) ?? null, midias };
}

// ---------- TikTok (Login Kit + Display API) ----------
const TT = "https://open.tiktokapis.com/v2";
const ttAuthUrl = (state: string) =>
  "https://www.tiktok.com/v2/auth/authorize/?" + new URLSearchParams({
    client_key: env("TT_CLIENT_KEY"), scope: "user.info.basic,user.info.stats,video.list", response_type: "code",
    redirect_uri: REDIRECT, state,
  });
function ttTokens(b: any) {
  return {
    access_token: b.access_token, refresh_token: b.refresh_token,
    expira_em: new Date(Date.now() + (b.expires_in || 86400) * 1000).toISOString(),
    refresh_expira_em: new Date(Date.now() + (b.refresh_expires_in || 365 * 86400) * 1000).toISOString(),
  };
}
async function ttConectar(code: string) {
  const b = await pegar(`${TT}/oauth/token/`, form({
    client_key: env("TT_CLIENT_KEY"), client_secret: env("TT_CLIENT_SECRET"), code: (() => { try { return decodeURIComponent(code); } catch { return code; } })(),
    grant_type: "authorization_code", redirect_uri: REDIRECT,
  }));
  const u = await pegar(`${TT}/user/info/?fields=open_id,display_name`, { headers: { Authorization: `Bearer ${b.access_token}` } });
  return { conta_id: b.open_id, usuario: u.data?.user?.display_name || null, ...ttTokens(b) };
}
async function ttRenovar(c: any) {
  // o token de acesso dura 24 h; renova quando falta menos de 1 h
  if (c.expira_em && new Date(c.expira_em).getTime() - Date.now() > 3600e3) return c;
  const b = await pegar(`${TT}/oauth/token/`, form({
    client_key: env("TT_CLIENT_KEY"), client_secret: env("TT_CLIENT_SECRET"), grant_type: "refresh_token", refresh_token: c.refresh_token,
  }));
  const t = ttTokens(b);
  await db.from("redes_contas").update(t).eq("user_id", c.user_id).eq("rede", "tiktok");
  return { ...c, ...t };
}
async function ttColetar(c: any, primeira: boolean) {
  c = await ttRenovar(c);
  const h = { Authorization: `Bearer ${c.access_token}` };
  const u = await pegar(`${TT}/user/info/?fields=open_id,display_name,follower_count`, { headers: h });
  const corte = Date.now() - JANELA_DIAS * DIA;
  const midias = [];
  let cursor: number | undefined, mais = true;
  while (mais && midias.length < 100) {
    const b: any = await pegar(`${TT}/video/list/?fields=id,title,video_description,create_time,share_url,duration,view_count,like_count,comment_count,share_count`, {
      method: "POST", headers: { ...h, "Content-Type": "application/json" }, body: JSON.stringify(cursor ? { max_count: 20, cursor } : { max_count: 20 }),
    });
    const vs = b.data?.videos || [];
    let velho = false;
    for (const v of vs) {
      const t = v.create_time * 1000;
      if (t < corte) { velho = true; if (!primeira) continue; }
      midias.push({
        midia_id: String(v.id), publicado_em: new Date(t).toISOString(), link: v.share_url || null,
        legenda: v.title || v.video_description || "", tipo: "Vídeo", duracao: n(v.duration) ?? null,
        metricas: limpo({ views: n(v.view_count), curtidas: n(v.like_count), comentarios: n(v.comment_count), compart: n(v.share_count) }),
      });
    }
    mais = !!b.data?.has_more && !(velho && !primeira) && !(primeira && midias.length >= 50);
    cursor = b.data?.cursor;
  }
  return { usuario: u.data?.user?.display_name || c.usuario, seguidores: n(u.data?.user?.follower_count) ?? null, midias };
}

// ---------- coleta e gravação ----------
async function coletarConta(c: any) {
  const { count } = await db.from("redes_midias").select("midia_id", { count: "exact", head: true }).eq("user_id", c.user_id).eq("rede", c.rede);
  const primeira = !count;
  try {
    const r = c.rede === "instagram" ? await igColetar(c, primeira) : await ttColetar(c, primeira);
    const ids = r.midias.map((m) => m.midia_id);
    const antigos: Record<string, any> = {};
    if (ids.length) {
      const { data } = await db.from("redes_midias").select("midia_id,fotos").eq("user_id", c.user_id).eq("rede", c.rede).in("midia_id", ids);
      for (const x of data || []) antigos[x.midia_id] = x.fotos || {};
    }
    const agora = Date.now(), hoje = diaSP();
    const linhas = r.midias.map((m) => {
      const novo = !(m.midia_id in antigos);
      const fotos = { ...(antigos[m.midia_id] || {}) };
      const idadeH = (agora - new Date(m.publicado_em).getTime()) / 3600e3;
      let tirou = false;
      for (const [nome, h, jan] of MOMENTOS) {
        if (idadeH >= h && idadeH < h + jan && !fotos[nome]) { fotos[nome] = { ...m.metricas, data: hoje }; tirou = true; }
      }
      // publicação vista pela primeira vez fora das janelas: guarda a leitura com a idade real
      if (novo && !tirou && idadeH >= 24) fotos["inicial"] = { ...m.metricas, data: hoje, dias: Math.floor(idadeH / 24) };
      return { user_id: c.user_id, rede: c.rede, ...m, fotos, atualizado_em: new Date().toISOString() };
    });
    if (linhas.length) {
      const { error } = await db.from("redes_midias").upsert(linhas, { onConflict: "user_id,rede,midia_id" });
      if (error) throw new Erro(error.message, 500);
    }
    if (r.seguidores != null) {
      await db.from("redes_seguidores").upsert({ user_id: c.user_id, rede: c.rede, dia: hoje, total: r.seguidores }, { onConflict: "user_id,rede,dia" });
    }
    await db.from("redes_contas").update({ usuario: r.usuario, seguidores: r.seguidores, ultima_coleta: new Date().toISOString(), ultimo_erro: null })
      .eq("user_id", c.user_id).eq("rede", c.rede);
    return { rede: c.rede, ok: true, publicacoes: linhas.length };
  } catch (e) {
    const msg = String((e as Error).message || e).slice(0, 300);
    await db.from("redes_contas").update({ ultimo_erro: msg, ultima_coleta: new Date().toISOString() }).eq("user_id", c.user_id).eq("rede", c.rede);
    return { rede: c.rede, ok: false, erro: msg };
  }
}

async function coletar(filtro: { user_id?: string; rede?: string } = {}) {
  let q = db.from("redes_contas").select("*");
  if (filtro.user_id) q = q.eq("user_id", filtro.user_id);
  if (filtro.rede) q = q.eq("rede", filtro.rede);
  const { data, error } = await q;
  if (error) throw new Erro(error.message, 500);
  const out = [];
  for (const c of data || []) out.push(await coletarConta(c));
  return out;
}

async function usuario(req: Request) {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) throw new Erro("Entre com o login da Bia em Configurações.", 401);
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data?.user) throw new Erro("Sessão expirada. Entre de novo em Configurações.", 401);
  return data.user.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  try {
    const b = await req.json().catch(() => ({}));
    if (b.acao === "coleta") {
      const seg = env("REDES_CRON");
      if (!seg || req.headers.get("x-redes-cron") !== seg) throw new Erro("Não autorizado.", 401);
      return json({ ok: true, resultado: await coletar() });
    }
    const uid = await usuario(req);
    if (b.acao === "iniciar") {
      if (b.rede === "instagram") {
        if (!env("IG_CLIENT_ID")) throw new Erro("Falta configurar IG_CLIENT_ID e IG_CLIENT_SECRET no Supabase.");
        return json({ url: igAuthUrl(await novoState("instagram", uid)) });
      }
      if (b.rede === "tiktok") {
        if (!env("TT_CLIENT_KEY")) throw new Erro("Falta configurar TT_CLIENT_KEY e TT_CLIENT_SECRET no Supabase.");
        return json({ url: ttAuthUrl(await novoState("tiktok", uid)) });
      }
      throw new Erro("Rede desconhecida.");
    }
    if (b.acao === "conectar") {
      const rede = await lerState(b.state, uid);
      const conta = rede === "instagram" ? await igConectar(String(b.code || "")) : await ttConectar(String(b.code || ""));
      const { error } = await db.from("redes_contas").upsert(
        { user_id: uid, rede, ...conta, conectado_em: new Date().toISOString(), ultimo_erro: null },
        { onConflict: "user_id,rede" },
      );
      if (error) throw new Erro(error.message, 500);
      const [r] = await coletar({ user_id: uid, rede });
      return json({ ok: true, rede, usuario: conta.usuario, coleta: r });
    }
    if (b.acao === "atualizar") return json({ ok: true, resultado: await coletar({ user_id: uid }) });
    if (b.acao === "desconectar") {
      await db.from("redes_contas").delete().eq("user_id", uid).eq("rede", b.rede);
      return json({ ok: true });
    }
    throw new Erro("Ação desconhecida.");
  } catch (e) {
    const er = e as Erro;
    console.error(er);
    return json({ erro: er.message || "Erro inesperado." }, er.status && er.status < 600 ? er.status : 500);
  }
});
