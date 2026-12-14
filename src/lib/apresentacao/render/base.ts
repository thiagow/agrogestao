// Primitivos visuais da Apresentação do Grupo — réplica do modelo "Terra
// Partners – Design v2": aba de título preta trapezoidal, cards arredondados
// com sombra leve, tabelas de cabeçalho preto zebradas, badges de status,
// roscas em preto/oliva. Fonte única: Century Gothic (a do modelo).

import type PptxGenJS from 'pptxgenjs';
import { ICONES_PNG_BASE64, type IconeApresentacao } from '../icones';
import type { LinhaTabela, ColunaPeriodo, KpiValor } from '../tipos';
import type { StatusIndicador } from '@/types';
import { MARGEM_TEXTO_PT, type Retangulo } from '../layout';

export type Pres = PptxGenJS;
export type Slide = PptxGenJS.Slide;

export const FONTE = 'Century Gothic';
/** Idioma do texto — sem isso o pptxgenjs grava en-US e o PowerPoint marca todo o português como erro. */
export const IDIOMA = 'pt-BR';

export const COR = {
  preto: '000000',
  grafite: '1A1A1A',
  cinzaEscuro: '404040',
  cinzaTexto: '595959',
  cinzaMedio: '8C8C8C',
  cinzaClaro: 'D9D9D9',
  cinzaCard: 'E5E5E5',
  zebra: 'F2F2F2',
  fundo: 'FAFAFA',
  branco: 'FFFFFF',
  oliva: '55702F',
  olivaMedio: '9DAE6B',
  olivaPalido: 'E2E7C6',
  receita: '1E7B34',
  despesa: 'C00000',
  terracota: 'B5473F',
  creme: 'F5E6B8'
} as const;

/** Badge de status — paleta do modelo, mantendo a semântica de 5 níveis do app (Excelente verde, Bom verde-claro, Adequado azul, Atenção laranja, Crítico vermelho). */
export const COR_STATUS: Record<StatusIndicador, { fundo: string; texto: string }> = {
  Excelente: { fundo: COR.oliva, texto: COR.branco },
  Bom: { fundo: COR.olivaMedio, texto: COR.branco },
  Adequado: { fundo: '5F6A78', texto: COR.branco },
  Atenção: { fundo: 'D9822B', texto: COR.branco },
  Crítico: { fundo: 'A0392E', texto: COR.branco },
  'Sem dados': { fundo: 'BFBFBF', texto: COR.grafite }
};

export const sombra = (): PptxGenJS.ShadowProps => ({ type: 'outer', color: '000000', opacity: 0.12, blur: 6, offset: 1.5, angle: 90 });

// ── Texto ──────────────────────────────────────────────────────────────────

export interface OpcoesTexto {
  tamanho?: number;
  negrito?: boolean;
  italico?: boolean;
  cor?: string;
  alinhar?: 'left' | 'center' | 'right' | 'justify';
  vertical?: 'top' | 'middle' | 'bottom';
  maiusculas?: boolean;
  margem?: number;
  nome?: string;
  espacamentoLinha?: number;
}

export function texto(slide: Slide, conteudo: string | PptxGenJS.TextProps[], r: Retangulo, o: OpcoesTexto = {}) {
  slide.addText(typeof conteudo === 'string' && o.maiusculas ? conteudo.toUpperCase() : conteudo, {
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
    fontFace: FONTE,
    fontSize: o.tamanho ?? 10,
    bold: o.negrito ?? false,
    italic: o.italico ?? false,
    color: o.cor ?? COR.grafite,
    align: o.alinhar ?? 'left',
    valign: o.vertical ?? 'top',
    margin: o.margem ?? MARGEM_TEXTO_PT,
    lang: IDIOMA,
    isTextBox: true,
    fit: 'none',
    lineSpacingMultiple: o.espacamentoLinha,
    objectName: o.nome
  });
}

// ── Formas ─────────────────────────────────────────────────────────────────

export function card(pres: Pres, slide: Slide, r: Retangulo, o: { fundo?: string; borda?: string; raio?: number; semSombra?: boolean; nome?: string } = {}) {
  slide.addShape(pres.ShapeType.roundRect, {
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
    rectRadius: o.raio ?? 0.08,
    fill: { color: o.fundo ?? COR.branco },
    line: o.borda ? { color: o.borda, width: 0.75 } : { type: 'none' },
    shadow: o.semSombra ? undefined : sombra(),
    objectName: o.nome
  });
}

