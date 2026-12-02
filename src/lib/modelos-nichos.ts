/**
 * Modelos de prévia por nicho: estúdio de tatuagem, imobiliária/corretor, lava jato e pet shop.
 * Seguem o padrão dos modelos Korely (clínica, editorial, bento): tema por variáveis CSS,
 * entrada ao rolar (data-r), contador, nav que ganha vidro, faixa em rolagem, hover em
 * cards e botões, FAQ, barra de WhatsApp no celular e prefers-reduced-motion.
 * O padrão obrigatório está em docs/modelos-de-previa.md. Aqui ele vive na base
 * (BASE_CSS, BASE_JS e os helpers), e cada nicho só traz tema, arte do topo e conteúdo.
 * Fotos do Unsplash (ilustrativas) com arte SVG/CSS de reserva. Fontes de public/modelos/{editorial,bento}.
 */
import type { ModeloPronto } from "@/lib/modelos-prontos";

type Link = readonly [href: string, rotulo: string];

const WA_TEXTO = "Ol%C3%A1%2C%20vi%20seu%20site%20e%20gostaria%20de%20falar%20com%20voc%C3%AA.";
const WA_HREF = `{{whatsapp_link}}?text=${WA_TEXTO}`;
const ICONE_WA = '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.9 5-1.3A10 10 0 1 0 12 2zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5-4.5-.2-.2-1.2-1.6-1.2-3s.8-2.1 1-2.4c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.6 0l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4z"/></svg>';
const ICONE_MAIS = '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
/** Mostra o trecho só se o negócio tem a variável (ver preencher em modelos.ts). */
const se = (v: string, html: string) => `{{#${v}}}${html}{{/${v}}}`;
/** Texto que cita o WhatsApp só quando há número; senão usa a alternativa neutra. */
const zap = (com: string, sem: string) => `{{#whatsapp_link}}${com}{{/whatsapp_link}}{{^whatsapp_link}}${sem}{{/whatsapp_link}}`;
const nao = (v: string, html: string) => `{{^${v}}}${html}{{/${v}}}`;
const botaoWa = (texto: string, classe = "nv-btn", extra = "") => se("whatsapp_link", `<a class="${classe}" href="${WA_HREF}" target="_blank" rel="noopener"${extra}>${ICONE_WA}${texto}</a>`);
const unsplash = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=65&auto=format&fit=crop`;
/**
 * Foto do Unsplash em 3 larguras, preguiçosa fora do topo, com alt sempre "imagem ilustrativa".
 * `data-foto`: o BASE_JS remove a imagem se ela falhar, e a arte de reserva atrás aparece.
 */
const img = (id: string, alt: string, sizes: string, topo = false) =>
  `<img src="${unsplash(id, 900)}" srcset="${[480, 900, 1400].map((w) => `${unsplash(id, w)} ${w}w`).join(", ")}" sizes="${sizes}" alt="${alt}, imagem ilustrativa" ${topo ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-foto>`;
/** Foto do topo: a variável {{foto}} (foto real do negócio) vence; sem ela entra a do Unsplash. */
const fotoTopo = (id: string, alt: string, sizes: string) =>
  se("foto", '<img src="{{foto}}" alt="Foto de {{nome}}" fetchpriority="high" decoding="async" data-foto>') + nao("foto", img(id, alt, sizes, true));
/** Moldura de foto: arte SVG/CSS de reserva atrás, foto por cima, legenda "Imagem ilustrativa" só quando é a do Unsplash. */
const moldura = (classe: string, interior: string, reserva = "", legenda = true) =>
  `<figure class="nv-foto ${classe}" data-r="foto">${reserva}${interior}${legenda ? nao("foto", "<figcaption>Imagem ilustrativa</figcaption>") : ""}</figure>`;
const ESTRELAS = '<span class="nv-estrelas" role="img" aria-label="Nota {{nota}} de 5">★★★★★</span>';

/** Bloco fixo: reset, botões, nav, chip, hero, faixa, seções, cards, passos, números, FAQ, CTA final, rodapé, barra e movimento. */
const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0}
.nv{--esp:clamp(64px,9vw,120px);--ease:cubic-bezier(.2,.7,.2,1);background:var(--fundo);color:var(--texto);font:400 18px/1.6 var(--fonte-texto);overflow-wrap:break-word;overflow-x:clip}
.nv :where(h1,h2,h3,p,figure,ul){margin:0;padding:0}
.nv h1,.nv h2,.nv h3{font-family:var(--fonte-titulo);text-wrap:balance}
.nv a{color:inherit}
.nv svg{flex:none}
.nv .ic{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.nv-c{max-width:1120px;margin:0 auto;padding:0 24px}
.nv .nv-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:56px;padding:14px 28px;border-radius:var(--raio-btn);font:700 17px/1 var(--fonte-texto);text-decoration:none;background:var(--cor);color:var(--cor-texto);box-shadow:0 10px 30px -10px var(--cor);transition:transform .25s var(--ease),box-shadow .25s var(--ease),filter .2s}
.nv-btn:active{transform:none}
.nv .nv-btn.vazio{background:transparent;color:var(--texto);box-shadow:inset 0 0 0 1.5px var(--linha)}
.nv :is(a,button,summary):focus-visible{outline:3px solid var(--cor-chip);outline-offset:3px}
.nv-nav{position:sticky;top:0;z-index:30;display:grid;grid-template-columns:1fr auto;align-items:center;gap:16px;padding:12px 24px;transition:background .3s,box-shadow .3s}
.rolou .nv-nav{background:var(--nav);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 1px 0 var(--linha)}
.nv-marca{display:flex;align-items:center;gap:10px;font:700 18px/1.1 var(--fonte-titulo);text-decoration:none}
.nv-links{display:none}
.nv-nav .nv-btn{min-height:46px;padding:10px 20px;font-size:15px;white-space:nowrap}
.nv-marca{min-width:0;overflow-wrap:anywhere}
@media(max-width:859px){.nv-nav{gap:10px;padding:10px 16px}.nv-nav .nv-btn{padding:10px 14px;font-size:14px;gap:8px}.nv-nav .nv-btn svg{width:18px;height:18px}.nv-marca{font-size:16px}}
.nv-chip{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:18px;font:700 12px/1 var(--fonte-texto);letter-spacing:.14em;text-transform:uppercase;color:var(--cor-chip);background:color-mix(in srgb,var(--cor-chip) 14%,transparent)}
.nv-chip i{width:8px;height:8px;border-radius:50%;background:var(--cor-chip);animation:nv-pulso 2.2s infinite}
.nv-hero{padding:clamp(28px,6vw,80px) 0 var(--esp)}
.nv-hero-grade{display:grid;gap:44px;align-items:center}
.nv-hero h1{font-size:clamp(46px,9vw,104px);line-height:.98;letter-spacing:-.025em;margin:22px 0 20px}
.nv-lead{font-size:clamp(18px,2vw,21px);color:var(--mudo);max-width:46ch}
.nv-acoes{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.nv-prova{display:flex;align-items:center;gap:14px;margin-top:32px;font-size:15px;color:var(--mudo)}
.nv-prova strong{font:400 34px/1 var(--fonte-titulo);color:var(--texto)}
.nv-estrelas{color:#f5a524;letter-spacing:.12em;font-size:18px}
.nv-arte{position:relative;display:grid;place-items:center}
.nv-foto{position:relative;display:block;margin:0;overflow:hidden;border-radius:var(--raio);background:var(--escura);isolation:isolate}
.nv-foto>svg,.nv-foto>.nv-reserva{position:absolute;inset:0;width:100%;height:100%}
.nv-foto>img{position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:cover;transition:transform 1.2s var(--ease)}
.nv-foto figcaption{position:absolute;z-index:3;left:12px;bottom:12px;padding:7px 12px;border-radius:99px;background:var(--nav);color:var(--texto);font:600 12px/1 var(--fonte-texto);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.nv-foto.topo{width:min(100%,460px);aspect-ratio:4/5;box-shadow:0 40px 80px -40px var(--sombra)}
.nv-foto.topo figcaption{top:12px;bottom:auto}
.nv-faixa{overflow:hidden;padding:22px 0;border-block:1px solid var(--linha);background:var(--fundo2)}
.nv-trilho{display:flex;width:max-content;animation:nv-desliza var(--vel,40s) linear infinite}
.nv-trilho>span{display:flex}
.nv-trilho>span>span{display:inline-flex;align-items:center;gap:28px;padding-right:28px;font:700 clamp(22px,2.8vw,34px)/1 var(--fonte-titulo);letter-spacing:-.02em;white-space:nowrap}
.nv-trilho>span>span::after{content:"";width:11px;height:11px;border-radius:50%;background:var(--cor-chip)}
.nv-sec{padding:var(--esp) 0}
.nv-sec.alt{background:var(--fundo2)}
.nv-topo-sec{margin-bottom:48px}
.nv-h2{font-size:clamp(34px,5.6vw,62px);line-height:1.04;letter-spacing:-.02em;margin:16px 0 14px}
.nv-apoio{color:var(--mudo);max-width:56ch;font-size:19px}
.nv-cards{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))}
.nv-card{position:relative;overflow:hidden;background:var(--card);border:1px solid var(--linha);border-radius:var(--raio);padding:30px 28px;transition:transform .35s var(--ease),border-color .3s,box-shadow .35s}
.nv-card::before{content:"";position:absolute;z-index:3;inset:0 0 auto;height:3px;background:var(--cor-chip);transform:scaleX(0);transform-origin:left;transition:transform .45s var(--ease)}
.nv-card .num{display:block;font:700 12px/1 var(--fonte-texto);letter-spacing:.18em;color:var(--cor-chip);margin-bottom:18px}
.nv-card .ic{display:block;width:36px;height:36px;color:var(--cor-chip);margin-bottom:18px;transition:transform .45s var(--ease)}
.nv-card h3{font-size:clamp(24px,2.6vw,30px);line-height:1.1;margin-bottom:10px}
.nv-card p{color:var(--mudo);font-size:16px}
.nv-passos{counter-reset:p;display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}
.nv-passo{counter-increment:p;padding:28px;border:1px solid var(--linha);border-radius:var(--raio);background:var(--card);transition:transform .35s var(--ease),border-color .3s}
.nv-passo::before{content:"0" counter(p);display:block;font:400 clamp(46px,5vw,64px)/1 var(--fonte-titulo);color:var(--cor-chip);margin-bottom:14px;transition:transform .4s var(--ease);transform-origin:left}
.nv-passo h3{font-size:22px;margin-bottom:6px}
.nv-passo p{color:var(--mudo);font-size:16px}
.nv-nums{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
.nv-num{padding:34px 30px;border-radius:var(--raio);background:var(--escura);color:var(--sobre-escura);transition:transform .35s var(--ease)}
.nv-num b{display:block;font:400 clamp(58px,9vw,96px)/1 var(--fonte-titulo);color:var(--destaque)}
.nv-num span{opacity:.78;font-size:16px}
.nv-faq{display:grid;gap:10px;max-width:820px;interpolate-size:allow-keywords}
.nv-faq details{border:1px solid var(--linha);border-radius:var(--raio);background:var(--card);transition:border-color .3s}
.nv-faq details[open]{border-color:var(--cor-chip)}
.nv-faq summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:22px 24px;font:700 18px/1.3 var(--fonte-texto);cursor:pointer;list-style:none}
.nv-faq summary::-webkit-details-marker{display:none}
.nv-faq summary svg{color:var(--cor-chip);transition:transform .3s var(--ease)}
.nv-faq details[open] summary svg{transform:rotate(45deg)}
.nv-faq p{padding:0 24px 22px;color:var(--mudo);font-size:17px}
.nv-faq details::details-content{block-size:0;opacity:0;overflow:clip;transition:block-size .4s var(--ease),opacity .3s ease,content-visibility .4s allow-discrete}
.nv-faq details[open]::details-content{block-size:auto;opacity:1}
@starting-style{.nv-faq details[open]::details-content{block-size:0;opacity:0}}
.nv-final{padding:0 24px var(--esp)}
.nv-final-caixa{position:relative;overflow:hidden;max-width:1120px;margin:0 auto;padding:clamp(40px,7vw,88px);border-radius:calc(var(--raio)*1.6);background:var(--escura);color:var(--sobre-escura)}
.nv-final-caixa::after{content:"";position:absolute;right:-12%;top:-40%;width:60%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,var(--destaque),transparent 65%);opacity:.18;pointer-events:none}
.nv-final-caixa>*{position:relative;z-index:1}
.nv-final .nv-h2{max-width:16ch}
.nv-final .nv-apoio{color:inherit;opacity:.82}
.nv-final .nv-btn{margin-top:30px;background:var(--destaque);color:var(--escura);box-shadow:none}
.nv-info{display:grid;gap:28px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));margin-top:48px;padding-top:32px;border-top:1px solid color-mix(in srgb,var(--sobre-escura) 22%,transparent)}
.nv-info h3{font:700 12px/1 var(--fonte-texto);letter-spacing:.16em;text-transform:uppercase;opacity:.7;margin-bottom:8px}
.nv-info p{font-size:18px}
.nv-info a{text-decoration-color:var(--destaque);text-underline-offset:4px}
.nv-rodape{padding:28px 0 104px;color:var(--mudo);font-size:14px;border-top:1px solid var(--linha)}
.nv-barra{position:fixed;left:0;right:0;bottom:0;z-index:40;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:var(--nav);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 -8px 30px rgba(0,0,0,.2);animation:nv-entra linear both;animation-timeline:scroll();animation-range:60vh 90vh}
.nv-barra .nv-btn{display:flex;width:100%}
.js [data-r]{opacity:0;transform:translateY(28px);transition:opacity .8s var(--ease) var(--d,0ms),transform .9s var(--ease) var(--d,0ms)}
.js [data-r=esq]{transform:translateX(-40px)}
.js [data-r=dir]{transform:translateX(40px)}
.js [data-r=zoom]{transform:scale(.94)}
.js [data-r=foto]{opacity:1;transform:none;clip-path:inset(12% 12% 12% 12% round 32px);transition:clip-path 1.2s var(--ease) var(--d,0ms)}
.js [data-r].in{opacity:1;transform:none}
.js [data-r=foto].in{clip-path:inset(0 0 0 0 round 0)}
@keyframes nv-desliza{to{transform:translateX(-50%)}}
@keyframes nv-flutua{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes nv-pulso{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--cor-chip) 60%,transparent)}70%{box-shadow:0 0 0 10px transparent}100%{box-shadow:0 0 0 0 transparent}}
@keyframes nv-entra{from{transform:translateY(120%);visibility:hidden}to{transform:none;visibility:visible}}
@keyframes nv-gira{to{transform:rotate(360deg)}}
@media(hover:hover){
.nv-foto:hover>img{transform:scale(1.06)}
.nv .nv-btn:hover{transform:translateY(-2px);box-shadow:0 18px 38px -12px var(--cor);filter:brightness(1.07)}
.nv .nv-btn.vazio:hover{box-shadow:inset 0 0 0 1.5px var(--cor-chip);color:var(--cor-chip);filter:none}
.nv-card:hover{transform:translateY(-6px);border-color:var(--cor-chip);box-shadow:0 26px 50px -26px var(--sombra)}
.nv-card:hover::before{transform:none}
.nv-card:hover .ic{transform:scale(1.15) rotate(-6deg)}
.nv-passo:hover{transform:translateY(-4px);border-color:var(--cor-chip)}
.nv-passo:hover::before{transform:scale(1.12)}
.nv-num:hover{transform:translateY(-4px)}
.nv-faq details:hover{border-color:var(--cor-chip)}
.nv-faixa:hover .nv-trilho{animation-play-state:paused}
}
@supports (animation-timeline:view()){
.nv-arte>.nv-foto{animation:nv-deriva linear both;animation-timeline:view()}
}
@keyframes nv-deriva{from{transform:translateY(-6%)}to{transform:translateY(6%)}}
@media(min-width:860px){
.nv-nav{grid-template-columns:1fr auto auto;gap:36px;padding:14px max(24px,calc((100vw - 1120px)/2 + 24px))}
.nv-links{display:flex;gap:28px;font-size:15px;font-weight:600}
.nv-links a{text-decoration:none;opacity:.72;transition:opacity .2s,color .2s}
.nv-links a:hover{opacity:1;color:var(--cor-chip)}
.nv-hero-grade{grid-template-columns:1.1fr .9fr}
}
@media(min-width:1024px){.nv-barra{display:none}.nv-rodape{padding-bottom:28px}}
@media(prefers-reduced-motion:reduce){
html{scroll-behavior:auto}
.js [data-r]{opacity:1;transform:none;clip-path:none;transition:none}
.nv-faq details::details-content,.nv-faq summary svg{transition:none}
.nv *,.nv *::before,.nv *::after{animation:none!important}
}
`;

/** Entrada ao rolar, contador, nav com vidro e abas. Sem dependência. */
const BASE_JS = `(()=>{const d=document,h=d.documentElement,calmo=matchMedia("(prefers-reduced-motion: reduce)").matches;
if("IntersectionObserver" in window){const io=new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;const el=e.target;el.classList.add("in");io.unobserve(el);
const alvo=parseFloat(el.dataset.conta);if(isNaN(alvo)||calmo)continue;const casas=(el.dataset.conta.split(".")[1]||"").length,t0=performance.now();
const passo=t=>{const p=Math.min(1,(t-t0)/1400),v=alvo*(1-Math.pow(1-p,3));el.textContent=v.toLocaleString("pt-BR",{minimumFractionDigits:casas,maximumFractionDigits:casas});if(p<1)requestAnimationFrame(passo)};requestAnimationFrame(passo)}},{rootMargin:"0px 0px -8% 0px",threshold:.12});
d.querySelectorAll("[data-r],[data-conta]").forEach(el=>io.observe(el))}
d.querySelectorAll("img[data-foto]").forEach(i=>{i.addEventListener("error",()=>i.remove());if(i.complete&&i.currentSrc&&i.naturalWidth===0)i.remove()});
const menu=()=>h.classList.toggle("rolou",scrollY>40);addEventListener("scroll",menu,{passive:true});menu();
d.querySelectorAll("[data-abas]").forEach(g=>{const bs=[...g.querySelectorAll("[data-aba]")],ps=[...g.querySelectorAll("[data-painel]")];
const ir=i=>{bs.forEach((b,k)=>{b.setAttribute("aria-selected",String(k===i));b.tabIndex=k===i?0:-1});ps.forEach((p,k)=>{p.hidden=k!==i})};
bs.forEach((b,i)=>{b.addEventListener("click",()=>ir(i));b.addEventListener("keydown",e=>{const n=e.key==="ArrowRight"?(i+1)%bs.length:e.key==="ArrowLeft"?(i-1+bs.length)%bs.length:e.key==="Home"?0:e.key==="End"?bs.length-1:-1;if(n<0)return;e.preventDefault();ir(n);bs[n].focus()})});ir(0)});
})()`;

const faixa = (itens: string[]) => {
  const grupo = `<span>${itens.map((i) => `<span>${i}</span>`).join("")}</span>`;
  return `<div class="nv-faixa" aria-hidden="true"><div class="nv-trilho">${grupo}${grupo}</div></div>`;
};

const faq = (itens: Link[]) =>
  `<div class="nv-faq">${itens.map(([p, r], i) => `<details${i ? "" : " open"} data-r style="--d:${i * 70}ms"><summary>${p}${ICONE_MAIS}</summary><p>${r}</p></details>`).join("")}</div>`;

const topoSecao = (chip: string, titulo: string, apoio: string) =>
  `<div class="nv-topo-sec"><span class="nv-chip" data-r>${chip}</span><h2 class="nv-h2" data-r style="--d:60ms">${titulo}</h2><p class="nv-apoio" data-r style="--d:120ms">${apoio}</p></div>`;

const cartoes = (itens: { icone?: string; titulo: string; texto: string }[]) =>
  `<div class="nv-cards">${itens.map((c, i) => `<article class="nv-card" data-r style="--d:${i * 80}ms">${c.icone ? `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${c.icone}</svg>` : `<span class="num">0${i + 1}</span>`}<h3>${c.titulo}</h3><p>${c.texto}</p></article>`).join("")}</div>`;

const passos = (itens: Link[]) =>
  `<div class="nv-passos">${itens.map(([t, p], i) => `<div class="nv-passo" data-r style="--d:${i * 80}ms"><h3>${t}</h3><p>${p}</p></div>`).join("")}</div>`;

/** Só entra dentro de se("nota", ...): o bloco não pode repetir o mesmo nome aninhado. */
const numeros = `<div class="nv-nums"><div class="nv-num" data-r><b data-conta="{{nota_numero}}">{{nota}}</b><span>nota no Google</span></div>${se("avaliacoes", '<div class="nv-num" data-r style="--d:80ms"><b data-conta="{{avaliacoes}}">{{avaliacoes}}</b><span>avaliações de clientes</span></div>')}</div>`;

const final = (titulo: string, texto: string, cta: string) =>
  `<section class="nv-final" id="contato"><div class="nv-final-caixa" data-r="zoom"><h2 class="nv-h2">${titulo}</h2><p class="nv-apoio">${texto}</p>${botaoWa(cta)}<div class="nv-info">${se("endereco", `<div><h3>Endereço</h3><p>{{endereco}}</p>${se("maps_link", '<p><a href="{{maps_link}}" target="_blank" rel="noopener">Abrir no mapa</a></p>')}</div>`)}${se("tel_link", '<div><h3>Telefone</h3><p><a href="{{tel_link}}">{{telefone}}</a></p></div>')}${se("whatsapp_link", `<div><h3>WhatsApp</h3><p><a href="${WA_HREF}" target="_blank" rel="noopener">Chamar agora</a></p></div>`)}</div></div></section>`;

const ldJson = (tipo: string) =>
  `<script type="application/ld+json">{"@context":"https://schema.org","@type":"${tipo}","name":"{{nome}}"{{#telefone}},"telephone":"{{telefone}}"{{/telefone}},"address":{"@type":"PostalAddress"{{#endereco}},"streetAddress":"{{endereco}}"{{/endereco}}{{#cidade}},"addressLocality":"{{cidade}}"{{/cidade}},"addressCountry":"BR"}{{#nota}}{{#avaliacoes}},"aggregateRating":{"@type":"AggregateRating","ratingValue":"{{nota_numero}}","reviewCount":"{{avaliacoes}}"}{{/avaliacoes}}{{/nota}}}</script>`;

type Nicho = {
  schema: string;
  fontes: string;
  tema: string;
  css: string;
  marca: string;
  links: Link[];
  cta: string;
  topo: string;
  corpo: string;
  rodape?: string;
};

function pagina(n: Nicho): string {
  const nav = `<nav class="nv-nav" aria-label="Seções"><a class="nv-marca" href="#topo">${n.marca}</a><div class="nv-links">${n.links.map(([h, r]) => `<a href="${h}">${r}</a>`).join("")}</div>${botaoWa(`<span>${n.cta}</span>`)}</nav>`;
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{nome}} | {{cidade}}</title>
<meta name="description" content="{{categoria}} em {{cidade}}.{{#nota}} Nota {{nota}} no Google.{{/nota}}">
<script>if("IntersectionObserver"in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("js")</script>
<style>${n.fontes}
.nv{${n.tema}}${BASE_CSS}${n.css}</style>
</head>
<body>
<div class="nv">${ldJson(n.schema)}${nav}<header class="nv-hero" id="topo">${n.topo}</header>
<main>${n.corpo}</main>
<footer class="nv-rodape"><div class="nv-c">${n.rodape ?? "{{nome}} · {{categoria}} em {{cidade}} · {{ano}}"}</div></footer>
${se("whatsapp_link", `<div class="nv-barra"><a class="nv-btn" href="${WA_HREF}" target="_blank" rel="noopener">${ICONE_WA}${n.cta}</a></div>`)}</div>
<script>${BASE_JS}</script>
</body>
</html>
`;
}

const hero = (chip: string, h1: string, lead: string, ctaPrincipal: string, ctaSecundario: Link, arte: string) =>
  `<div class="nv-c nv-hero-grade"><div><span class="nv-chip" data-r><i></i>${chip}</span><h1 data-r style="--d:60ms">${h1}</h1><p class="nv-lead" data-r style="--d:120ms">${lead}</p><div class="nv-acoes" data-r style="--d:200ms">${botaoWa(ctaPrincipal)}<a class="nv-btn vazio" href="${ctaSecundario[0]}">${ctaSecundario[1]}</a></div>${se("nota", `<div class="nv-prova" data-r style="--d:280ms">${ESTRELAS}<span><strong data-conta="{{nota_numero}}">{{nota}}</strong>${se("avaliacoes", " · {{avaliacoes}} avaliações no Google")}</span></div>`)}</div><div class="nv-arte" data-r="zoom" style="--d:160ms">${arte}</div></div>`;

const secao = (id: string, alt: boolean, chip: string, titulo: string, apoio: string, conteudo: string) =>
  `<section class="nv-sec${alt ? " alt" : ""}" id="${id}"><div class="nv-c">${topoSecao(chip, titulo, apoio)}${conteudo}</div></section>`;

/* ───────────── Tatuagem ───────────── */

const TATUAGEM = pagina({
  schema: "TattooParlor",
  fontes: `@font-face{font-family:"Serif";src:url("/modelos/editorial/instrument-serif.woff2") format("woff2");font-display:swap}
@font-face{font-family:"Sans";src:url("/modelos/editorial/inter-tight.woff2") format("woff2");font-weight:100 900;font-display:swap}`,
  tema: `--fonte-titulo:"Serif",Georgia,serif;--fonte-texto:"Sans",system-ui,sans-serif;--fundo:#0e0e0e;--fundo2:#141414;--card:#171717;--texto:#efeae0;--mudo:#a39e92;--linha:#2a2a2a;--cor:#d6342b;--cor-texto:#fff;--cor-chip:#e8473d;--escura:#1b0f0e;--sobre-escura:#efeae0;--destaque:#d6342b;--nav:rgba(14,14,14,.88);--sombra:rgba(214,52,43,.45);--raio:4px;--raio-btn:2px`,
  css: `.nv-hero h1{font-weight:400;max-width:11ch}
.nv-h2,.nv-card h3,.nv-passo h3{font-weight:400}
.nv-card h3{font-size:clamp(28px,3vw,34px)}
.nv-card{background:linear-gradient(180deg,#191919,#131313)}
.nv-btn{letter-spacing:.04em}
.tt-roda{width:min(100%,440px);aspect-ratio:1;color:var(--cor-chip)}
.tt-roda .a{transform-origin:200px 200px;animation:nv-gira 70s linear infinite}
.tt-roda .b{transform-origin:200px 200px;animation:nv-gira 46s linear infinite reverse}
.tt-roda text{fill:var(--texto);font:400 120px/1 var(--fonte-titulo)}
.tt-banda{aspect-ratio:21/9;margin-bottom:16px}
.tt-banda::after{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(90deg,rgba(14,14,14,.82),rgba(14,14,14,.1) 70%)}
.tt-frase{position:absolute;z-index:3;left:clamp(20px,4vw,48px);bottom:clamp(18px,3vw,36px);max-width:14ch;font:400 clamp(30px,5vw,56px)/1 var(--fonte-titulo)}
@media(max-width:700px){.tt-banda{aspect-ratio:4/3}}
.tt-selo{z-index:3;position:absolute;right:2%;bottom:6%;padding:12px 16px;background:var(--cor);color:#fff;font:700 12px/1.3 var(--fonte-texto);letter-spacing:.16em;text-transform:uppercase;animation:nv-flutua 5s ease-in-out infinite}`,
  marca: "{{nome}}",
  links: [["#estilos", "Estilos"], ["#processo", "Como funciona"], ["#duvidas", "Dúvidas"], ["#contato", "Contato"]],
  cta: "Pedir orçamento",
  topo: hero(
    "{{categoria}} · {{cidade}}",
    "Arte que fica na pele.",
    "Projeto feito com você, do traço à cicatrização. Material descartável, ambiente esterilizado e um desenho que só existe em você.",
    "Pedir orçamento no WhatsApp",
    ["#processo", "Como funciona"],
    moldura("topo", fotoTopo("1745777723328-6228e34ed2aa", "Tatuador trabalhando em um cliente em estúdio", "(min-width:860px) 460px, 100vw"), '<svg class="tt-roda" viewBox="0 0 400 400" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="200" cy="200" r="190" stroke-opacity=".35"/><g class="a"><circle cx="200" cy="200" r="160" stroke-dasharray="2 12" stroke-width="3" stroke-linecap="round"/><path d="M200 36v26M200 338v26M36 200h26M338 200h26" stroke-width="2"/></g><g class="b"><circle cx="200" cy="200" r="128" stroke-opacity=".55" stroke-dasharray="40 10 4 10"/><path d="M200 72l10 24-10 24-10-24zM200 280l10 24-10 24-10-24z" fill="currentColor" stroke="none"/></g><circle cx="200" cy="200" r="92" stroke-opacity=".5"/></g><text x="200" y="236" text-anchor="middle">{{iniciais}}</text></svg>') +
    '<span class="tt-selo">Hora marcada<br>Sem fila</span>'
  ),
  corpo:
    faixa(["Fineline", "Realismo", "Blackwork", "Old school", "Cobertura", "Autoral", "Retoque"]) +
    secao("estilos", false, "Estilos", "Conte a ideia. O estilo vem junto.", "O artista indica o estilo que melhor carrega o desenho no tempo e no seu tom de pele.", cartoes([
      { titulo: "Fineline", texto: "Traço fino, detalhe e delicadeza." },
      { titulo: "Realismo", texto: "Sombra, volume e retrato." },
      { titulo: "Blackwork", texto: "Contraste forte, preto sólido." },
      { titulo: "Old school", texto: "Contorno marcado e cor chapada." },
      { titulo: "Cobertura", texto: "Reforma e cobertura de tatuagens antigas." },
      { titulo: "Autoral", texto: "Desenho criado do zero para você." },
    ])) +
    secao("processo", true, "Como funciona", "Sem pressa e sem surpresa no dia.", "Você sabe em que etapa está, do primeiro contato à cicatrização.", moldura("tt-banda", img("1537209383625-19584677a4d3", "Mão desenhando um projeto de tatuagem no papel", "(min-width:1120px) 1072px, 100vw") + '<div class="tt-frase">Do traço à pele.</div>', "", false) + passos([
      ["Conversa", `Você manda a ideia, o tamanho e o local do corpo${zap(" pelo WhatsApp", " para o estúdio")}.`],
      ["Projeto e orçamento", "O artista desenha e passa o valor antes de qualquer sinal."],
      ["Sessão", "Biossegurança completa: agulhas novas, luvas e bancada higienizada."],
      ["Cuidados", "Você sai com as instruções de cicatrização e volta para retoque, se precisar."],
    ])) +
    se("nota", secao("prova", false, "Quem já passou por aqui", "Aprovado por quem carrega a arte.", "Notas e avaliações reais do Google.", numeros)) +
    secao("duvidas", true, "Dúvidas", "O que mais perguntam antes de marcar.", zap("Não achou a sua? Pergunta no WhatsApp.", "Não achou a sua? Pergunte ao estúdio."), faq([
      ["Dói muito?", "Depende do local do corpo e da sua sensibilidade. O artista conversa antes e faz pausas quando você precisar."],
      ["Preciso levar o desenho pronto?", `Não. Mande referências${zap(" pelo WhatsApp", " ao estúdio")} e o artista cria o projeto com você.`],
      ["Como funciona o orçamento?", "Pelo tamanho, nível de detalhe e local do corpo. Você recebe o valor antes de qualquer sinal."],
      ["Qual a idade mínima?", "Atendemos maiores de 18 anos. Menores só com autorização dos responsáveis, conforme a política do estúdio."],
      ["Como cuido depois da sessão?", `Você recebe as instruções por escrito e pode tirar dúvidas${zap(" pelo WhatsApp", " com o estúdio")} durante toda a cicatrização.`],
    ])) +
    final("Vamos desenhar a sua?", "Atendimento com hora marcada. Mande a ideia e receba o orçamento sem compromisso.", "Pedir orçamento"),
  rodape: "{{nome}} · {{categoria}} em {{cidade}} · {{ano}}. Serviço para maiores de 18 anos ou com autorização dos responsáveis.",
});

