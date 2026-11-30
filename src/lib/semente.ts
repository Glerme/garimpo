import "server-only";

import { db } from "@/lib/db";
import { LISTA_INICIAL } from "@/lib/lista-negra";
import { MODELO_EXEMPLO } from "@/lib/modelos";
import { MODELOS_PRONTOS as MODELOS_KORELY } from "@/lib/modelos-prontos";
import { MODELOS_NICHOS } from "@/lib/modelos-nichos";
import { sincronizarPasta } from "@/lib/skills";

/** O que vem pronto na instalação: lista negra de partida, um modelo de exemplo e as skills da pasta. */
export async function semear() {
  for (const i of LISTA_INICIAL) {
    await db.itemListaNegra.upsert({
      where: { tipo_termo: { tipo: i.tipo, termo: i.termo } },
      update: {},
      create: { termo: i.termo, tipo: i.tipo, substituicao: i.substituicao ?? null, motivo: i.motivo },
    });
  }
  if (!(await db.modelo.count())) {
    await db.modelo.create({ data: { nome: "Exemplo: página de negócio local", slug: "exemplo-negocio-local", html: MODELO_EXEMPLO } });
  }
  await garantirModelosProntos();
  await sincronizarPasta().catch((e) => console.error("[semente] skills:", e));
}

const MODELOS_PRONTOS = [...MODELOS_KORELY, ...MODELOS_NICHOS];

/**
 * Põe os modelos prontos (clínica, editorial, bento, tatuagem, imobiliária, lava jato) uma vez só, inclusive em
 * quem atualizou. Se a pessoa apagar um, ele não volta.
 */
export async function garantirModelosProntos() {
  const marca = await db.config.findUnique({ where: { chave: "modelosProntos" } });
  const feitos: string[] = marca ? JSON.parse(marca.valor) : [];
  // Quem já tinha os prontos sem exemplo próprio ganha o nome do nicho e os dados de exemplo.
  for (const m of MODELOS_PRONTOS) await db.modelo.updateMany({ where: { slug: m.slug, exemplo: "{}" }, data: { exemplo: JSON.stringify(m.exemplo), nome: m.nome } });
  const faltam = MODELOS_PRONTOS.filter((m) => !feitos.includes(m.slug));
  if (!faltam.length) return;
  for (const m of faltam) {
    if (!(await db.modelo.findUnique({ where: { slug: m.slug } }))) await db.modelo.create({ data: { nome: m.nome, slug: m.slug, html: m.html, exemplo: JSON.stringify(m.exemplo) } });
  }
  const todos = JSON.stringify([...feitos, ...faltam.map((m) => m.slug)]);
  await db.config.upsert({ where: { chave: "modelosProntos" }, update: { valor: todos }, create: { chave: "modelosProntos", valor: todos } });
}