export function retangulo(pres: Pres, slide: Slide, r: Retangulo, cor: string) {
  slide.addShape(pres.ShapeType.rect, { x: r.x, y: r.y, w: r.w, h: r.h, fill: { color: cor }, line: { type: 'none' } });
}

/** Aba de título preta trapezoidal (canto superior esquerdo) — elemento-assinatura do modelo. */
export function abaTitulo(pres: Pres, slide: Slide) {
  const w = 4.62;
  const h = 0.84;
  // custGeom existe no runtime do pptxgenjs 4.0.1, mas falta no enum da tipagem.
  slide.addShape('custGeom' as PptxGenJS.ShapeType, {
    x: 0.29,
    y: 0.28,
    w,
    h,
    fill: { color: COR.preto },
    line: { type: 'none' },
    objectName: 'Aba de título',
    points: [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w - 0.34, y: h - 0.12 },
      { x: w - 0.52, y: h, curve: { type: 'quadratic', x1: w - 0.4, y1: h } },
      { x: 0, y: h },
      { close: true }
    ]
  });
}

export function icone(slide: Slide, nome: string, r: Retangulo, cor: 'preto' | 'branco' = 'preto') {
  const chave = `${nome}-${cor}` as IconeApresentacao;
  const dado = ICONES_PNG_BASE64[chave] ?? ICONES_PNG_BASE64[`sprout-${cor}` as IconeApresentacao];
  slide.addImage({ data: `image/png;base64,${dado}`, x: r.x, y: r.y, w: r.w, h: r.h, altText: nome });
}

/** Ícone dentro de um círculo (branco com ícone preto, ou preto com ícone branco). */
export function iconeCirculo(pres: Pres, slide: Slide, nome: string, cx: number, cy: number, d: number, invertido = false) {
  slide.addShape(pres.ShapeType.ellipse, {
    x: cx - d / 2,
    y: cy - d / 2,
    w: d,
    h: d,
    fill: { color: invertido ? COR.preto : COR.branco },
    line: { type: 'none' },
    shadow: sombra()
  });
  const i = d * 0.52;
  icone(slide, nome, { x: cx - i / 2, y: cy - i / 2, w: i, h: i }, invertido ? 'branco' : 'preto');
}

export function badge(pres: Pres, slide: Slide, rotulo: string, r: Retangulo, fundo: string, cor: string, tamanho = 8) {
  slide.addShape(pres.ShapeType.roundRect, { x: r.x, y: r.y, w: r.w, h: r.h, rectRadius: 0.5, fill: { color: fundo }, line: { type: 'none' } });
  texto(slide, rotulo.toUpperCase(), r, { tamanho, negrito: true, cor, alinhar: 'center', vertical: 'middle', margem: 0 });
}

export function badgeStatus(pres: Pres, slide: Slide, status: StatusIndicador, r: Retangulo) {
  const c = COR_STATUS[status];
  badge(pres, slide, status, r, c.fundo, c.texto);
}

/** Título de seção em caixa alta (ex.: "LISTA DE FORNECEDORES"). */
export function tituloSecao(slide: Slide, rotulo: string, r: Retangulo, cor: string = COR.grafite) {
  texto(slide, rotulo, r, { tamanho: 12, negrito: true, cor, maiusculas: true, vertical: 'middle', margem: 0 });
}

// ── KPI ────────────────────────────────────────────────────────────────────

export type EstiloKpi = 'branco' | 'cinza' | 'preto';

const COR_VALOR: Record<NonNullable<KpiValor['tom']>, string> = {
  normal: COR.grafite,
  receita: COR.receita,
  despesa: COR.despesa,
  destaque: COR.preto
};