/* ───────────── Imobiliária / corretor ───────────── */

const CASA = `<svg class="im-casa" viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="480" fill="#12263f"/><circle class="sol" cx="310" cy="104" r="44" fill="#b0873a"/><g fill="#1c3a5e"><rect x="26" y="236" width="92" height="244"/><rect x="292" y="196" width="84" height="284"/></g><g fill="#26496f"><rect x="40" y="256" width="14" height="14"/><rect x="66" y="256" width="14" height="14"/><rect x="40" y="288" width="14" height="14"/><rect x="66" y="288" width="14" height="14"/><rect x="310" y="220" width="14" height="14"/><rect x="336" y="220" width="14" height="14"/><rect x="310" y="252" width="14" height="14"/></g><path d="M74 296 L200 192 L326 296 V480 H74Z" fill="#f6f2ea"/><path d="M52 304 L200 180 L348 304" fill="none" stroke="#b0873a" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><rect x="170" y="384" width="60" height="96" rx="2" fill="#12263f"/><circle cx="218" cy="434" r="3" fill="#b0873a"/><rect class="luz" x="104" y="324" width="44" height="44" fill="#e4c887"/><rect class="luz" x="252" y="324" width="44" height="44" fill="#e4c887"/></svg>`;

const painelIm = (i: number, titulo: string, texto: string, itens: string[], foto: string, alt: string) =>
  `<div class="im-painel" role="tabpanel" id="im-p${i}" aria-labelledby="im-t${i}" data-painel${i ? " hidden" : " data-r"}><div class="im-txt"><h3>${titulo}</h3><p>${texto}</p><ul>${itens.map((x) => `<li>${x}</li>`).join("")}</ul></div>${moldura("im-foto", img(foto, alt, "(min-width:860px) 480px, 100vw"), "", false)}</div>`;

