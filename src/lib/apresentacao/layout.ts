// Geometria dos slides de texto da Apresentação do Grupo, em polegadas
// (slide 16:9 de 13,333" × 7,5", medido do modelo "Terra Partners – Design v2").
// Fonte única: a paginação (dto.ts, pura) e o desenho (render/*.ts) leem daqui,
// então o que a paginação estima que cabe é exatamente a caixa desenhada.

import type { CaixaTexto } from './paginar';

export const SLIDE_W = 13.333;
export const SLIDE_H = 7.5;

/** Margem interna padrão de uma caixa de texto (pptxgenjs `margin`), em pt. */
export const MARGEM_TEXTO_PT = 4;
const margemIn = (MARGEM_TEXTO_PT * 2) / 72;

function caixa(larguraIn: number, alturaIn: number, fontePt: number): CaixaTexto {
  return { larguraIn: larguraIn - margemIn, alturaIn: alturaIn - margemIn, fontePt };
}

export interface Retangulo {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Quadro de texto: card, área do título e área do corpo. */
export interface QuadroLayout {
  card: Retangulo;
  titulo: Retangulo;
  corpo: Retangulo;
  fontePt: number;
}

function quadro(card: Retangulo, alturaTitulo: number, fontePt: number, padX = 0.22, padTop = 0.12, padBottom = 0.16): QuadroLayout {
  const titulo = { x: card.x + padX, y: card.y + padTop, w: card.w - padX * 2, h: alturaTitulo };
  const corpo = {
    x: card.x + padX,
    y: titulo.y + titulo.h + 0.04,
    w: card.w - padX * 2,
    h: card.h - padTop - alturaTitulo - 0.04 - padBottom
  };
  return { card, titulo, corpo, fontePt };
}

export const caixaDoQuadro = (q: QuadroLayout): CaixaTexto => caixa(q.corpo.w, q.corpo.h, q.fontePt);

// ── Histórico (2×2) ─────────────────────────────────────────────────────────
export const LAYOUT_HISTORICO: QuadroLayout[] = [
  quadro({ x: 0.45, y: 1.35, w: 6.1, h: 2.85 }, 0.34, 10),
  quadro({ x: 6.78, y: 1.35, w: 6.1, h: 2.85 }, 0.34, 10),
  quadro({ x: 0.45, y: 4.35, w: 6.1, h: 2.85 }, 0.34, 10),
  quadro({ x: 6.78, y: 4.35, w: 6.1, h: 2.85 }, 0.34, 10)
];

// ── Gestão e Sucessão: 1 quadro alto à esquerda + 4 faixas com ícone à direita ─
export const LAYOUT_GESTAO: QuadroLayout[] = [
  quadro({ x: 0.55, y: 1.55, w: 4.45, h: 5.5 }, 0.5, 11, 0.25, 0.25, 0.25),
  ...[1.35, 2.78, 4.21, 5.64].map((y) => quadro({ x: 6.15, y, w: 6.7, h: 1.33 }, 0.3, 10, 0.4, 0.06, 0.08))
];
/** Círculo do ícone de cada faixa da Gestão. */
export const GESTAO_ICONE_X = 5.4;

// ── Participações + Missão/Visão/Valores ────────────────────────────────────
export const LAYOUT_MISSAO: QuadroLayout[] = [
  quadro({ x: 0.65, y: 1.25, w: 12.0, h: 1.65 }, 0.3, 10, 1.15, 0.14, 0.12),
  ...[0.9, 5.06, 9.22].map((x) => quadro({ x, y: 3.55, w: 3.2, h: 3.65 }, 0.4, 11, 0.18, 0.55, 0.16))
];

// ── Modus Operandi Agricultura: 4 colunas numeradas por slide ───────────────
const COLUNAS_X = [0.62, 3.76, 6.9, 10.04];
export const LAYOUT_QUATRO_COLUNAS: QuadroLayout[] = COLUNAS_X.map((x) =>
  quadro({ x, y: 2.05, w: 2.95, h: 4.75 }, 0.62, 10, 0.2, 0.45, 0.18)
);

// ── Modus Operandi Pecuária / Gestão Financeira: 2×2 numerado ──────────────
export const LAYOUT_DOIS_POR_DOIS: QuadroLayout[] = [
  quadro({ x: 0.55, y: 1.25, w: 6.0, h: 2.85 }, 0.42, 10, 0.25, 0.18, 0.16),
  quadro({ x: 6.78, y: 1.25, w: 6.0, h: 2.85 }, 0.42, 10, 0.25, 0.18, 0.16),
  quadro({ x: 0.55, y: 4.35, w: 6.0, h: 2.85 }, 0.42, 10, 0.25, 0.18, 0.16),
  quadro({ x: 6.78, y: 4.35, w: 6.0, h: 2.85 }, 0.42, 10, 0.25, 0.18, 0.16)
];

/** 1º slide de Pecuária (Modus Operandi): quadros 1, 2 e 4; o 3º lugar é o destaque da taxa de desfrute. */
export const LAYOUT_PECUARIA_A: QuadroLayout[] = [
  LAYOUT_DOIS_POR_DOIS[0],
  LAYOUT_DOIS_POR_DOIS[1],
  quadro({ x: 4.4, y: 4.35, w: 8.38, h: 2.85 }, 0.42, 10, 0.25, 0.18, 0.16)
];
export const PECUARIA_DESFRUTE: Retangulo = { x: 0.55, y: 4.35, w: 3.6, h: 2.85 };

// ── Slide de continuação: blocos empilhados num card de largura total ───────
export const CONTINUACAO_CARD: Retangulo = { x: 0.55, y: 1.3, w: 12.25, h: 5.75 };
export const CONTINUACAO_FONTE_PT = 10;
export const CAIXA_CONTINUACAO: CaixaTexto = caixa(CONTINUACAO_CARD.w - 0.5, CONTINUACAO_CARD.h - 0.4, CONTINUACAO_FONTE_PT);

export const caixasDe = (layouts: QuadroLayout[]): CaixaTexto[] => layouts.map(caixaDoQuadro);