export function kpi(pres: Pres, slide: Slide, r: Retangulo, k: KpiValor, estilo: EstiloKpi = 'branco', tamanhoValor = 20, tamanhoDetalhe = 8) {
  const fundo = estilo === 'preto' ? COR.preto : estilo === 'cinza' ? COR.cinzaClaro : COR.branco;
  card(pres, slide, r, { fundo, borda: estilo === 'branco' ? COR.cinzaCard : undefined });
  const corTexto = estilo === 'preto' ? COR.branco : COR.grafite;
  const pad = 0.16;
  texto(slide, k.rotulo, { x: r.x + pad, y: r.y + 0.12, w: r.w - pad * 2, h: 0.26 }, { tamanho: 9, negrito: true, cor: corTexto, maiusculas: true, margem: 0 });
  texto(slide, k.valor, { x: r.x + pad, y: r.y + 0.36, w: r.w - pad * 2, h: 0.46 }, {
    tamanho: tamanhoValor,
    negrito: true,
    cor: estilo === 'preto' ? COR.branco : COR_VALOR[k.tom ?? 'normal'],
    vertical: 'middle',
    margem: 0
  });
  if (k.detalhe)
    texto(slide, k.detalhe, { x: r.x + pad, y: r.y + 0.8, w: r.w - pad * 2, h: r.h - 0.84 }, {
      tamanho: tamanhoDetalhe,
      cor: estilo === 'preto' ? 'D9D9D9' : COR.cinzaTexto,
      margem: 0
    });
}

// ── Tabelas ────────────────────────────────────────────────────────────────

export type Celula = PptxGenJS.TableCell;

export const celula = (text: string, options: PptxGenJS.TableCellProps = {}): Celula => ({ text, options: { lang: IDIOMA, ...options } });

const COR_ESTILO: Record<NonNullable<LinhaTabela['estilo']>, { cor: string; negrito: boolean; italico?: boolean }> = {
  normal: { cor: COR.grafite, negrito: false },
  destaque: { cor: COR.preto, negrito: true },
  receita: { cor: COR.receita, negrito: true },
  despesa: { cor: COR.despesa, negrito: true },
  resultado: { cor: COR.preto, negrito: true },
  secao: { cor: COR.preto, negrito: true },
  sub: { cor: COR.cinzaTexto, negrito: false, italico: false }
};

export function cabecalhoPeriodos(colunas: ColunaPeriodo[], rotulos: string[], tamanho = 8.5): Celula[] {
  const base = { bold: true, color: COR.branco, fill: { color: COR.preto }, fontFace: FONTE, fontSize: tamanho, valign: 'middle' as const };
  return [
    ...rotulos.map((t) => celula(t, { ...base, align: 'left' })),
    ...colunas.map((c) =>
      celula(`${c.rotulo}\n${c.status}`, {
        ...base,
        align: 'right',
        color: c.status === 'Atual' ? 'C9D89A' : COR.branco
      })
    )
  ];
}

/** Linhas de dados por período (Quadro de Produção, Pecuária…), zebradas, com estilo por linha. */
export function linhasPeriodos(linhas: LinhaTabela[], tamanho = 8.5, zebraInicio = 0, prefixo: Celula[] = []): Celula[][] {
  return linhas.map((l, i) => {
    const e = COR_ESTILO[l.estilo ?? 'normal'];
    const fill = { color: l.estilo === 'secao' ? COR.cinzaClaro : (i + zebraInicio) % 2 === 1 ? COR.zebra : COR.branco };
    const comum = { fontFace: FONTE, fontSize: tamanho, fill, valign: 'middle' as const };
    return [
      ...prefixo,
      celula(l.rotulo, { ...comum, bold: e.negrito, color: l.estilo === 'sub' ? COR.cinzaTexto : e.cor, align: 'left', margin: [0.02, 0.06, 0.02, l.estilo === 'sub' ? 0.2 : 0.08] }),
      ...l.valores.map((v) =>
        celula(l.estilo === 'secao' ? v ?? '' : v ?? '—', {
          ...comum,
          bold: e.negrito,
          color: v === null ? COR.cinzaMedio : e.cor,
          align: 'right',
          margin: [0.02, 0.08, 0.02, 0.04]
        })
      )
    ];
  });
}

export function tabela(slide: Slide, linhas: Celula[][], r: Pick<Retangulo, 'x' | 'y' | 'w'>, colW: number[], rowH: number | number[], nome?: string) {
  slide.addTable(linhas, {
    x: r.x,
    y: r.y,
    w: r.w,
    colW,
    rowH,
    fontFace: FONTE,
    border: { type: 'none' },
    autoPage: false,
    objectName: nome
  });
}

