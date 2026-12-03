import "server-only";

import { randomUUID } from "node:crypto";

import { configGeral, integracao } from "@/lib/config";
import { db } from "@/lib/db";

/**
 * Cada prévia ganha um alias no Cloudflare Pages. O painel serve o HTML para
 * que o vencimento e a retirada valham inclusive nos endereços de deploy antigos.
 */

const API = "https://api.cloudflare.com/client/v4";
const PROJETO_PADRAO = "garimpo-previas";

type Cfg = { accountId: string; apiToken: string; projeto: string; automatico: boolean };
type Resposta<T> = { success: boolean; errors?: { code: number; message: string }[]; result: T };

export class CloudflareErro extends Error {}

export async function configPages(): Promise<Cfg | null> {
  const v = await integracao("publicacao", "cloudflare_pages");
  if (!v?.accountId || !v?.apiToken) return null;
  const projeto = String(v.projeto ?? "").trim().toLowerCase() || PROJETO_PADRAO;
  return { accountId: String(v.accountId).trim(), apiToken: String(v.apiToken).trim(), projeto, automatico: v.automatico === true };
}

async function chamar<T>(cfg: Cfg, caminho: string, init: RequestInit = {}): Promise<{ status: number; corpo: Resposta<T> }> {
  const r = await fetch(`${API}${caminho}`, {
    ...init,
    headers: { authorization: `Bearer ${cfg.apiToken}`, ...(typeof init.body === "string" ? { "content-type": "application/json" } : {}) },
    signal: AbortSignal.timeout(60_000),
    cache: "no-store",
  });
  const corpo = (await r.json().catch(() => ({ success: false, errors: [{ code: r.status, message: `HTTP ${r.status}` }] }))) as Resposta<T>;
  return { status: r.status, corpo };
}

const erroDe = (c: Resposta<unknown>, status: number) => c.errors?.map((e) => e.message).join(" · ") || `Cloudflare respondeu ${status}.`;

async function garantirProjeto(cfg: Cfg) {
  const caminho = `/accounts/${cfg.accountId}/pages/projects/${cfg.projeto}`;
  const r = await chamar<{ name: string; subdomain: string }>(cfg, caminho);
  if (r.corpo.success) return r.corpo.result;
  if (r.status !== 404) throw new CloudflareErro(erroDe(r.corpo, r.status));
  const c = await chamar<{ name: string; subdomain: string }>(cfg, `/accounts/${cfg.accountId}/pages/projects`, { method: "POST", body: JSON.stringify({ name: cfg.projeto, production_branch: "main" }) });
  if (!c.corpo.success) throw new CloudflareErro(`Não consegui criar o projeto "${cfg.projeto}": ${erroDe(c.corpo, c.status)}`);
  return c.corpo.result;
}

/** Mesmo formato multipart de `wrangler pages deploy` para um Worker em modo avançado. */
async function workerDaPrevia(origem: string, slug: string) {
  const modulo = "previa.mjs";
  const codigo = String.raw`
const origem = ${JSON.stringify(origem)};
const previa = ${JSON.stringify(`/p/${encodeURIComponent(slug)}?origem=cloudflare`)};
export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405 });
    }
    const { pathname } = new URL(request.url);
    const pagina = pathname === "/" || pathname === "/index.html";
    const recurso = /^\/modelos\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)+$/.test(pathname);
    if (!pagina && !recurso) return new Response(null, { status: 404 });
    try {
      return await fetch(origem + (pagina ? previa : pathname), {
        method: request.method,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      return new Response("Prévia temporariamente indisponível.", {
        status: 503, headers: { "cache-control": "no-store" },
      });
    }
  },
};`;
  const worker = new FormData();
  worker.append("metadata", JSON.stringify({ main_module: modulo }));
  worker.append(modulo, new Blob([codigo], { type: "application/javascript+module" }), modulo);

  return new File([await new Response(worker).blob()], "_worker.bundle");
}

