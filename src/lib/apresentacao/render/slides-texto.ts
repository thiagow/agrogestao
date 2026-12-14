// Slides de texto livre (questionário do Grupo Econômico) + continuação.

import {
  CONTINUACAO_CARD,
  CAIXA_CONTINUACAO,
  CONTINUACAO_FONTE_PT,
  GESTAO_ICONE_X,
  LAYOUT_DOIS_POR_DOIS,
  LAYOUT_GESTAO,
  LAYOUT_HISTORICO,
  LAYOUT_MISSAO,
  LAYOUT_PECUARIA_A,
  LAYOUT_QUATRO_COLUNAS,
  PECUARIA_DESFRUTE,
  type QuadroLayout
} from '../layout';
import { caracteresPorLinha, quebrarEmLinhas, type QuadroPaginado } from '../paginar';
import { numero } from '../formatar';
import type { SecaoTexto } from '../tipos';
import { COR, card, iconeCirculo, texto, type Slide } from './base';
import { slideConteudo, type ContextoDeck } from './deck';

type EstiloQuadro = { fundo: string; corTexto: string; corTitulo?: string };

const CLARO: EstiloQuadro = { fundo: COR.branco, corTexto: COR.grafite };
const CINZA: EstiloQuadro = { fundo: COR.cinzaClaro, corTexto: COR.grafite };
const ESCURO: EstiloQuadro = { fundo: COR.preto, corTexto: COR.branco };

function quadroTexto(
  ctx: ContextoDeck,
  slide: Slide,
  l: QuadroLayout,
  q: QuadroPaginado,
  estilo: EstiloQuadro,
  o: { alinharCorpo?: 'left' | 'center' | 'justify'; tituloCentro?: boolean; semCard?: boolean; tamanhoTitulo?: number } = {}
) {
  if (!o.semCard) card(ctx.pres, slide, l.card, { fundo: estilo.fundo, borda: estilo.fundo === COR.branco ? COR.cinzaCard : undefined, raio: 0.06 });
  texto(slide, q.titulo, l.titulo, {
    tamanho: o.tamanhoTitulo ?? 12,
    negrito: true,
    maiusculas: true,
    cor: estilo.corTitulo ?? estilo.corTexto,
    alinhar: o.tituloCentro ? 'center' : 'left',
    vertical: 'bottom'
  });
  texto(slide, q.texto, l.corpo, {
    tamanho: l.fontePt,
    cor: q.informado ? estilo.corTexto : COR.cinzaMedio,
    italico: !q.informado,
    alinhar: o.alinharCorpo ?? 'justify'
  });
  if (q.continua)
    texto(slide, 'continua no próximo slide →', { x: l.card.x + l.card.w - 2.3, y: l.card.y + l.card.h - 0.22, w: 2.15, h: 0.18 }, {
      tamanho: 7,
      italico: true,
      cor: estilo.corTexto === COR.branco ? 'BFBFBF' : COR.cinzaMedio,
      alinhar: 'right',
      margem: 0
    });
}

/** Número "01"/"02" em pílula sobre o card (Modus Operandi / Gestão Financeira). */
/** `fundoCard` = cor do card onde a pílula fica: em card escuro ou cinza a pílula é clara, em card branco é preta. */
function numeroQuadro(ctx: ContextoDeck, slide: Slide, n: number, x: number, y: number, fundoCard: string) {
  const escura = fundoCard === COR.branco;
  const fundo = escura ? COR.preto : fundoCard === COR.preto ? COR.cinzaClaro : COR.branco;
  card(ctx.pres, slide, { x, y, w: 0.56, h: 0.5 }, { fundo, raio: 0.12, semSombra: true });
  texto(slide, String(n).padStart(2, '0'), { x, y, w: 0.56, h: 0.5 }, { tamanho: 16, negrito: true, cor: escura ? COR.branco : COR.preto, alinhar: 'center', vertical: 'middle', margem: 0 });
}