const IMOBILIARIA = pagina({
  schema: "RealEstateAgent",
  fontes: `@font-face{font-family:"Serif";src:url("/modelos/editorial/instrument-serif.woff2") format("woff2");font-display:swap}
@font-face{font-family:"Sans";src:url("/modelos/editorial/inter-tight.woff2") format("woff2");font-weight:100 900;font-display:swap}`,
  tema: `--fonte-titulo:"Serif",Georgia,serif;--fonte-texto:"Sans",system-ui,sans-serif;--fundo:#f6f2ea;--fundo2:#efe8da;--card:#fff;--texto:#26303d;--mudo:#5f6b7a;--linha:#ddd5c4;--cor:#12263f;--cor-texto:#fff;--cor-chip:#12263f;--ouro:#b0873a;--escura:#12263f;--sobre-escura:#f6f2ea;--destaque:#e4c887;--nav:rgba(246,242,234,.9);--sombra:rgba(18,38,63,.4);--raio:6px;--raio-btn:6px`,
  css: `.nv-hero h1{font-weight:400;color:var(--cor);font-size:clamp(44px,6.6vw,88px);max-width:14ch}
.nv-h2,.nv-card h3,.nv-passo h3{font-weight:400;color:var(--cor)}
.nv-chip{color:var(--ouro);background:color-mix(in srgb,var(--ouro) 16%,transparent)}
.nv-chip i{background:var(--ouro)}
.nv-card::before{background:var(--ouro)}
.nv-passo::before{color:var(--ouro)}
.nv-passo h3{font-size:24px}
.nv-trilho>span>span::after{background:var(--ouro)}
.nv-prova strong{color:var(--cor)}
.nv-final .nv-h2{color:var(--sobre-escura)}
.im-casa .sol{animation:nv-flutua 7s ease-in-out infinite}
.im-casa .luz{animation:im-luz 4.5s ease-in-out infinite}
.im-casa .luz:last-of-type{animation-delay:1.6s}
@keyframes im-luz{0%,100%{opacity:1}50%{opacity:.45}}
.im-badge{z-index:3;position:absolute;left:-14px;bottom:28px;z-index:2;padding:14px 18px;background:#fff;border-radius:var(--raio);box-shadow:0 20px 40px -18px var(--sombra);font-size:14px;line-height:1.3;animation:nv-flutua 6s ease-in-out infinite}
@media(max-width:859px){.im-badge{left:8px;bottom:-16px;padding:10px 14px;font-size:12px}.im-badge b{font-size:18px}}
.im-badge b{display:block;font:400 22px/1.1 var(--fonte-titulo);color:var(--cor)}
.im-abas{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:24px}
.im-abas button{font:700 16px/1 var(--fonte-texto);padding:14px 24px;border-radius:999px;border:1.5px solid var(--linha);background:var(--card);color:var(--texto);cursor:pointer;transition:background .25s,color .25s,border-color .25s,transform .25s var(--ease)}
.im-abas button[aria-selected=true]{background:var(--cor);border-color:var(--cor);color:#fff}
@media(hover:hover){.im-abas button:hover{transform:translateY(-2px);border-color:var(--cor)}}
.im-painel{display:grid;gap:28px;padding:clamp(28px,4vw,48px);border-radius:var(--raio);background:var(--card);border:1px solid var(--linha);animation:im-troca .5s var(--ease)}
.im-painel[hidden]{display:none}
@keyframes im-troca{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.im-painel h3{font-size:clamp(28px,3.4vw,40px);line-height:1.08;margin-bottom:14px;font-weight:400;color:var(--cor)}
.im-painel p{color:var(--mudo);max-width:50ch}
.im-painel ul{list-style:none;display:grid;gap:12px;margin-top:22px}
.im-foto{aspect-ratio:4/3;min-height:240px}
.nv-foto.im-topo{width:min(100%,540px);aspect-ratio:5/4}
.im-painel li{display:flex;gap:12px;align-items:baseline}
.im-painel li::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--ouro);flex:none;transform:translateY(-1px)}
@media(min-width:860px){.im-painel{grid-template-columns:1.1fr .9fr;align-items:center}}`,
  marca: '<span class="im-sel" style="display:grid;place-items:center;width:38px;height:38px;border-radius:6px;background:var(--cor);color:#fff;font:400 17px/1 var(--fonte-titulo);letter-spacing:.04em">{{iniciais}}</span>{{nome}}',
  links: [["#servicos", "Serviços"], ["#processo", "Como funciona"], ["#duvidas", "Dúvidas"], ["#contato", "Contato"]],
  cta: "Falar no WhatsApp",
  topo: hero(
    "{{categoria}} · {{cidade}}",
    "O imóvel certo, com quem conhece a cidade.",
    "Compra, venda e aluguel com acompanhamento do primeiro contato à entrega das chaves, inclusive na papelada.",
    "Falar no WhatsApp",
    ["#servicos", "O que eu faço"],
    moldura("topo im-topo", fotoTopo("1758448756207-54505680d130", "Casa moderna com grandes janelas e jardim", "(min-width:860px) 540px, 100vw"), CASA) + `<div class="im-badge" data-flutua><b>Avaliação sem compromisso</b>Mande o bairro${zap(" pelo WhatsApp", " ao corretor")}</div>`,
  ),
  corpo:
    faixa(["Comprar", "Vender", "Alugar", "Avaliação de imóvel", "Visitas agendadas", "Documentação", "{{cidade}}"]) +
    secao("servicos", false, "Serviços", "Como posso ajudar", "Cada negócio começa com uma conversa sobre o que você precisa e o quanto pode investir.",
      `<div data-abas><div class="im-abas" role="tablist" data-r><button role="tab" id="im-t0" aria-controls="im-p0" data-aba aria-selected="true">Comprar</button><button role="tab" id="im-t1" aria-controls="im-p1" data-aba aria-selected="false">Vender</button><button role="tab" id="im-t2" aria-controls="im-p2" data-aba aria-selected="false">Alugar</button></div>` +
      painelIm(0, "Encontre o imóvel que cabe na sua vida", "Busca por perfil, visitas agendadas e análise da documentação antes de você fazer proposta.", ["Filtro por bairro, tamanho e orçamento", "Visitas organizadas no seu horário", "Conferência da matrícula e das certidões"], "1751945965597-71171ec7a458", "Sala de estar clara e moderna") +
      painelIm(1, "Venda com preço justo e sem desgaste", "Avaliação de mercado, divulgação do imóvel e negociação até a escritura.", ["Avaliação com base no que a vizinhança vende", "Anúncio e atendimento aos interessados", "Acompanhamento da proposta à escritura"], "1758448756207-54505680d130", "Casa moderna com grandes janelas e jardim") +
      painelIm(2, "Aluguel seguro para os dois lados", "Para quem aluga e para quem tem imóvel para locar: contrato, garantia e vistoria.", ["Contrato claro e garantia definida", "Vistoria de entrada e de saída", "Apoio na renovação e no reajuste"], "1754613307941-029aa358987e", "Quarto claro com cortinas e janela") + "</div>") +
    secao("processo", true, "Passo a passo", "Você sabe em que etapa está o tempo todo.", "Um caminho simples, do primeiro contato às chaves.", passos([
      ["Conversa", "Entendo o que você procura ou quer vender."],
      ["Avaliação ou busca", "Preço de mercado ou imóveis que cabem no seu perfil."],
      ["Visitas e proposta", "Visitas organizadas e negociação do valor."],
      ["Documentação", "Contrato, escritura e chaves, sem dor de cabeça."],
    ])) +
    se("nota", secao("prova", false, "Quem já fechou negócio", "Confiança que aparece nas avaliações.", "Notas e avaliações reais do Google.", numeros)) +
    secao("duvidas", true, "Dúvidas", "O que mais perguntam antes de começar.", zap("Não achou a sua? Pergunta no WhatsApp.", "Não achou a sua? Pergunte ao corretor."), faq([
      ["Quanto custa a avaliação do imóvel?", `A avaliação de mercado é feita sem compromisso. Mande o bairro e algumas informações${zap(" pelo WhatsApp", " ao corretor")}.`],
      ["Quais documentos preciso para vender?", "Em geral, matrícula atualizada, documentos dos proprietários e certidões. Ajudo a levantar tudo."],
      ["Como é combinada a comissão?", "Combinamos antes de começar, por escrito, para não haver surpresa no fim."],
      ["Posso financiar o imóvel?", "Sim. Ajudo a simular e a organizar a documentação junto ao banco."],
      ["Quais regiões você atende?", "{{cidade}} e região. Se o imóvel estiver fora, me conte e vejo como ajudar."],
    ])) +
    final("Quer saber quanto vale seu imóvel?", `Mande o bairro e algumas informações${zap(" pelo WhatsApp", " ao corretor")} e receba uma avaliação sem compromisso.`, "Pedir avaliação"),
});

