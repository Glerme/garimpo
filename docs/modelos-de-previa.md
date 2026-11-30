# Como escrever um modelo de prévia

Todo modelo novo (nicho de negócio) segue este padrão. Ele vem dos modelos Korely
(Clínica, Editorial, Bento) e do Restaurantes · Bento, que são a referência de qualidade. Um modelo "simples"
(texto, caixas e um botão) **não passa na revisão**.

## Referências (leia antes de começar)

| Referência | Onde | Para que serve |
| --- | --- | --- |
| Clínica | `src/lib/modelos-prontos.ts` (`korely-clinica`) | cartões em hover, barra de prova social, contador, FAQ |
| Editorial | `src/lib/modelos-prontos.ts` (`korely-editorial`) | serifa grande, seções escuras, linhas com hover |
| Bento | `src/lib/modelos-prontos.ts` (`korely-bento`) | blocos, carrossel, abas, números grandes |
| Restaurantes · Bento | `docs/referencias/restaurantes-bento.html` (cópia do modelo de produção `restaurantes-bento`) | grid bento no topo com blocos de foto e de destaque, abas com teclado, paralaxe, hover só onde há mouse |
| Tatuagem, Imobiliária, Lava jato | `src/lib/modelos-nichos.ts` | o padrão já aplicado sobre uma base compartilhada, sem foto |

O que o Restaurantes · Bento ensina além dos Korely: grid de abertura em "bento" (foto grande, bloco de cor com frase de impacto,
fotos menores), eyebrow com marcador, cartões com foto que dão zoom lento no hover, banda de convite entre seções, bloco "visite" com
mapa/telefone, e um conjunto enxuto de variáveis (`nome`, `categoria`, `cidade`, `endereco`, `telefone`, `tel_link`, `maps_link`):
ele não depende de nota nem de WhatsApp. As fotos dele são imagens ilustrativas externas (Unsplash) com `alt` dizendo isso.

## Estrutura de dados (decida antes do visual)

- Um modelo é um `ModeloPronto`: `slug`, `nome`, `resumo`, `html`, `exemplo`.
- `slug` com prefixo: `korely-*` (vindos da Korely) ou `garimpo-*` (feitos aqui). Nunca reutilize.
- `exemplo` traz **todas** as variáveis que o HTML usa, inclusive `whatsapp_link`, `tel_link` e `maps_link` coerentes com o telefone exibido (`/ver-modelo` só completa com valores genéricos o que faltar). A tela "Prévias → Modelos" renderiza com ele.
- O nome do modelo é `Nicho · para quem é`, como os existentes.
- Novo modelo de nicho: adicione um item em `MODELOS_NICHOS` (`src/lib/modelos-nichos.ts`).
  `semente.ts` já semeia a lista inteira, uma vez por slug.

## O que todo modelo precisa ter

1. **Tema por variáveis CSS** em `.nv{...}`: fonte (título e texto), cores (`--fundo`, `--fundo2`, `--card`,
   `--texto`, `--mudo`, `--linha`, `--cor`, `--cor-texto`, `--cor-chip`, `--escura`, `--sobre-escura`,
   `--destaque`, `--nav`, `--sombra`), raios (`--raio`, `--raio-btn`) e espaçamento (`--esp`). Nada de cor solta no CSS dos blocos.
2. **Entrada ao rolar**: `data-r` (e `data-r="zoom"` / `"foto"`), com `--d` para escalonar. O `<script>` que põe a classe `js`
   fica no `<head>`; sem JS a página continua visível.
3. **Contador animado** na nota e nas avaliações (`data-conta`).
4. **Nav fixa** que ganha vidro ao rolar (classe `rolou` no `<html>`), com links de seção e botão de WhatsApp.
5. **Faixa em rolagem contínua** (marquee) com os serviços/palavras do nicho; pausa no hover.
6. **Hover** em todo elemento clicável: botões sobem e brilham, cartões levantam com borda de destaque, passos e chips reagem.
7. **Uma arte própria do nicho** no topo (SVG/CSS animado: roda, casa, carro com bolhas). Foto só própria em `public/modelos/<nicho>/` ou imagem ilustrativa externa com `alt` dizendo "imagem ilustrativa" (como no Restaurantes · Bento).
8. **Seções**, nesta ordem: topo → faixa → serviços (cartões ou abas) → como funciona (passos numerados) → prova (números) →
   dúvidas (FAQ em `details`) → CTA final em caixa com endereço, telefone e WhatsApp → rodapé.
