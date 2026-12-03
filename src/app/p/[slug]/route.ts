import { enderecoPublico } from "@/lib/config";
import { paginaSimples, respostaHtmlIsolada } from "@/lib/html-seguro";
import { renderizarPrevia } from "@/lib/previas";
import { comRastreio, scriptRastreio } from "@/lib/rastreamento";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic";

/** Prévia pública. Visita de quem está logado no painel não conta. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cloudflare = new URL(req.url).searchParams.get("origem") === "cloudflare";
  const visitante = req.method !== "HEAD" && (cloudflare || !(await usuarioAtual()));
  const html = await renderizarPrevia(slug, { contarVisita: visitante, exigirPublicacao: cloudflare });
  if (html === null) return respostaHtmlIsolada(paginaSimples("Página não encontrada", "Este link não existe ou foi retirado."), 404);
  if (html === "expirada") return respostaHtmlIsolada(paginaSimples("Prévia expirada", "Esta prévia ficou no ar pelo tempo combinado. Peça um link novo."), 410);
  if (!visitante) return respostaHtmlIsolada(html);
  const caminho = `/p/${encodeURIComponent(slug)}/evento`;
  const destino = cloudflare ? `${await enderecoPublico(req)}${caminho}` : caminho;
  return respostaHtmlIsolada(comRastreio(html, scriptRastreio(destino, cloudflare ? "cloudflare" : "painel")));
}