/* ───────────── Lava jato ───────────── */

const CARRO = `<svg class="lj-carro" viewBox="0 0 520 240" aria-hidden="true"><defs><linearGradient id="lj-c" x1="0" x2="1"><stop offset="0" stop-color="#19d3ff"/><stop offset="1" stop-color="#0a5bff"/></linearGradient><linearGradient id="lj-b" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="lj-k"><path id="lj-p" d="M24 170 L40 128 Q48 112 68 108 L150 100 Q184 56 240 52 L330 52 Q372 56 392 98 L452 108 Q490 114 494 146 L494 176 Q494 190 480 190 L38 190 Q24 190 24 176Z"/></clipPath></defs><path d="M24 170 L40 128 Q48 112 68 108 L150 100 Q184 56 240 52 L330 52 Q372 56 392 98 L452 108 Q490 114 494 146 L494 176 Q494 190 480 190 L38 190 Q24 190 24 176Z" fill="url(#lj-c)"/><path d="M166 100 Q192 66 242 64 L322 64 Q356 66 374 100Z" fill="#06142e" fill-opacity=".75"/><path d="M264 64 V100" stroke="#19d3ff" stroke-opacity=".5" stroke-width="3"/><g clip-path="url(#lj-k)"><rect class="brilho" x="-140" y="40" width="110" height="170" fill="url(#lj-b)" transform="skewX(-20)"/></g><g><circle cx="140" cy="192" r="36" fill="#06142e"/><circle cx="140" cy="192" r="17" fill="#cfe0ff"/><circle cx="392" cy="192" r="36" fill="#06142e"/><circle cx="392" cy="192" r="17" fill="#cfe0ff"/></g><rect x="470" y="124" width="22" height="12" rx="3" fill="#ffd83d"/></svg>`;