export const cabecalho = (rotulos: string[], alinhamentos: ('left' | 'center' | 'right')[], tamanho = 8.5): Celula[] =>
  rotulos.map((t, i) =>
    celula(t, { bold: true, color: COR.branco, fill: { color: COR.preto }, fontFace: FONTE, fontSize: tamanho, align: alinhamentos[i] ?? 'left', valign: 'middle' })
  );

export function linhaSimples(
  valores: string[],
  alinhamentos: ('left' | 'center' | 'right')[],
  i: number,
  o: { tamanho?: number; negritoColunas?: number[]; fundo?: string; negrito?: boolean; cores?: (string | undefined)[] } = {}
): Celula[] {
  const fill = { color: o.fundo ?? (i % 2 === 1 ? COR.zebra : COR.branco) };
  return valores.map((v, c) =>
    celula(v, {
      fontFace: FONTE,
      fontSize: o.tamanho ?? 8.5,
      fill,
      color: o.cores?.[c] ?? COR.grafite,
      bold: o.negrito || (o.negritoColunas?.includes(c) ?? false),
      align: alinhamentos[c] ?? 'left',
      valign: 'middle'
    })
  );
}

// ── Gráficos ───────────────────────────────────────────────────────────────

/** Estilo comum dos gráficos: Century Gothic, eixos discretos, sem moldura. */
export function estiloGrafico(): PptxGenJS.IChartOpts {
  return {
    catAxisLabelFontFace: FONTE,
    valAxisLabelFontFace: FONTE,
    dataLabelFontFace: FONTE,
    legendFontFace: FONTE,
    titleFontFace: FONTE,
    catAxisLabelFontSize: 8,
    valAxisLabelFontSize: 8,
    dataLabelFontSize: 8,
    legendFontSize: 8,
    catAxisLabelColor: COR.cinzaTexto,
    valAxisLabelColor: COR.cinzaTexto,
    dataLabelColor: COR.grafite,
    catAxisLineShow: false,
    valAxisLineShow: false,
    valGridLine: { color: 'E6E6E6', size: 0.5 },
    catGridLine: { style: 'none' }
  };
}

/** Rosca nativa (editável) + rótulos externos com percentual e valor, no estilo do modelo. */
export function rosca(
  pres: Pres,
  slide: Slide,
  fatias: { rotulo: string; valor: number; detalhe: string }[],
  centro: { cx: number; cy: number; d: number },
  cores: string[],
  ladoRotulos: ('esquerda' | 'direita')[]
) {
  const total = fatias.reduce((s, f) => s + f.valor, 0);
  if (total <= 0) return;
  slide.addChart(pres.ChartType.doughnut, [{ name: 'Composição', labels: fatias.map((f) => f.rotulo), values: fatias.map((f) => f.valor) }], {
    x: centro.cx - centro.d / 2,
    y: centro.cy - centro.d / 2,
    w: centro.d,
    h: centro.d,
    holeSize: 72,
    chartColors: cores,
    showLegend: false,
    showValue: false,
    showPercent: false,
    showLabel: false,
    dataBorder: { pt: 1.5, color: COR.branco },
    objectName: 'Rosca'
  });
  const visiveis = fatias.slice(0, 4);
  const porLado = { esquerda: 0, direita: 0 };
  visiveis.forEach((f, i) => {
    const lado = ladoRotulos[i] ?? (i % 2 === 0 ? 'direita' : 'esquerda');
    const n = porLado[lado]++;
    const x = lado === 'direita' ? centro.cx + centro.d / 2 + 0.12 : centro.cx - centro.d / 2 - 1.62;
    const y = centro.cy - centro.d / 2 + n * 0.95;
    const alinhar = lado === 'direita' ? 'left' : 'right';
    const pct = Math.round((f.valor / total) * 100);
    texto(slide, f.rotulo, { x, y, w: 1.5, h: 0.32 }, { tamanho: 8, negrito: true, maiusculas: true, alinhar, vertical: 'bottom', margem: 0 });
    texto(slide, `${pct}%`, { x, y: y + 0.3, w: 1.5, h: 0.36 }, { tamanho: 18, negrito: true, cor: cores[i] === COR.preto ? COR.preto : COR.oliva, alinhar, margem: 0 });
    texto(slide, f.detalhe, { x, y: y + 0.64, w: 1.5, h: 0.22 }, { tamanho: 8, cor: COR.cinzaTexto, alinhar, margem: 0 });
  });
}
