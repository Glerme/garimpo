import { z } from "zod";

import { corpo, ErroApi, ok, rota } from "@/lib/api";
import { CloudflareErro, dadosDaRetirada, publicarPrevia } from "@/lib/cloudflare-pages";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const PATCH = rota<{ id: string }>(async (req, _, { id }) => {
  const { status, publicar } = await corpo(req, z.object({ status: z.enum(["RASCUNHO", "ENVIADA", "APROVADA", "DESCARTADA"]).optional(), publicar: z.boolean().optional() }));
  if (!status && publicar === undefined) throw new ErroApi(400, "parametros_invalidos", "Mande status e/ou publicar.");
  const retirar = publicar === false || status === "DESCARTADA";
  const omit = { versaoPublicacao: true } as const;
  let p = status || retirar
    ? await db.previa.update({ where: { id }, data: { status, ...(retirar ? dadosDaRetirada() : {}) }, omit }).catch(() => null)
    : await db.previa.findUnique({ where: { id }, omit });
  if (!p) throw new ErroApi(404, "nao_encontrado", "Prévia não encontrada.");
  try {
    if (publicar === true) await publicarPrevia(id);
  } catch (e) {
    throw new ErroApi(e instanceof CloudflareErro ? 502 : 500, "cloudflare_erro", e instanceof Error ? e.message : String(e));
  }
  p = (await db.previa.findUnique({ where: { id }, omit }))!;
  return ok({ previa: p, link: p.linkPublico });
});