const BOLHAS = [
  [8, 22, 0, 9], [20, 14, 2, 11], [34, 28, 5, 8], [48, 12, 1, 12], [62, 24, 3, 10], [76, 16, 6, 9], [88, 30, 4, 13], [14, 10, 7, 10], [70, 12, 8, 11],
]
  .map(([l, t, a, d]) => `<i style="left:${l}%;width:${t}px;height:${t}px;animation-delay:${a}s;animation-duration:${d}s"></i>`)
  .join("");

const LAVA_JATO = pagina({
  schema: "AutoWash",
  fontes: `@font-face{font-family:"Titulo";src:url("/modelos/bento/bricolage.woff2") format("woff2");font-weight:200 800;font-display:swap}
@font-face{font-family:"Sans";src:url("/modelos/bento/inter-tight.woff2") format("woff2");font-weight:100 900;font-display:swap}`,
  tema: `--fonte-titulo:"Titulo","Sans",system-ui,sans-serif;--fonte-texto:"Sans",system-ui,sans-serif;--fundo:#06142e;--fundo2:#081b3d;--card:#0c2250;--texto:#f2f7ff;--mudo:#9fb4d6;--linha:rgba(255,255,255,.12);--cor:#ffd83d;--cor-texto:#1a1500;--cor-chip:#19d3ff;--escura:#0a5bff;--sobre-escura:#fff;--destaque:#ffd83d;--nav:rgba(6,20,46,.88);--sombra:rgba(25,211,255,.45);--raio:22px;--raio-btn:14px`,
  css: `.nv-hero h1{font-weight:800;font-size:clamp(44px,7.2vw,92px);max-width:17ch}
.nv-hero h1 em{font-style:normal;color:var(--cor-chip)}
.nv-h2,.nv-card h3,.nv-passo h3{font-weight:800}
.nv-passo::before,.nv-num b{font-weight:800}
.nv .nv-btn.vazio{background:rgba(255,255,255,.08)}
.nv-final .nv-btn{border-radius:var(--raio-btn)}
.nv-foto.lj-foto{width:min(100%,540px);aspect-ratio:5/4}
.lj-cena{position:absolute;inset:0;display:grid;place-items:center}
.lj-cena::before{content:"";position:absolute;inset:6% 6% 12%;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--cor-chip),#0a5bff 60%,transparent 62%);opacity:.5;filter:blur(2px);animation:nv-flutua 7s ease-in-out infinite}
.lj-carro{position:relative;width:100%;filter:drop-shadow(0 24px 30px rgba(0,0,0,.4))}
.lj-carro .brilho{animation:lj-passa 4.2s ease-in-out infinite}
@keyframes lj-passa{0%,35%{transform:translateX(0) skewX(-20deg)}100%{transform:translateX(760px) skewX(-20deg)}}
.lj-bolhas{z-index:2;position:absolute;inset:0;overflow:hidden;pointer-events:none}
.lj-bolhas i{position:absolute;bottom:-40px;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(255,255,255,.1);animation:lj-sobe linear infinite}
@keyframes lj-sobe{from{transform:translateY(0) scale(.8);opacity:0}15%{opacity:1}to{transform:translateY(-520px) scale(1.1);opacity:0}}
.lj-pacote{display:flex;flex-direction:column;gap:12px}
.lj-pacote .nv-foto{margin:-30px -28px 10px;border-radius:0;aspect-ratio:16/10}
.lj-pacote .sel{font:700 12px/1 var(--fonte-texto);letter-spacing:.14em;text-transform:uppercase;color:var(--cor)}
.lj-pacote ul{list-style:none;display:grid;gap:10px;margin:6px 0 14px;font-size:16px;color:#cfe0ff}
.lj-pacote li::before{content:"✓";color:var(--cor-chip);font-weight:800;margin-right:10px}
.lj-pacote .nv-btn{margin-top:auto;width:100%;min-height:50px;box-shadow:none;background:rgba(255,255,255,.1);color:var(--texto)}
@media(hover:hover){.lj-pacote .nv-btn:hover{background:rgba(255,255,255,.2);box-shadow:none}.lj-extras span:hover{transform:translateY(-3px);background:rgba(25,211,255,.14);border-color:var(--cor-chip)}}
.lj-pacote.top{background:linear-gradient(160deg,#0a5bff,#0a3fb8);border-color:var(--cor-chip)}
.lj-pacote.top li::before{color:var(--cor)}
.lj-pacote.top .nv-btn{background:var(--cor);color:var(--cor-texto)}
.lj-pacote.top::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.22) 50%,transparent 65%);transform:translateX(-120%);animation:lj-reflexo 5s ease-in-out infinite;pointer-events:none}
@keyframes lj-reflexo{0%,55%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
.lj-extras{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px}
.lj-extras span{padding:12px 18px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid var(--linha);font-size:15px;transition:transform .25s var(--ease),background .25s,border-color .25s}
`,
  marca: "{{nome}}",
  links: [["#servicos", "Serviços"], ["#processo", "Como funciona"], ["#duvidas", "Dúvidas"], ["#contato", "Contato"]],
  cta: "Agendar lavagem",
  topo: hero(
    "{{categoria}} · {{cidade}}",
    "Seu carro <em>de cara nova</em> sem perder o dia.",
    "Lavagem, higienização e polimento com produto de qualidade e cuidado com a pintura. Chame, combine o horário e deixe com a gente.",
    "Agendar no WhatsApp",
    ["#servicos", "Ver serviços"],
    moldura("topo lj-foto", fotoTopo("1762933855598-273a51b47649", "Carro coberto de espuma em um box de lavagem", "(min-width:860px) 540px, 100vw") + `<div class="lj-bolhas">${BOLHAS}</div>`, `<div class="lj-cena">${CARRO}</div>`),
  ),
  corpo:
    faixa(["Lavagem simples", "Lavagem completa", "Polimento", "Higienização", "Vitrificação", "Cristalização de vidros", "Motor", "Motos"]) +
    secao("servicos", false, "Serviços", "Escolha o serviço", `Valores variam com o porte do veículo. Mande o modelo${zap(" pelo WhatsApp", " ao lava jato")} e receba o preço na hora.`,
      `<div class="nv-cards">` +
      [
        ["", "Rápida", "Lavagem simples", ["Lavagem externa", "Aspiração interna", "Pretinho nos pneus"], "1750492786588-fa447659b42b", "Pessoa lavando um carro esportivo com espuma"],
        ["top", "Mais pedida", "Lavagem completa", ["Externa e interna", "Limpeza de painel e portas", "Cera protetora", "Vidros por dentro e por fora"], "1781890424630-ea9e1f931f08", "Carro cinza coberto de espuma"],
        ["", "Cuidado total", "Polimento e higienização", ["Polimento da pintura", "Higienização de bancos e teto", "Hidratação de plásticos e couro"], "1761934657948-708146148588", "Pano de microfibra sobre o capô de um carro preto"],
      ]
        .map(([c, sel, t, itens, foto, alt], i) => `<article class="nv-card lj-pacote ${c}" data-r style="--d:${i * 80}ms">${moldura("", img(foto as string, alt as string, "(min-width:860px) 360px, 100vw"), "", false)}<span class="sel">${sel}</span><h3>${t}</h3><ul>${(itens as string[]).map((x) => `<li>${x}</li>`).join("")}</ul>${botaoWa("Pedir preço")}</article>`)
        .join("") +
      `</div><div class="lj-extras" data-r><span>Motor</span><span>Lavagem de motos</span><span>Vitrificação</span><span>Cristalização de vidros</span><span>Odorização</span></div>`) +
    secao("processo", true, "Como funciona", zap("Do WhatsApp ao carro brilhando.", "Do pedido ao carro brilhando."), "Sem fila e sem surpresa no preço.", passos([
      ["Mande o modelo", `${zap("Chame no WhatsApp", "Fale com o lava jato")} com o modelo do carro e o serviço que você quer.`],
      ["Combine o horário", "Você recebe o preço e escolhe o horário que cabe na sua rotina."],
      ["Deixe com a gente", "Lavagem com produto próprio para automotivo, sem agredir a pintura."],
      ["Retire e rode", "Você confere o resultado e leva o carro pronto."],
    ])) +
    se("nota", secao("prova", false, "Quem leva o carro, volta", "A nota fala por nós.", "Notas e avaliações reais do Google.", numeros)) +
    secao("duvidas", true, "Dúvidas", "O que mais perguntam antes de agendar.", zap("Não achou a sua? Pergunta no WhatsApp.", "Não achou a sua? Pergunte à equipe."), faq([
      ["Preciso agendar?", `Pode vir direto, mas agendar${zap(" pelo WhatsApp", " antes")} evita espera e garante o horário.`],
      ["Quanto tempo demora?", "Depende do serviço e do tamanho do carro. Informamos o prazo na hora de agendar."],
      ["O preço muda conforme o carro?", "Sim, varia com o porte: hatch, sedan, SUV, pickup ou moto. Mande o modelo e passamos o valor."],
      ["Vocês usam produto que não estraga a pintura?", "Usamos produtos próprios para automotivo, escolhidos para proteger a pintura e os plásticos."],
      ["Como pago?", `Combine a forma de pagamento${zap(" pelo WhatsApp", " com a equipe")} no momento do agendamento.`],
    ])) +
    final("Bora deixar seu carro brilhando?", `Atendimento por ordem de chegada ou com horário marcado${zap(" pelo WhatsApp", " com a equipe")}.`, "Agendar lavagem"),
});