/** Publica (ou republica) uma prévia no Cloudflare Pages e guarda o endereço. */
export async function publicarPrevia(previaId: string): Promise<{ link: string }> {
  const cfg = await configPages();
  if (!cfg) throw new CloudflareErro("Ligue o Cloudflare Pages em Conexões → Publicação.");
  const p = await db.previa.findUnique({ where: { id: previaId }, select: { slug: true, status: true, expiraEm: true, versaoPublicacao: true } });
  if (!p) throw new CloudflareErro("Prévia não encontrada.");
  if (p.status === "DESCARTADA" || p.expiraEm <= new Date()) throw new CloudflareErro("Essa prévia está expirada ou descartada: gere outra para publicar.");
  const base = (await configGeral()).appUrl || process.env.APP_URL || "";
  const endereco = URL.canParse(base) ? new URL(base) : null;
  if (endereco?.protocol !== "https:" || !endereco.hostname.includes(".") || /(^127\.|\.localhost$)/.test(endereco.hostname) || endereco.username || endereco.password) {
    throw new CloudflareErro("Configure o endereço público em HTTPS em Conta e sistema para publicar no Cloudflare.");
  }

  const versaoPublicacao = randomUUID();
  const reserva = await db.previa.updateMany({
    where: { id: previaId, versaoPublicacao: p.versaoPublicacao, status: { not: "DESCARTADA" } },
    data: { versaoPublicacao },
  });
  if (!reserva.count) throw new CloudflareErro("Outra operação substituiu esta publicação.");

  const projeto = await garantirProjeto(cfg);
  const branch = `previa-${p.slug}`;
  const form = new FormData();
  form.append("manifest", "{}");
  form.append("branch", branch);
  form.append("_worker.bundle", await workerDaPrevia(endereco.origin, p.slug));
  const d = await chamar(cfg, `/accounts/${cfg.accountId}/pages/projects/${cfg.projeto}/deployments`, { method: "POST", body: form });
  if (!d.corpo.success) throw new CloudflareErro(erroDe(d.corpo, d.status));

  const link = `https://${branch}.${projeto.subdomain || `${cfg.projeto}.pages.dev`}`;
  const agora = new Date();
  if (p.expiraEm <= agora) throw new CloudflareErro("A prévia venceu durante a publicação.");
  const { count } = await db.previa.updateMany({
    where: { id: previaId, versaoPublicacao, status: { not: "DESCARTADA" } },
    data: { linkPublico: link, publicadaEm: agora },
  });
  if (!count) throw new CloudflareErro("Outra operação substituiu esta publicação.");
  return { link };
}

export function dadosDaRetirada() {
  return { linkPublico: null, publicadaEm: null, versaoPublicacao: randomUUID() };
}

/** Teste da conexão: confere o token e o acesso aos projetos, sem publicar nada. */
export async function testarPages(): Promise<{ ok: boolean; mensagem: string }> {
  const cfg = await configPages();
  if (!cfg) return { ok: false, mensagem: "Preencha o Account ID e o API token." };
  const r = await chamar<{ name: string; subdomain: string }>(cfg, `/accounts/${cfg.accountId}/pages/projects/${cfg.projeto}`);
  if (r.corpo.success) return { ok: true, mensagem: `Conectado. As prévias vão para *.${r.corpo.result.subdomain}.` };
  if (r.status === 404) {
    const lista = await chamar<unknown[]>(cfg, `/accounts/${cfg.accountId}/pages/projects`);
    if (lista.corpo.success) return { ok: true, mensagem: `Conectado. O projeto "${cfg.projeto}" ainda não existe: é criado na primeira publicação (${cfg.projeto}.pages.dev).` };
    return { ok: false, mensagem: erroDe(lista.corpo, lista.status) };
  }
  return { ok: false, mensagem: r.status === 403 || r.status === 401 ? "O Cloudflare recusou o token: ele precisa da permissão Cloudflare Pages → Edit nesta conta." : erroDe(r.corpo, r.status) };
}
