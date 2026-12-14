// Slides do Quadro de Produção com dados: Agricultura, Pecuária, Aves &
// Suínos e Consolidado.

import { paginarLista } from '../paginar';
import { emMilhoes, milhoes, percentual, safraCurta } from '../formatar';
import type { ApresentacaoDTO, ColunaPeriodo, CulturaQuadro, LinhaTabela } from '../tipos';
import {
  COR,
  cabecalhoPeriodos,
  card,
  celula,
  estiloGrafico,
  iconeCirculo,
  kpi,
  linhasPeriodos,
  tabela,
  texto,
  tituloSecao,
  type Celula,
  type Slide
} from './base';
import { slideConteudo, type ContextoDeck } from './deck';

const SECAO = 'Quadro de produção';
const X_TABELA = 1.85;
const W_TABELA = 10.95;
const W_ROTULO = 2.55;
const colW = (n: number) => [W_ROTULO, ...Array.from({ length: n }, () => (W_TABELA - W_ROTULO) / n)];

/** Bloco "painel lateral com ícone + tabela" (uma cultura / uma atividade). */
function blocoComPainel(
  ctx: ContextoDeck,
  slide: Slide,
  y: number,
  nome: string,
  iconeNome: string,
  colunas: ColunaPeriodo[],
  linhas: LinhaTabela[],
  rowH: number,
  comCabecalho: boolean
): number {
  const hCab = comCabecalho ? 0.42 : 0;
  const hCorpo = linhas.length * rowH;
  const rows: Celula[][] = [...(comCabecalho ? [cabecalhoPeriodos(colunas, ['Descrição'])] : []), ...linhasPeriodos(linhas, 8.5)];
  tabela(slide, rows, { x: X_TABELA, y, w: W_TABELA }, colW(colunas.length), [...(comCabecalho ? [hCab] : []), ...linhas.map(() => rowH)], `Tabela — ${nome}`);
  const painel = { x: 0.55, y: y + hCab + 0.04, w: 1.22, h: hCorpo - 0.08 };
  card(ctx.pres, slide, painel, { fundo: COR.cinzaClaro, raio: 0.08, semSombra: true });
  iconeCirculo(ctx.pres, slide, iconeNome, painel.x + painel.w / 2, painel.y + painel.h / 2 - 0.25, 0.7);
  texto(slide, nome, { x: painel.x, y: painel.y + painel.h / 2 + 0.15, w: painel.w, h: 0.5 }, { tamanho: 10, negrito: true, alinhar: 'center', margem: 0 });
  return y + hCab + hCorpo;
}

function cabecalhoComPainel(ctx: ContextoDeck, slide: Slide, colunas: ColunaPeriodo[], y: number, rotuloPainel: string, rotuloDescricao: string) {
  // Faixa do cabeçalho cobrindo também a coluna do painel (como no modelo).
  slide.addShape(ctx.pres.ShapeType.rect, { x: 0.55, y, w: X_TABELA - 0.55, h: 0.42, fill: { color: COR.preto }, line: { type: 'none' } });
  texto(slide, rotuloPainel, { x: 0.55, y, w: X_TABELA - 0.55, h: 0.42 }, { tamanho: 8.5, negrito: true, cor: COR.branco, alinhar: 'center', vertical: 'middle', margem: 0 });
  tabela(slide, [cabecalhoPeriodos(colunas, [rotuloDescricao])], { x: X_TABELA, y, w: W_TABELA }, colW(colunas.length), 0.42, 'Cabeçalho');
}

function tabelaTotais(slide: Slide, lavoura: ApresentacaoDTO['lavoura'], y: number) {
  tituloSecao(slide, 'Totais por safra', { x: 0.55, y, w: 5, h: 0.3 });
  const rows = [cabecalhoPeriodos(lavoura.colunas, ['Consolidado (todas as culturas)']), ...linhasPeriodos(lavoura.totais, 8.5)];
  tabela(slide, rows, { x: 0.55, y: y + 0.34, w: 12.25 }, [3.85, ...lavoura.colunas.map(() => 8.4 / lavoura.colunas.length)], [0.42, ...lavoura.totais.map(() => 0.28)], 'Totais por safra');
}