function continuacoes(ctx: ContextoDeck, secao: string, s: SecaoTexto) {
  const lh = (CONTINUACAO_FONTE_PT * 1.2) / 72;
  const cpl = caracteresPorLinha(CAIXA_CONTINUACAO);
  for (const pagina of s.paginacao.continuacoes) {
    const slide = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
    texto(slide, 'continuação', { x: 5.05, y: 0.55, w: 2.5, h: 0.3 }, { tamanho: 10, italico: true, cor: COR.cinzaMedio, margem: 0 });
    card(ctx.pres, slide, CONTINUACAO_CARD, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
    let y = CONTINUACAO_CARD.y + 0.2;
    for (const bloco of pagina.blocos) {
      texto(slide, `${bloco.titulo} (cont.)`, { x: CONTINUACAO_CARD.x + 0.25, y, w: CONTINUACAO_CARD.w - 0.5, h: lh * 2 }, {
        tamanho: 11,
        negrito: true,
        maiusculas: true,
        vertical: 'bottom'
      });
      y += lh * 2;
      const linhas = quebrarEmLinhas(bloco.texto, cpl).length;
      const h = linhas * lh + (8 / 72);
      texto(slide, bloco.texto, { x: CONTINUACAO_CARD.x + 0.25, y, w: CONTINUACAO_CARD.w - 0.5, h }, { tamanho: CONTINUACAO_FONTE_PT, alinhar: 'justify' });
      y += h;
    }
  }
}

export function slidesHistorico(ctx: ContextoDeck, s: SecaoTexto) {
  const secao = 'Informações cadastrais';
  const slide = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
  const estilos = [CINZA, CLARO, CLARO, CINZA];
  s.paginacao.principal.forEach((q, i) => quadroTexto(ctx, slide, LAYOUT_HISTORICO[i], q, estilos[i]));
  continuacoes(ctx, secao, s);
}

const ICONES_GESTAO = ['parceria', 'responsabilidades', 'faturamento', 'sucessao'];

export function slidesGestao(ctx: ContextoDeck, s: SecaoTexto) {
  const secao = 'Informações cadastrais';
  const slide = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
  const [principal, ...faixas] = s.paginacao.principal;
  quadroTexto(ctx, slide, LAYOUT_GESTAO[0], principal, CINZA, { alinharCorpo: 'justify', tamanhoTitulo: 11 });
  faixas.forEach((q, i) => {
    const l = LAYOUT_GESTAO[i + 1];
    quadroTexto(ctx, slide, l, q, i % 2 === 0 ? CINZA : CLARO, { tamanhoTitulo: 11 });
    iconeCirculo(ctx.pres, slide, ICONES_GESTAO[i], GESTAO_ICONE_X + 0.5, l.card.y + l.card.h / 2, 0.95);
  });
  continuacoes(ctx, secao, s);
}

export function slidesMissao(ctx: ContextoDeck, s: SecaoTexto) {
  const secao = 'Informações cadastrais';
  const slide = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
  const [coligadas, ...mvv] = s.paginacao.principal;
  quadroTexto(ctx, slide, LAYOUT_MISSAO[0], coligadas, CLARO, { tamanhoTitulo: 11 });
  iconeCirculo(ctx.pres, slide, 'pizza', LAYOUT_MISSAO[0].card.x + 0.58, LAYOUT_MISSAO[0].card.y + 0.6, 0.72);
  const icones = ['missao', 'visao', 'valores'];
  mvv.forEach((q, i) => {
    const l = LAYOUT_MISSAO[i + 1];
    quadroTexto(ctx, slide, l, q, CINZA, { alinharCorpo: 'center', tituloCentro: true, tamanhoTitulo: 13 });
    iconeCirculo(ctx.pres, slide, icones[i], l.card.x + l.card.w / 2, l.card.y - 0.05, 0.95);
  });
  continuacoes(ctx, secao, s);
}

export function slidesAgriculturaModus(ctx: ContextoDeck, s: SecaoTexto) {
  const secao = 'Quadro de produção';
  for (let p = 0; p < 2; p++) {
    const slide = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
    s.paginacao.principal.slice(p * 4, p * 4 + 4).forEach((q, i) => {
      const l = LAYOUT_QUATRO_COLUNAS[i];
      const escuro = i % 2 === 0;
      quadroTexto(ctx, slide, l, q, escuro ? ESCURO : CINZA, { alinharCorpo: 'left' });
      numeroQuadro(ctx, slide, p * 4 + i + 1, l.card.x + 0.2, l.card.y - 0.25, escuro ? COR.preto : COR.cinzaClaro);
    });
  }
  continuacoes(ctx, secao, s);
}

export function slidesPecuariaModus(ctx: ContextoDeck, s: SecaoTexto & { taxaDesfrute: number | null }) {
  const secao = 'Quadro de produção';
  const qs = s.paginacao.principal;

  const a = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
  [0, 1, 2].forEach((i) => {
    const l = LAYOUT_PECUARIA_A[i];
    const estilo = i === 1 ? CINZA : CLARO;
    const deslocado = { ...l, titulo: { ...l.titulo, x: l.titulo.x + 0.7, w: l.titulo.w - 0.7 } };
    quadroTexto(ctx, a, deslocado, qs[i], estilo);
    numeroQuadro(ctx, a, i === 2 ? 4 : i + 1, l.card.x + 0.22, l.card.y + 0.14, estilo.fundo);
  });
  // Destaque da taxa de desfrute (único dado numérico do questionário).
  const d = PECUARIA_DESFRUTE;
  card(ctx.pres, a, d, { fundo: COR.cinzaClaro, raio: 0.06 });
  numeroQuadro(ctx, a, 3, d.x + 0.22, d.y + 0.14, COR.cinzaClaro);
  texto(a, 'Taxa de desfrute', { x: d.x + 0.9, y: d.y + 0.14, w: d.w - 1.0, h: 0.5 }, { tamanho: 12, negrito: true, maiusculas: true, cor: COR.cinzaEscuro, vertical: 'middle' });
  texto(a, s.taxaDesfrute === null ? '—' : `${numero(s.taxaDesfrute, s.taxaDesfrute % 1 === 0 ? 0 : 1)}%`, { x: d.x + 0.2, y: d.y + 0.75, w: d.w - 0.4, h: 1.25 }, {
    tamanho: 66,
    negrito: true,
    cor: s.taxaDesfrute === null ? COR.cinzaMedio : COR.preto,
    vertical: 'middle'
  });
  texto(a, s.taxaDesfrute === null ? 'Não informado.' : 'do rebanho é comercializado por ano', { x: d.x + 0.2, y: d.y + 2.05, w: d.w - 0.4, h: 0.5 }, {
    tamanho: 11,
    cor: COR.cinzaTexto,
    italico: s.taxaDesfrute === null
  });

  const b = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
  qs.slice(3, 7).forEach((q, i) => {
    const l = LAYOUT_DOIS_POR_DOIS[i];
    const deslocado = { ...l, titulo: { ...l.titulo, x: l.titulo.x + 0.7, w: l.titulo.w - 0.7 } };
    const estilo = i === 1 || i === 2 ? CINZA : CLARO;
    quadroTexto(ctx, b, deslocado, q, estilo);
    numeroQuadro(ctx, b, i + 5, l.card.x + 0.22, l.card.y + 0.14, estilo.fundo);
  });
  continuacoes(ctx, secao, s);
}

export function slidesGestaoFinanceira(ctx: ContextoDeck, s: SecaoTexto) {
  const secao = 'Gestão financeira';
  const slide = slideConteudo(ctx, secao, s.titulo, s.subtitulo);
  s.paginacao.principal.forEach((q, i) => {
    const l = LAYOUT_DOIS_POR_DOIS[i];
    const deslocado = { ...l, titulo: { ...l.titulo, x: l.titulo.x + 0.7, w: l.titulo.w - 0.7 } };
    const estilo = i === 1 || i === 2 ? CINZA : CLARO;
    quadroTexto(ctx, slide, deslocado, q, estilo);
    numeroQuadro(ctx, slide, i + 1, l.card.x + 0.22, l.card.y + 0.14, estilo.fundo);
  });
  continuacoes(ctx, secao, s);
}
