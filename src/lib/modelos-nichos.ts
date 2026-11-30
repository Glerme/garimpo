/**
 * Modelos de prévia por nicho: estúdio de tatuagem, imobiliária/corretor e lava jato.
 * Cada um é uma página só (CSS inline, sem foto nem script); as fontes dos dois
 * primeiros reaproveitam os arquivos de public/modelos/editorial.
 * Mesmas variáveis dos outros modelos ({{nome}}, {{whatsapp_link}}...).
 */
import type { ModeloPronto } from "@/lib/modelos-prontos";

const CABECA = (extra: string) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{nome}} | {{cidade}}</title>
<meta name="description" content="{{categoria}} em {{cidade}}. Nota {{nota}} em {{avaliacoes}} avaliações no Google">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{overflow-wrap:break-word}
a{color:inherit}
h1,h2,h3{text-wrap:balance}
${extra}
</style>
</head>`;

const TATUAGEM = `${CABECA(`@font-face{font-family:"Serif";src:url("/modelos/editorial/instrument-serif.woff2") format("woff2");font-display:swap}
@font-face{font-family:"Sans";src:url("/modelos/editorial/inter-tight.woff2") format("woff2");font-weight:100 900;font-display:swap}
:root{--tinta:#0e0e0e;--painel:#171717;--linha:#2a2a2a;--osso:#efeae0;--mudo:#9a958a;--sangue:#d6342b}
body{background:var(--tinta);color:var(--osso);font:17px/1.6 "Sans",system-ui,sans-serif;padding-bottom:88px}
.w{max-width:1040px;margin:0 auto;padding:0 24px}
.topo{display:flex;justify-content:space-between;align-items:center;padding:22px 0;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--mudo)}
.topo b{color:var(--osso);letter-spacing:.2em}
.hero{padding:72px 0 88px;border-bottom:1px solid var(--linha);position:relative}
.hero:before{content:"";position:absolute;right:-6%;top:30px;width:min(52vw,460px);aspect-ratio:1;border-radius:50%;border:1px solid var(--linha);box-shadow:0 0 0 38px var(--tinta),0 0 0 39px var(--linha),0 0 0 90px var(--tinta),0 0 0 91px var(--linha);opacity:.7;pointer-events:none}
.hero>*{position:relative}
.sel{display:inline-block;padding:6px 12px;border:1px solid var(--sangue);color:var(--sangue);font-size:12px;letter-spacing:.18em;text-transform:uppercase}
h1{font:400 clamp(52px,11vw,132px)/.95 "Serif",Georgia,serif;letter-spacing:-.02em;margin:28px 0 24px;max-width:11ch}
.lead{max-width:48ch;font-size:19px;color:#cfc9bc}
.acoes{display:flex;flex-wrap:wrap;gap:12px;margin-top:36px}
.btn{display:inline-flex;align-items:center;height:54px;padding:0 26px;font-weight:600;text-decoration:none;letter-spacing:.04em}
.b1{background:var(--sangue);color:#fff}
.b2{border:1px solid var(--linha);color:var(--osso)}
section{padding:80px 0;border-bottom:1px solid var(--linha)}
h2{font:400 clamp(34px,6vw,56px)/1.05 "Serif",Georgia,serif;margin-bottom:12px}
.sub{color:var(--mudo);max-width:52ch;margin-bottom:40px}
.grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:1px;background:var(--linha);border:1px solid var(--linha)}
.cel{background:var(--painel);padding:28px 24px;min-height:150px}
.cel small{display:block;color:var(--sangue);font-size:12px;letter-spacing:.18em;margin-bottom:14px}
.cel h3{font:400 26px/1.1 "Serif",Georgia,serif;margin-bottom:8px}
.cel p{font-size:15px;color:var(--mudo)}
.passos{counter-reset:p;display:grid;gap:0}
.passo{display:grid;grid-template-columns:64px 1fr;gap:12px;padding:22px 0;border-top:1px solid var(--linha)}
.passo:before{counter-increment:p;content:"0" counter(p);font:400 34px/1 "Serif",Georgia,serif;color:var(--sangue)}
.passo h3{font-size:18px;margin-bottom:4px}
.passo p{color:var(--mudo);font-size:15px}
.nota{display:flex;flex-wrap:wrap;align-items:baseline;gap:18px}
.nota b{font:400 clamp(72px,14vw,140px)/1 "Serif",Georgia,serif}
.nota span{color:var(--mudo)}
.info{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:32px}
.info h3{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--mudo);margin-bottom:8px}
.info p{font-size:18px}
footer{padding:32px 0;color:var(--mudo);font-size:13px}
.fixo{position:fixed;left:0;right:0;bottom:0;padding:14px 20px;background:rgba(14,14,14,.94);border-top:1px solid var(--linha);display:flex;justify-content:center}
.fixo .btn{width:100%;max-width:420px;justify-content:center}`)}
<body>
<div class="w">
<div class="topo"><b>{{nome}}</b><span>{{cidade}}</span></div>
<header class="hero">
<span class="sel">{{categoria}}</span>
<h1>Arte que fica na pele.</h1>
<p class="lead">Projeto feito com você, do traço à cicatrização. Material descartável, ambiente esterilizado e um desenho que só existe em você.</p>
<div class="acoes"><a class="btn b1" href="{{whatsapp_link}}">Pedir orçamento no WhatsApp</a><a class="btn b2" href="#processo">Como funciona</a></div>
</header>
<section>
<h2>Estilos</h2>
<p class="sub">Conte a ideia; o artista indica o estilo que melhor carrega o desenho no tempo.</p>
<div class="grade">
<div class="cel"><small>01</small><h3>Fineline</h3><p>Traço fino, detalhe e delicadeza.</p></div>
<div class="cel"><small>02</small><h3>Realismo</h3><p>Sombra, volume e retrato.</p></div>
<div class="cel"><small>03</small><h3>Blackwork</h3><p>Contraste forte, preto sólido.</p></div>
<div class="cel"><small>04</small><h3>Old school</h3><p>Contorno marcado e cor chapada.</p></div>
<div class="cel"><small>05</small><h3>Cobertura</h3><p>Reforma e cobertura de tatuagens antigas.</p></div>
<div class="cel"><small>06</small><h3>Autoral</h3><p>Desenho criado do zero para você.</p></div>
</div>
</section>
<section id="processo">
<h2>Do primeiro contato à cicatrização</h2>
<p class="sub">Sem pressa e sem surpresa no dia.</p>
<div class="passos">
<div class="passo"><div><h3>Conversa</h3><p>Você manda a ideia, o tamanho e o local do corpo pelo WhatsApp.</p></div></div>
<div class="passo"><div><h3>Projeto e orçamento</h3><p>O artista desenha e passa o valor antes de qualquer sinal.</p></div></div>
<div class="passo"><div><h3>Sessão</h3><p>Biossegurança completa: agulhas novas, luvas e bancada higienizada.</p></div></div>
<div class="passo"><div><h3>Cuidados</h3><p>Você sai com as instruções de cicatrização e retorno para retoque, se precisar.</p></div></div>
</div>
</section>
<section>
<h2>Quem já passou por aqui</h2>
<div class="nota"><b>{{nota}}</b><span>nota no Google<br>{{avaliacoes}} avaliações</span></div>
</section>
<section style="border-bottom:0">
<h2>Venha conhecer o estúdio</h2>
<p class="sub">Atendimento com hora marcada.</p>
<div class="info">
<div><h3>Endereço</h3><p>{{endereco}}</p><p><a href="{{maps_link}}">Abrir no mapa</a></p></div>
<div><h3>Telefone</h3><p><a href="{{tel_link}}" style="text-decoration:none">{{telefone}}</a></p></div>
<div><h3>Agendamento</h3><p><a href="{{whatsapp_link}}">Chamar no WhatsApp</a></p></div>
</div>
</section>
<footer>{{nome}} · {{cidade}}. Serviço para maiores de 18 anos ou com autorização dos responsáveis.</footer>
</div>
<div class="fixo"><a class="btn b1" href="{{whatsapp_link}}">Pedir orçamento</a></div>
</body>
</html>
`;

const IMOBILIARIA = `${CABECA(`@font-face{font-family:"Serif";src:url("/modelos/editorial/instrument-serif.woff2") format("woff2");font-display:swap}
@font-face{font-family:"Sans";src:url("/modelos/editorial/inter-tight.woff2") format("woff2");font-weight:100 900;font-display:swap}
:root{--marinho:#12263f;--marinho2:#1c3a5e;--areia:#f6f2ea;--linha:#ddd5c4;--ouro:#b0873a;--texto:#26303d;--mudo:#667080}
body{background:var(--areia);color:var(--texto);font:17px/1.6 "Sans",system-ui,sans-serif;padding-bottom:88px}
.w{max-width:1040px;margin:0 auto;padding:0 24px}
.topo{display:flex;justify-content:space-between;align-items:center;padding:22px 0}
.logo{display:flex;align-items:center;gap:12px;font-weight:700}
.logo i{width:40px;height:40px;background:var(--marinho);color:var(--areia);display:grid;place-items:center;font:normal 400 18px "Serif",Georgia,serif;letter-spacing:.04em}
.topo span{font-size:13px;color:var(--mudo)}
.hero{display:grid;grid-template-columns:1.15fr .85fr;gap:40px;align-items:center;padding:48px 0 72px}
.cat{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--ouro);font-weight:600}
h1{font:400 clamp(42px,7.4vw,84px)/1 "Serif",Georgia,serif;color:var(--marinho);margin:16px 0 20px;letter-spacing:-.01em}
.lead{font-size:19px;color:var(--mudo);max-width:44ch}
.acoes{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.btn{display:inline-flex;align-items:center;height:54px;padding:0 26px;font-weight:600;text-decoration:none;border-radius:4px}
.b1{background:var(--marinho);color:#fff}
.b2{border:1px solid var(--marinho);color:var(--marinho)}
.casa{aspect-ratio:4/5;background:var(--marinho);border-radius:4px;position:relative;overflow:hidden}
.casa svg{position:absolute;inset:0;width:100%;height:100%}
.faixa{background:var(--marinho);color:var(--areia)}
.faixa .w{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px;padding-top:36px;padding-bottom:36px}
.faixa b{display:block;font:400 clamp(40px,6vw,60px)/1 "Serif",Georgia,serif;color:#e4c887}
.faixa span{font-size:14px;opacity:.8}
section{padding:80px 0}
h2{font:400 clamp(32px,5.5vw,52px)/1.05 "Serif",Georgia,serif;color:var(--marinho);margin-bottom:12px}
.sub{color:var(--mudo);max-width:54ch;margin-bottom:40px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}
.card{background:#fff;border:1px solid var(--linha);border-radius:4px;padding:28px}
.card i{display:block;width:36px;height:3px;background:var(--ouro);margin-bottom:18px}
.card h3{font:400 26px/1.1 "Serif",Georgia,serif;color:var(--marinho);margin-bottom:8px}
.card p{font-size:15px;color:var(--mudo)}
.passos{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:28px;counter-reset:p}
.passos div:before{counter-increment:p;content:"0" counter(p);display:block;font:400 40px/1 "Serif",Georgia,serif;color:var(--ouro);margin-bottom:10px}
.passos h3{font-size:18px;color:var(--marinho);margin-bottom:4px}
.passos p{font-size:15px;color:var(--mudo)}
.cta{background:var(--marinho2);color:var(--areia);border-radius:4px;padding:48px 32px;display:grid;gap:18px;justify-items:start}
.cta h2{color:var(--areia)}
.cta p{opacity:.85;max-width:50ch}
.cta .b1{background:var(--ouro);color:#fff}
.info{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:28px;margin-top:56px}
.info h3{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--ouro);margin-bottom:6px}
footer{padding:28px 0 8px;color:var(--mudo);font-size:13px;border-top:1px solid var(--linha);margin-top:64px}
.fixo{position:fixed;left:0;right:0;bottom:0;padding:14px 20px;background:rgba(246,242,234,.96);border-top:1px solid var(--linha);display:flex;justify-content:center}
.fixo .btn{width:100%;max-width:420px;justify-content:center}
@media(max-width:760px){.hero{grid-template-columns:1fr}.casa{aspect-ratio:16/10}}`)}
<body>
<div class="w">
<div class="topo"><div class="logo"><i>{{iniciais}}</i>{{nome}}</div><span>{{cidade}}</span></div>
<header class="hero">
<div>
<span class="cat">{{categoria}} · {{cidade}}</span>
<h1>O imóvel certo, com quem conhece a cidade.</h1>
<p class="lead">Compra, venda e aluguel com acompanhamento do primeiro contato à entrega das chaves, inclusive na papelada.</p>
<div class="acoes"><a class="btn b1" href="{{whatsapp_link}}">Falar no WhatsApp</a><a class="btn b2" href="#servicos">O que eu faço</a></div>
</div>
<div class="casa" aria-hidden="true">
<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><rect width="400" height="500" fill="#12263f"/><circle cx="310" cy="110" r="46" fill="#b0873a" opacity=".9"/><g fill="#1c3a5e"><rect x="30" y="250" width="90" height="250"/><rect x="290" y="210" width="80" height="290"/></g><path d="M80 300 L200 200 L320 300 V500 H80Z" fill="#f6f2ea"/><path d="M60 308 L200 188 L340 308" fill="none" stroke="#b0873a" stroke-width="10" stroke-linejoin="round"/><rect x="170" y="390" width="60" height="110" fill="#12263f"/><rect x="108" y="330" width="44" height="44" fill="#1c3a5e"/><rect x="248" y="330" width="44" height="44" fill="#1c3a5e"/></svg>
</div>
</header>
</div>
<div class="faixa"><div class="w">
<div><b>{{nota}}</b><span>nota no Google</span></div>
<div><b>{{avaliacoes}}</b><span>avaliações de clientes</span></div>
<div><b>{{cidade}}</b><span>e região</span></div>
</div></div>
<div class="w">
<section id="servicos">
<h2>Como posso ajudar</h2>
<p class="sub">Cada negócio começa com uma conversa sobre o que você precisa e o quanto pode investir.</p>
<div class="cards">
<div class="card"><i></i><h3>Comprar</h3><p>Busca por perfil, visitas agendadas e análise da documentação antes da proposta.</p></div>
<div class="card"><i></i><h3>Vender</h3><p>Avaliação de mercado, divulgação do imóvel e negociação até a escritura.</p></div>
<div class="card"><i></i><h3>Alugar</h3><p>Para quem aluga e para quem tem imóvel para locar: contrato, garantia e vistoria.</p></div>
</div>
</section>
<section style="padding-top:0">
<h2>Passo a passo</h2>
<p class="sub">Você sabe em que etapa está o tempo todo.</p>
<div class="passos">
<div><h3>Conversa</h3><p>Entendo o que você procura ou quer vender.</p></div>
<div><h3>Avaliação ou busca</h3><p>Preço de mercado ou imóveis que cabem no seu perfil.</p></div>
<div><h3>Visitas e proposta</h3><p>Visitas organizadas e negociação do valor.</p></div>
<div><h3>Documentação</h3><p>Contrato, escritura e chaves, sem dor de cabeça.</p></div>
</div>
</section>
<section style="padding-top:0">
<div class="cta">
<h2>Quer saber quanto vale seu imóvel?</h2>
<p>Mande o bairro e algumas informações pelo WhatsApp e receba uma avaliação sem compromisso.</p>
<a class="btn b1" href="{{whatsapp_link}}">Pedir avaliação</a>
</div>
<div class="info">
<div><h3>Endereço</h3><p>{{endereco}}</p><p><a href="{{maps_link}}">Abrir no mapa</a></p></div>
<div><h3>Telefone</h3><p><a href="{{tel_link}}" style="text-decoration:none">{{telefone}}</a></p></div>
<div><h3>WhatsApp</h3><p><a href="{{whatsapp_link}}">Chamar agora</a></p></div>
</div>
<footer>{{nome}} · {{cidade}} · {{ano}}</footer>
</section>
</div>
<div class="fixo"><a class="btn b1" href="{{whatsapp_link}}">Falar no WhatsApp</a></div>
</body>
</html>
`;

const LAVA_JATO = `${CABECA(`@font-face{font-family:"Titulo";src:url("/modelos/bento/bricolage.woff2") format("woff2");font-weight:200 800;font-display:swap}
@font-face{font-family:"Sans";src:url("/modelos/bento/inter-tight.woff2") format("woff2");font-weight:100 900;font-display:swap}
:root{--azul:#0a5bff;--fundo:#06142e;--ciano:#19d3ff;--sol:#ffd83d;--claro:#f2f7ff;--mudo:#9fb4d6}
body{background:var(--fundo);color:var(--claro);font:17px/1.55 "Sans",system-ui,sans-serif;padding-bottom:88px}
.w{max-width:1040px;margin:0 auto;padding:0 24px}
.topo{display:flex;justify-content:space-between;align-items:center;padding:22px 0;font-weight:700}
.topo span{font-weight:500;font-size:14px;color:var(--mudo)}
.hero{padding:40px 0 72px;position:relative}
.hero:after{content:"";position:absolute;right:-40px;top:20px;width:min(46vw,380px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--ciano),var(--azul) 60%,transparent 62%);opacity:.5;filter:blur(2px);pointer-events:none}
.hero>*{position:relative;z-index:1}
.sel{display:inline-block;background:var(--sol);color:#1a1500;font-weight:700;font-size:13px;padding:6px 12px;border-radius:99px}
h1{font:800 clamp(44px,9.5vw,104px)/.95 "Titulo","Sans",system-ui,sans-serif;letter-spacing:-.03em;margin:22px 0 20px;max-width:12ch}
h1 em{font-style:normal;color:var(--ciano)}
.lead{font-size:19px;color:#cfe0ff;max-width:46ch}
.acoes{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.btn{display:inline-flex;align-items:center;height:56px;padding:0 28px;font-weight:700;text-decoration:none;border-radius:14px}
.b1{background:var(--sol);color:#1a1500}
.b2{background:rgba(255,255,255,.08);color:var(--claro);border:1px solid rgba(255,255,255,.16)}
section{padding:64px 0}
h2{font:800 clamp(32px,5.5vw,52px)/1.02 "Titulo","Sans",system-ui,sans-serif;letter-spacing:-.02em;margin-bottom:10px}
.sub{color:var(--mudo);max-width:52ch;margin-bottom:36px}
.pacotes{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}
.pac{background:#0c2250;border:1px solid rgba(255,255,255,.1);border-radius:22px;padding:28px 24px;display:flex;flex-direction:column;gap:10px}
.pac.top{background:var(--azul);border-color:var(--ciano)}
.pac h3{font:700 26px/1.1 "Titulo","Sans",system-ui,sans-serif}
.pac ul{list-style:none;display:grid;gap:8px;font-size:15px;color:#cfe0ff;margin:6px 0 10px}
.pac li:before{content:"✓";color:var(--ciano);font-weight:800;margin-right:8px}
.pac.top li:before{color:var(--sol)}
.pac a{margin-top:auto;display:flex;justify-content:center;align-items:center;height:48px;border-radius:12px;background:rgba(255,255,255,.1);font-weight:700;text-decoration:none}
.pac.top a{background:var(--sol);color:#1a1500}
.sel2{font-size:12px;font-weight:700;color:var(--sol);letter-spacing:.1em;text-transform:uppercase}
.extras{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.extras span{padding:10px 16px;border-radius:99px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);font-size:15px}
.numeros{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.num{border-radius:22px;padding:28px;background:linear-gradient(145deg,#0f2d6b,#0a1c44)}
.num b{display:block;font:800 clamp(52px,9vw,84px)/1 "Titulo","Sans",system-ui,sans-serif;color:var(--sol)}
.num span{color:var(--mudo);font-size:15px}
.info{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:28px}
.info h3{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--ciano);margin-bottom:6px}
.info p{font-size:18px}
footer{padding:28px 0;color:var(--mudo);font-size:13px;border-top:1px solid rgba(255,255,255,.1)}
.fixo{position:fixed;left:0;right:0;bottom:0;padding:14px 20px;background:rgba(6,20,46,.95);border-top:1px solid rgba(255,255,255,.12);display:flex;justify-content:center}
.fixo .btn{width:100%;max-width:420px;justify-content:center}`)}
<body>
<div class="w">
<div class="topo"><b>{{nome}}</b><span>{{cidade}}</span></div>
<header class="hero">
<span class="sel">{{categoria}}</span>
<h1>Seu carro <em>de cara nova</em> sem perder o dia.</h1>
<p class="lead">Lavagem, higienização e polimento com produto de qualidade e cuidado com a pintura. Chame, combine o horário e deixe com a gente.</p>
<div class="acoes"><a class="btn b1" href="{{whatsapp_link}}">Agendar no WhatsApp</a><a class="btn b2" href="#servicos">Ver serviços</a></div>
</header>
<section id="servicos" style="padding-top:24px">
<h2>Escolha o serviço</h2>
<p class="sub">Valores variam com o porte do veículo. Mande o modelo pelo WhatsApp e receba o preço na hora.</p>
<div class="pacotes">
<div class="pac"><span class="sel2">Rápida</span><h3>Lavagem simples</h3><ul><li>Lavagem externa</li><li>Aspiração interna</li><li>Pretinho nos pneus</li></ul><a href="{{whatsapp_link}}">Pedir preço</a></div>
<div class="pac top"><span class="sel2">Mais pedida</span><h3>Lavagem completa</h3><ul><li>Externa e interna</li><li>Limpeza de painel e portas</li><li>Cera protetora</li><li>Vidros por dentro e por fora</li></ul><a href="{{whatsapp_link}}">Pedir preço</a></div>
<div class="pac"><span class="sel2">Cuidado total</span><h3>Polimento e higienização</h3><ul><li>Polimento da pintura</li><li>Higienização de bancos e teto</li><li>Hidratação de plásticos e couro</li></ul><a href="{{whatsapp_link}}">Pedir preço</a></div>
</div>
<div class="extras"><span>Motor</span><span>Lavagem de motos</span><span>Vitrificação</span><span>Cristalização de vidros</span><span>Odorização</span></div>
</section>
<section>
<h2>Quem leva o carro, volta</h2>
<div class="numeros">
<div class="num"><b>{{nota}}</b><span>nota no Google</span></div>
<div class="num"><b>{{avaliacoes}}</b><span>avaliações de clientes</span></div>
</div>
</section>
<section style="padding-bottom:24px">
<h2>Passe aqui</h2>
<p class="sub">Atendimento por ordem de chegada ou com horário marcado pelo WhatsApp.</p>
<div class="info">
<div><h3>Endereço</h3><p>{{endereco}}</p><p><a href="{{maps_link}}">Abrir no mapa</a></p></div>
<div><h3>Telefone</h3><p><a href="{{tel_link}}" style="text-decoration:none">{{telefone}}</a></p></div>
<div><h3>Agendamento</h3><p><a href="{{whatsapp_link}}">Chamar no WhatsApp</a></p></div>
</div>
</section>
<footer>{{nome}} · {{cidade}} · {{ano}}</footer>
</div>
<div class="fixo"><a class="btn b1" href="{{whatsapp_link}}">Agendar lavagem</a></div>
</body>
</html>
`;

export const MODELOS_NICHOS: ModeloPronto[] = [
  {
    slug: "garimpo-tatuagem",
    nome: "Tatuagem · estúdio de tatuagem",
    resumo: "Escuro e autoral: fundo preto, serifa grande, vermelho de destaque, estilos e passo a passo. Para estúdio de tatuagem, piercing e arte corporal.",
    html: TATUAGEM,
    exemplo: { nome: "Ink & Alma Estúdio", categoria: "Estúdio de tatuagem", cidade: "Campinas, SP", endereco: "Rua Barreto Leme, 840, Centro, Campinas - SP", telefone: "(19) 99245-3180", nota: "4,9", nota_numero: "4.9", avaliacoes: "264" },
  },
  {
    slug: "garimpo-imobiliaria",
    nome: "Imobiliária · imobiliária e corretor",
    resumo: "Sóbrio e confiável: azul-marinho com dourado, serviços de compra, venda e aluguel, chamada para avaliação. Para imobiliária e corretor autônomo.",
    html: IMOBILIARIA,
    exemplo: { nome: "Marcos Tavares Imóveis", categoria: "Corretor de imóveis", cidade: "Campinas, SP", endereco: "Av. Francisco Glicério, 1100, sala 52, Centro, Campinas - SP", telefone: "(19) 99870-2216", nota: "4,8", nota_numero: "4.8", avaliacoes: "96" },
  },
  {
    slug: "garimpo-lava-jato",
    nome: "Lava jato · estética automotiva",
    resumo: "Vibrante e direto: azul profundo com amarelo, pacotes de lavagem, extras e botão fixo de agendamento. Para lava jato, estética automotiva e polimento.",
    html: LAVA_JATO,
    exemplo: { nome: "Jato Brilho Auto Wash", categoria: "Lava jato", cidade: "Campinas, SP", endereco: "Av. John Boyd Dunlop, 3200, Jardim Ipaussurama, Campinas - SP", telefone: "(19) 99660-7741", nota: "4,7", nota_numero: "4.7", avaliacoes: "358" },
  },
];