export function slidesLavoura(ctx: ContextoDeck, lavoura: ApresentacaoDTO['lavoura']) {
  const rowH = 0.232;
  const paginas = paginarLista<CulturaQuadro>(lavoura.culturas, 2);
  const totaisJuntos = paginas.length > 0 && paginas[paginas.length - 1].length === 1;

  paginas.forEach((culturas, p) => {
    const slide = slideConteudo(ctx, SECAO, 'Quadro de produção', 'Agricultura');
    cabecalhoComPainel(ctx, slide, lavoura.colunas, 1.32, 'Cultura', 'Descrição');
    let y = 1.74;
    culturas.forEach((c) => {
      y = blocoComPainel(ctx, slide, y, c.cultura, c.icone, lavoura.colunas, c.linhas, rowH, false) + 0.1;
    });
    if (totaisJuntos && p === paginas.length - 1) tabelaTotais(slide, lavoura, y + 0.1);
  });

  if (!totaisJuntos) {
    const slide = slideConteudo(ctx, SECAO, 'Quadro de produção', 'Agricultura');
    tabelaTotais(slide, lavoura, 1.3);
    card(ctx.pres, slide, { x: 0.55, y: 3.75, w: 12.25, h: 3.3 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
    tituloSecao(slide, 'Receita bruta × despesa por safra (R$ milhões)', { x: 0.8, y: 3.85, w: 8, h: 0.3 });
    const rotulos = lavoura.colunas.map((c) => safraCurta(c.rotulo));
    slide.addChart(
      ctx.pres.ChartType.bar,
      [
        { name: 'Receita bruta', labels: rotulos, values: lavoura.totaisNumericos.map((t) => emMilhoes(t.receitaBruta)) },
        { name: 'Despesa', labels: rotulos, values: lavoura.totaisNumericos.map((t) => emMilhoes(t.despesa)) }
      ],
      {
        ...estiloGrafico(),
        x: 0.75,
        y: 4.2,
        w: 11.9,
        h: 2.75,
        barDir: 'col',
        barGrouping: 'clustered',
        barGapWidthPct: 60,
        chartColors: [COR.preto, COR.terracota],
        showValue: true,
        dataLabelPosition: 'outEnd',
        dataLabelFormatCode: '#,##0.0',
        valAxisHidden: true,
        valGridLine: { style: 'none' },
        showLegend: true,
        legendPos: 'b',
        objectName: 'Receita × despesa da lavoura'
      }
    );
  }
}

function tabelaSecoes(slide: Slide, colunas: ColunaPeriodo[], secoes: { titulo: string; linhas: LinhaTabela[] }[], y: number, rowH: number, rotuloCabecalho: string, nome: string) {
  const linhas: LinhaTabela[] = secoes.flatMap((s) => [{ rotulo: s.titulo.toUpperCase(), valores: colunas.map(() => null), estilo: 'secao' as const }, ...s.linhas]);
  const rows = [cabecalhoPeriodos(colunas, [rotuloCabecalho], 8), ...linhasPeriodos(linhas, 8)];
  tabela(slide, rows, { x: 0.55, y, w: 12.25 }, [3.85, ...colunas.map(() => 8.4 / colunas.length)], [0.4, ...linhas.map(() => rowH)], nome);
  return y + 0.4 + linhas.length * rowH;
}

export function slidesPecuaria(ctx: ContextoDeck, pec: NonNullable<ApresentacaoDTO['pecuaria']>) {
  const a = slideConteudo(ctx, SECAO, 'Quadro de produção', 'Pecuária');
  tabelaSecoes(
    a,
    pec.colunas,
    [
      { titulo: 'Estoque do rebanho atual (quantidade)', linhas: pec.estoque },
      { titulo: 'Bovinos', linhas: pec.bovinos },
      { titulo: 'Custos de produção', linhas: pec.custos }
    ],
    1.25,
    0.226,
    'Categoria',
    'Pecuária — rebanho e custos'
  );

  const b = slideConteudo(ctx, SECAO, 'Quadro de produção', 'Pecuária');
  const y = tabelaSecoes(
    b,
    pec.colunas,
    [
      { titulo: 'Dados de confinamento', linhas: pec.confinamento },
      { titulo: 'Animais comercializados', linhas: pec.comercializados }
    ],
    1.22,
    0.2,
    'Categoria',
    'Pecuária — confinamento e comercialização'
  );
  tituloSecao(b, 'Resumo da pecuária', { x: 0.55, y: y + 0.08, w: 5, h: 0.28 });
  const rows = [cabecalhoPeriodos(pec.colunas, ['Resultado consolidado'], 8), ...linhasPeriodos(pec.resumo, 8)];
  tabela(b, rows, { x: 0.55, y: y + 0.38, w: 12.25 }, [3.85, ...pec.colunas.map(() => 8.4 / pec.colunas.length)], [0.36, ...pec.resumo.map(() => 0.2)], 'Resumo da pecuária');
}

export function slideAvesSuinos(ctx: ContextoDeck, av: NonNullable<ApresentacaoDTO['avesSuinos']>) {
  const slide = slideConteudo(ctx, SECAO, 'Quadro de produção', 'Aves & suínos');
  cabecalhoComPainel(ctx, slide, av.colunas, 1.32, 'Atividade', 'Indicador');
  let y = 1.74;
  for (const atividade of av.atividades) {
    // Uma atividade só: linhas mais altas, para o quadro não ficar com meio slide vazio.
    const rowH = av.atividades.length === 1 ? 0.5 : 0.29;
    y = blocoComPainel(ctx, slide, y, atividade.atividade, atividade.atividade === 'Avicultura' ? 'ave' : 'porco', av.colunas, atividade.linhas, rowH, false) + 0.1;
  }
}

export function slideConsolidado(ctx: ContextoDeck, c: ApresentacaoDTO['consolidado'], safra: string) {
  const slide = slideConteudo(ctx, SECAO, 'Quadro de produção', 'Consolidado');
  const cab = [
    celula('Safra', { bold: true, color: COR.branco, fill: { color: COR.preto }, fontSize: 9, align: 'left', valign: 'middle' }),
    ...c.colunas.map((col) =>
      celula(col.rotulo, { bold: true, color: col.status === 'Atual' ? 'C9D89A' : COR.branco, fill: { color: COR.preto }, fontSize: 9, align: 'right', valign: 'middle' })
    )
  ];
  const rows = [cab, ...linhasPeriodos(c.linhas, 9)];
  card(ctx.pres, slide, { x: 0.55, y: 1.3, w: 12.25, h: 0.38 + 4 * 0.31 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
  tabela(slide, rows, { x: 0.55, y: 1.3, w: 12.25 }, [3.85, ...c.colunas.map(() => 8.4 / c.colunas.length)], [0.38, 0.31, 0.31, 0.31, 0.31], 'Consolidado por safra');

  card(ctx.pres, slide, { x: 0.55, y: 3.1, w: 8.3, h: 3.85 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Evolução por safra (R$ milhões)', { x: 0.8, y: 3.2, w: 6, h: 0.3 });
  slide.addChart(
    ctx.pres.ChartType.bar,
    [
      { name: 'Receita total', labels: c.serie.map((s) => s.rotulo), values: c.serie.map((s) => emMilhoes(s.receita)) },
      { name: 'Resultado bruto', labels: c.serie.map((s) => s.rotulo), values: c.serie.map((s) => emMilhoes(s.resultado)) }
    ],
    {
      ...estiloGrafico(),
      x: 0.7,
      y: 3.55,
      w: 8.0,
      h: 3.3,
      barDir: 'col',
      barGrouping: 'clustered',
      barGapWidthPct: 70,
      chartColors: [COR.preto, COR.olivaPalido],
      showValue: true,
      dataLabelPosition: 'outEnd',
      dataLabelFormatCode: '#,##0.0',
      valAxisHidden: true,
      valGridLine: { style: 'none' },
      showLegend: true,
      legendPos: 'b',
      objectName: 'Evolução por safra'
    }
  );

  const s = safraCurta(safra);
  kpi(ctx.pres, slide, { x: 9.1, y: 3.1, w: 3.7, h: 1.2 }, { rotulo: `Receita total ${s}`, valor: milhoes(c.kpisSafra.receita) }, 'preto', 22);
  kpi(ctx.pres, slide, { x: 9.1, y: 4.42, w: 3.7, h: 1.2 }, { rotulo: `Resultado bruto ${s}`, valor: milhoes(c.kpisSafra.resultado) }, 'cinza', 22);
  kpi(ctx.pres, slide, { x: 9.1, y: 5.74, w: 3.7, h: 1.2 }, { rotulo: `Margem bruta ${s}`, valor: percentual(c.kpisSafra.margem, 0) }, 'branco', 22);
  texto(
    slide,
    'Lavoura (todas as culturas) + Bovinocultura + Avicultura + Suinocultura. A pecuária é atividade de ano civil: cada coluna usa 50% do ano civil de início da safra + 50% do ano civil seguinte.',
    { x: 0.55, y: 7.0, w: 11.5, h: 0.32 },
    { tamanho: 7.5, italico: true, cor: COR.cinzaTexto, margem: 0 }
  );
}