/* ───────────── Pet shop (baseado nas referências Dribbble: hero centralizado alegre, paleta violeta/pêssego/índigo, bento 2×2 pastel e passos em escada) ───────────── */

const ARTE_PET = `<svg class="pt-arte" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="500" fill="#221956"/><circle cx="315" cy="96" r="110" fill="#5b38b5" opacity=".55"/><circle cx="80" cy="410" r="120" fill="#ffbe5c" opacity=".22"/><circle cx="200" cy="250" r="142" fill="none" stroke="#fcf9f6" stroke-opacity=".2" stroke-width="2" stroke-dasharray="6 10"/><text x="200" y="274" text-anchor="middle" fill="#fcf9f6" fill-opacity=".92" font-family="Titulo,sans-serif" font-weight="800" font-size="96">{{iniciais}}</text></svg>`;

const SETA_NE = '<span class="pt-seta" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg></span>';

const PET_SHOP = pagina({
  schema: "PetStore",
  fontes: `@font-face{font-family:"Titulo";src:url("/modelos/bento/bricolage.woff2") format("woff2");font-weight:200 800;font-display:swap}
@font-face{font-family:"Sans";src:url("/modelos/bento/inter-tight.woff2") format("woff2");font-weight:100 900;font-display:swap}`,
  tema: `--fonte-titulo:"Titulo","Sans",system-ui,sans-serif;--fonte-texto:"Sans",system-ui,sans-serif;--fundo:#fcf9f6;--fundo2:#f4effc;--card:#ffffff;--texto:#1e1838;--mudo:#524b6b;--linha:#e6dff2;--cor:#5b38b5;--cor-texto:#ffffff;--cor-chip:#a13509;--escura:#221956;--sobre-escura:#fcf9f6;--destaque:#ffbe5c;--nav:rgba(252,249,246,.92);--sombra:rgba(34,25,86,.16);--raio:22px;--raio-btn:999px;--p1:#fff3e6;--p2:#f3ecff;--p3:#eaf7f0;--p4:#fff8dc`,
  css: `.nv-hero{background:linear-gradient(180deg,var(--p1) 0%,var(--fundo) 78%);padding:clamp(28px,5vw,64px) 0 clamp(48px,6vw,84px)}
.nv-h2{font-weight:800;letter-spacing:-.025em;color:var(--texto)}
.nv-h2 em,.pt-hero-topo h1 em{font-style:normal;color:var(--cor-chip)}
.nv-final .nv-h2{color:var(--sobre-escura)}
.pt-selo{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--cor);color:var(--cor-texto);font:800 15px/1 var(--fonte-titulo);letter-spacing:.03em;flex:none}
.pt-hero-topo{text-align:center;max-width:860px;margin:0 auto clamp(28px,4vw,44px)}
.pt-hero-topo h1{font-weight:800;font-size:clamp(38px,6.4vw,76px);line-height:1.02;letter-spacing:-.03em;margin:16px auto 0;color:var(--texto)}
.pt-hero-grade{display:grid;gap:28px;align-items:center}
@media(min-width:920px){.pt-hero-grade{grid-template-columns:1fr 1.05fr 1fr;gap:32px}}
.pt-hero-col{display:flex;flex-direction:column;gap:20px}
.pt-hero-col .nv-acoes{margin-top:4px}
.pt-tags{display:flex;flex-wrap:wrap;gap:8px}
.pt-tags span{padding:8px 14px;border-radius:999px;background:var(--card);border:1px solid var(--linha);font:600 13px/1 var(--fonte-texto);color:var(--texto)}
.pt-foto-hero{width:min(100%,380px);margin:0 auto;aspect-ratio:4/5;border-radius:32px;box-shadow:0 32px 64px -32px var(--sombra)}
.pt-metrica{padding:24px;border-radius:var(--raio);background:var(--card);border:1px solid var(--linha);box-shadow:0 18px 36px -26px var(--sombra)}
.pt-metrica b{display:block;font:800 clamp(38px,4.6vw,54px)/1 var(--fonte-titulo);font-variant-numeric:tabular-nums;color:var(--cor);margin-bottom:6px}
.pt-metrica p{font-size:15px;color:var(--mudo)}
.pt-destaque-mini{padding:22px 24px;border-radius:var(--raio);background:var(--p2);border:1px solid var(--linha)}
.pt-destaque-mini strong{display:block;font:800 19px/1.2 var(--fonte-titulo);color:var(--texto);margin-bottom:6px}
.pt-destaque-mini p{font-size:15px;color:var(--mudo)}
.pt-centro{text-align:center}
.pt-centro .nv-apoio{margin:0 auto}
.pt-bento{display:grid;gap:18px;align-items:stretch}
@media(min-width:900px){.pt-bento{grid-template-columns:5fr 7fr}}
.pt-bento-esq{display:flex;flex-direction:column;gap:16px}
.pt-bento-esq .nv-foto{flex:1;min-height:260px;aspect-ratio:4/3;border-radius:var(--raio)}
.pt-bento-grade{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}
.pt-bento-card{position:relative;display:flex;flex-direction:column;gap:10px;padding:24px;border-radius:var(--raio);border:1px solid var(--linha);transition:transform .25s var(--ease),box-shadow .25s var(--ease)}
.pt-bento-card.c1{background:var(--p1)}
.pt-bento-card.c2{background:var(--p2)}
.pt-bento-card.c3{background:var(--p4)}
.pt-bento-card.c4{background:var(--p3)}
.pt-bento-card h3{font:800 22px/1.15 var(--fonte-titulo);color:var(--texto);padding-right:42px}
.pt-bento-card p{font-size:15px;color:var(--mudo);line-height:1.5}
.pt-bento-card .pt-rotulo{font:700 12px/1 var(--fonte-texto);letter-spacing:.1em;text-transform:uppercase;color:var(--cor-chip)}
.pt-seta{position:absolute;top:20px;right:20px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--cor);color:var(--cor-texto);transition:transform .25s var(--ease)}
.pt-escada-grade{display:grid;gap:32px;align-items:center}
@media(min-width:900px){.pt-escada-grade{grid-template-columns:5fr 7fr;gap:44px}}
.pt-escada-foto .nv-foto{aspect-ratio:4/3;border-radius:var(--raio);box-shadow:0 24px 48px -28px var(--sombra)}
.pt-escada{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.pt-escada li{display:grid;grid-template-columns:56px 1fr;gap:16px;align-items:center;padding:18px 22px;border-radius:var(--raio);border:1px solid var(--linha);transition:transform .25s var(--ease)}
.pt-escada li:nth-child(1){background:var(--p4)}
.pt-escada li:nth-child(2){background:var(--p1)}
.pt-escada li:nth-child(3){background:var(--p2)}
.pt-escada li:nth-child(4){background:var(--p3)}
@media(min-width:900px){.pt-escada li:nth-child(2){margin-left:24px}.pt-escada li:nth-child(3){margin-left:44px}.pt-escada li:nth-child(4){margin-left:20px}}
.pt-escada b{font:800 28px/1 var(--fonte-titulo);font-variant-numeric:tabular-nums;color:var(--cor)}
.pt-escada h3{font:800 19px/1.2 var(--fonte-titulo);color:var(--texto);margin-bottom:4px}
.pt-escada p{font-size:15px;color:var(--mudo);margin:0}
@media(hover:hover){.pt-bento-card:hover{transform:translateY(-4px);box-shadow:0 20px 36px -24px var(--sombra)}.pt-bento-card:hover .pt-seta{transform:translate(2px,-2px)}.pt-escada li:hover{transform:translateX(4px)}}`,
  marca: '<span class="pt-selo" aria-hidden="true">{{iniciais}}</span>{{nome}}',
  links: [["#servicos", "Serviços"], ["#processo", "Como funciona"], ["#duvidas", "Dúvidas"], ["#contato", "Contato"]],
  cta: "Agendar banho",
  topo: `<div class="nv-c">` +
    `<div class="pt-hero-topo"><span class="nv-chip" data-r><i></i>{{categoria}} · {{cidade}}</span><h1 data-r style="--d:60ms">Carinho, cuidado e alegria <em>para seu melhor amigo.</em></h1></div>` +
    `<div class="pt-hero-grade">` +
      `<div class="pt-hero-col" data-r style="--d:100ms"><p class="nv-lead">Banho, tosa e loja de bairro com hora marcada, água morna e atenção de verdade ao jeito de cada pet.</p><div class="pt-tags"><span>Cães e gatos</span><span>Hora marcada</span><span>Pele sensível</span></div><div class="nv-acoes">${botaoWa("Agendar no WhatsApp")}<a class="nv-btn vazio" href="#servicos">Ver serviços</a></div></div>` +
      `<div class="nv-arte" data-r="zoom" style="--d:140ms">${moldura("topo pt-foto-hero", fotoTopo("1560807707-8cc77767d783", "Filhote de cachorro branco e marrom de pelagem longa", "(min-width:920px) 380px, 100vw"), ARTE_PET)}</div>` +
      `<div class="pt-hero-col" data-r style="--d:180ms">${se("nota", `<div class="pt-metrica">${ESTRELAS}<b data-conta="{{nota_numero}}">{{nota}}</b><p>${se("avaliacoes", "{{avaliacoes}} avaliações reais no Google")}${nao("avaliacoes", "Nota verificada no Google")}</p></div>`)}<div class="pt-destaque-mini"><strong>Sem gaiola de espera longa</strong><p>Atendemos no horário combinado para o seu pet voltar limpo, calmo e cheiroso.</p></div></div>` +
    `</div>` +
  `</div>`,
  corpo:
    faixa(["Banho e tosa", "Tosa na tesoura", "Banho em gatos", "Hidratação", "Rações e petiscos", "Farmácia pet", "Acessórios", "{{cidade}}"]) +
    `<section class="nv-sec" id="servicos"><div class="nv-c">` +
      `<div class="nv-topo-sec pt-centro"><span class="nv-chip" data-r>Serviços</span><h2 class="nv-h2" data-r style="--d:60ms">Cuidados completos para pets <em>felizes e saudáveis.</em></h2><p class="nv-apoio" data-r style="--d:120ms">Escolha o serviço ideal para o porte e a pelagem. ${zap("Chame no WhatsApp para consultar horários e valores.", "Consulte horários e valores com a equipe.")}</p></div>` +
      `<div class="pt-bento">` +
        `<div class="pt-bento-esq" data-r>${moldura("", img("1611173622933-91942d394b04", "Cachorro spitz marrom enrolado em toalha rosa após o banho", "(min-width:900px) 460px, 100vw"), "", false)}${botaoWa("Consultar horários no WhatsApp")}</div>` +
        `<div class="pt-bento-grade">` +
          `<article class="pt-bento-card c1" data-r style="--d:60ms">${SETA_NE}<span class="pt-rotulo">Mais pedido</span><h3>Banho completo</h3><p>Água morna, shampoo adequado ao pelo, secagem tranquila, corte de unhas e limpeza de ouvidos.</p></article>` +
          `<article class="pt-bento-card c2" data-r style="--d:110ms">${SETA_NE}<span class="pt-rotulo">Estética</span><h3>Tosa e acabamento</h3><p>Tosa higiênica, tosa da raça, acabamento na tesoura e desembolo cuidadoso sem puxões.</p></article>` +
          `<article class="pt-bento-card c3" data-r style="--d:160ms">${SETA_NE}<span class="pt-rotulo">Loja pet</span><h3>Rações e nutrição</h3><p>Rações por porte e idade, petiscos naturais, coleiras, brinquedos e farmácia pet.</p></article>` +
          `<article class="pt-bento-card c4" data-r style="--d:210ms">${SETA_NE}<span class="pt-rotulo">Horário calmo</span><h3>Banho em gatos</h3><p>Atendimento em horário tranquilo, menos barulho e manejo gentil para reduzir o estresse.</p></article>` +
        `</div>` +
      `</div>` +
    `</div></section>` +
    `<section class="nv-sec alt" id="processo"><div class="nv-c">` +
      `<div class="nv-topo-sec"><span class="nv-chip" data-r>Como funciona</span><h2 class="nv-h2" data-r style="--d:60ms">Do primeiro contato à volta <em>para casa.</em></h2><p class="nv-apoio" data-r style="--d:120ms">Quatro passos simples para agendar sem fila e acompanhar o cuidado do seu pet.</p></div>` +
      `<div class="pt-escada-grade">` +
        `<div class="pt-escada-foto" data-r>${moldura("", img("1719464454959-9cf304ef4774", "Pequeno cão branco recebendo corte na tesoura", "(min-width:900px) 460px, 100vw"), "", false)}</div>` +
        `<ol class="pt-escada">` +
          `<li data-r style="--d:40ms"><b>01</b><div><h3>Conte sobre o seu pet</h3><p>${zap("Mande no WhatsApp", "Informe à equipe")} a raça, o porte e o serviço que você precisa hoje.</p></div></li>` +
          `<li data-r style="--d:90ms"><b>02</b><div><h3>Horário certo, sem espera</h3><p>Passamos o valor estimado e combinamos o melhor horário para o animal não esperar.</p></div></li>` +
          `<li data-r style="--d:140ms"><b>03</b><div><h3>Banho e cuidado gentil</h3><p>Produtos de uso veterinário, linhas para pele sensível e toalha limpa por pet.</p></div></li>` +
          `<li data-r style="--d:190ms"><b>04</b><div><h3>Aviso na hora de buscar</h3><p>${zap("Avisamos no WhatsApp", "Avisamos assim que terminar")} para você buscar seu pet cheiroso e tranquilo.</p></div></li>` +
        `</ol>` +
      `</div>` +
    `</div></section>` +
    secao("duvidas", false, "Dúvidas", "O que os tutores mais perguntam.", zap("Ficou alguma dúvida? Pergunte no WhatsApp.", "Ficou alguma dúvida? Pergunte à equipe."), faq([
      ["Preciso agendar o banho e tosa?", `Sim, recomendamos agendar${zap(" pelo WhatsApp", " antes")} para garantir o horário e evitar que o pet espere muito.`],
      ["Vocês atendem gatos também?", "Atendemos cães e gatos, com cuidado especial para reduzir barulho e estresse."],
      ["Usam produtos para pele sensível?", "Sim. Trabalhamos com linhas neutras e hipoalergênicas; avise se o seu pet tiver alergia."],
      ["Posso comprar ração ou acessórios sem agendar?", "Sim. A loja funciona no horário normal de atendimento e você pode consultar o estoque antes."],
      ["Como funciona o pagamento?", `Aceitamos as principais formas de pagamento; confirme os detalhes${zap(" pelo WhatsApp", " com a equipe")} antes do atendimento.`],
    ])) +
    final("Vamos cuidar do seu pet hoje?", `Tire dúvidas sobre banho, tosa ou rações disponíveis${zap(" pelo WhatsApp", " com a equipe")}.`, "Agendar no WhatsApp"),
  rodape: "{{nome}} · {{categoria}} em {{cidade}} · {{ano}}.",
});