9. **Barra de WhatsApp fixa no celular**, que entra só depois de rolar (`animation-timeline: scroll()`), e some no desktop.
10. **Acessibilidade e movimento**: `:focus-visible`, `aria-label` nas estrelas, `prefers-reduced-motion` desliga toda animação.
11. **Movimento só quando cabe**: a classe `js` (que esconde os `data-r` até entrarem) só é posta se o navegador tem
    `IntersectionObserver` **e** o usuário não pediu movimento reduzido. Sem isso o conteúdo já aparece visível.
12. **Hover só onde há mouse**: efeitos de hover ficam em `@media(hover:hover)`, para não "grudar" no toque.
13. **Abas acessíveis** (quando houver): `role="tablist/tab/tabpanel"`, `aria-controls`, `aria-selected`, `tabindex` rotativo e
    teclado (setas, Home e End), como na base de `modelos-nichos.ts`.
14. **Paralaxe leve** na arte do topo com `animation-timeline: view()`, dentro de `@supports`. Nunca pode gerar rolagem horizontal.
15. **Dados ausentes**: todo bloco que depende de dado fica dentro de `{{#var}}…{{/var}}` (veja abaixo). Sem nota,
    sem telefone ou sem WhatsApp, a página não mostra bloco vazio, `href=""` nem texto mandando contatar por um canal que não existe (`{{^var}}`).
16. **JSON-LD** (`schema.org`) com nome, telefone, endereço e nota, tudo condicional. Não invente horários.

Não invente depoimentos, preços, certificações nem números. Texto de apoio é genérico e editável.

## Variáveis e blocos condicionais

- `{{nome}}`, `{{cidade}}`, `{{categoria}}`, `{{endereco}}`, `{{telefone}}`, `{{whatsapp_link}}`, `{{tel_link}}`,
  `{{nota}}`, `{{nota_numero}}`, `{{avaliacoes}}`, `{{maps_link}}`, `{{iniciais}}`, `{{ano}}` etc. (lista em `VARIAVEIS`, `src/lib/modelos.ts`).
- `{{#var}}…{{/var}}` mantém o trecho só se `var` tem valor; `{{^var}}…{{/var}}` mantém só se **não** tem (`preencher`, `src/lib/modelos.ts`).
  Use o inverso para trocar texto que cita um canal ausente (ex.: "pelo WhatsApp" → "ao estúdio"). Variável usada só como condição também conta em `marcacoes()`.
- Em `<script type="application/ld+json">` os valores saem escapados como JSON (aspas, `&`, `<`), nunca como HTML. Campos opcionais (endereço, telefone, nota) vão dentro de `{{#var}}` com a vírgula.
  Blocos de nomes diferentes podem se aninhar; **o mesmo nome não pode se repetir dentro de si**.
- `telefone`/`tel_link` vêm do telefone do negócio; `whatsapp_link` vem do WhatsApp. Cada um cai no outro só se faltar.

## Como implementar sem repetir CSS

`src/lib/modelos-nichos.ts` já tem a base (`BASE_CSS`, `BASE_JS`) e os helpers (`pagina`, `hero`, `secao`, `cartoes`, `passos`,
`faixa`, `faq`, `final`, `se`, `botaoWa`). Um nicho novo traz só: `schema`, `fontes`, `tema`, `css` próprio, `marca`, `links`, `cta`,
`topo` (com a arte) e `corpo`. Se o padrão mudar, mude a base uma vez, para todos.

## Como verificar antes de pedir revisão

1. `npm run typecheck`.
2. Renderize cada modelo com dados completos e **sem** nota/telefone/WhatsApp: nenhum `{{` restante, nenhum `href=""` ou `?text=` solto.
3. Teste também com movimento reduzido ligado (sem classe `js`, nada invisível, sem animação). Abra em 1440 px e em 360 px: `document.documentElement.scrollWidth` igual à largura da tela (sem rolagem horizontal).
4. Passe o mouse em cartões e botões; role a página inteira; teste as abas e o FAQ.
5. Confirme que as fontes carregam e que a barra de WhatsApp aparece no celular depois de rolar.
6. Compare lado a lado com Clínica, Editorial, Bento ou Restaurantes · Bento: o novo modelo não pode parecer mais pobre.
7. Mande ao Garimpo QA com: o que mudou, onde, como testar e critérios de aceite. Só vai para produção com aprovação do Guilherme.