export const MODELOS_NICHOS: ModeloPronto[] = [
  {
    slug: "garimpo-tatuagem",
    nome: "Tatuagem · estúdio de tatuagem",
    resumo: "Escuro e autoral: fundo preto, serifa grande, vermelho de destaque, roda animada, estilos e passo a passo. Para estúdio de tatuagem, piercing e arte corporal.",
    html: TATUAGEM,
    exemplo: { nome: "Ink & Alma Estúdio", iniciais: "IA", categoria: "Estúdio de tatuagem", cidade: "Campinas, SP", endereco: "Rua Barreto Leme, 840, Centro, Campinas - SP", foto: "", telefone: "(19) 99245-3180", whatsapp_link: "https://wa.me/5519992453180", tel_link: "tel:+5519992453180", maps_link: "https://maps.google.com/?q=Ink+%26+Alma+Est%C3%BAdio+Campinas", nota: "4,9", nota_numero: "4.9", avaliacoes: "264" },
  },
  {
    slug: "garimpo-imobiliaria",
    nome: "Imobiliária · imobiliária e corretor",
    resumo: "Sóbrio e confiável: azul-marinho com dourado, abas de compra, venda e aluguel, chamada para avaliação. Para imobiliária e corretor autônomo.",
    html: IMOBILIARIA,
    exemplo: { nome: "Marcos Tavares Imóveis", iniciais: "MT", categoria: "Corretor de imóveis", cidade: "Campinas, SP", endereco: "Av. Francisco Glicério, 1100, sala 52, Centro, Campinas - SP", foto: "", telefone: "(19) 99870-2216", whatsapp_link: "https://wa.me/5519998702216", tel_link: "tel:+5519998702216", maps_link: "https://maps.google.com/?q=Marcos+Tavares+Im%C3%B3veis+Campinas", nota: "4,8", nota_numero: "4.8", avaliacoes: "96" },
  },
  {
    slug: "garimpo-lava-jato",
    nome: "Lava jato · estética automotiva",
    resumo: "Vibrante e direto: azul profundo com amarelo, carro com brilho animado, bolhas, pacotes de lavagem e botão fixo de agendamento. Para lava jato, estética automotiva e polimento.",
    html: LAVA_JATO,
    exemplo: { nome: "Jato Brilho Auto Wash", categoria: "Lava jato", cidade: "Campinas, SP", endereco: "Av. John Boyd Dunlop, 3200, Jardim Ipaussurama, Campinas - SP", foto: "", telefone: "(19) 99660-7741", whatsapp_link: "https://wa.me/5519996607741", tel_link: "tel:+5519996607741", maps_link: "https://maps.google.com/?q=Jato+Brilho+Auto+Wash+Campinas", nota: "4,7", nota_numero: "4.7", avaliacoes: "358" },
  },
  {
    slug: "garimpo-pet-shop",
    nome: "Pet shop · banho, tosa e loja",
    resumo: "Alegre e leve: hero centralizado em pêssego e violeta, bento 2×2 em tons pastéis suaves, passos numerados em escada, FAQ animado e barra fixa de WhatsApp no celular.",
    html: PET_SHOP,
    exemplo: { nome: "AuMigo Pet Shop", iniciais: "AM", categoria: "Pet shop", cidade: "Campinas, SP", endereco: "Rua Maria Monteiro, 640, Cambuí, Campinas - SP", foto: "", telefone: "(19) 99412-8830", whatsapp_link: "https://wa.me/5519994128830", tel_link: "tel:+5519994128830", maps_link: "https://maps.google.com/?q=AuMigo+Pet+Shop+Campinas", nota: "4,9", nota_numero: "4.9", avaliacoes: "218" },
  },
];
