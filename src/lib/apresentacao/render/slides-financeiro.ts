// Slides financeiros: Fluxo de Safra, Comercialização, Análise Financeira
// (Balanço, DRE/PL, Indicadores) e Fluxo Mensal.

import type PptxGenJS from 'pptxgenjs';
import { emMilhoes, milhoes, moeda, numero, percentual, safraCurta } from '../formatar';
import type { ApresentacaoDTO } from '../tipos';
import type { BalancoCalculado, StatusIndiceCobertura } from '@/types';
import {
  COR,
  COR_STATUS,
  badge,
  badgeStatus,
  cabecalho,
  card,
  celula,
  estiloGrafico,
  iconeCirculo,
  kpi,
  linhaSimples,
  tabela,
  texto,
  tituloSecao,
  type Celula,
  type Slide
} from './base';
import { slideConteudo, type ContextoDeck } from './deck';

type Al = 'left' | 'center' | 'right';
const negativo = (v: number) => `(${moeda(Math.abs(v))})`;

/** Selo do índice de cobertura — mesmo critério da tela de Fluxo de Safra (Saudável ≥ 1,2x · Atenção ≥ 1,0x · Crítico < 1,0x). */
const SELO_COBERTURA: Record<StatusIndiceCobertura, { fundo: string; texto: string; frase: string }> = {
  Saudável: { fundo: COR_STATUS.Excelente.fundo, texto: COR.branco, frase: '✓ Produtor com boa capacidade de pagamento — bancabilidade sólida' },
  Atenção: { fundo: COR_STATUS.Atenção.fundo, texto: COR.branco, frase: 'Atenção à capacidade de pagamento da safra' },
  Crítico: { fundo: COR_STATUS.Crítico.fundo, texto: COR.branco, frase: 'Capacidade de pagamento crítica — requer estruturação de financiamento' }
};

// ── Fluxo de Safra ─────────────────────────────────────────────────────────

export function slideFluxoSafra(ctx: ContextoDeck, f: ApresentacaoDTO['fluxoSafra']) {
  const cols = f.colunas;
  const titulo = cols.map((c) => c.safra).join(' e ');
  const slide = slideConteudo(ctx, 'Fluxo de safra', 'Fluxo de safra', titulo);

  const linhasKpi = (vals: string[], cor?: (i: number) => string) =>
    cols.flatMap((c, i) => [
      { text: `${c.safra}  `, options: { fontSize: 8, color: COR.cinzaTexto } },
      { text: vals[i], options: { fontSize: 15, bold: true, color: cor ? cor(i) : COR.preto, breakLine: i < cols.length - 1 } }
    ]);
  const kpiDuplo = (x: number, rotulo: string, conteudo: ReturnType<typeof linhasKpi>, rodape: string, fundo = COR.branco) => {
    card(ctx.pres, slide, { x, y: 1.22, w: 2.95, h: 1.12 }, { fundo, borda: fundo === COR.branco ? COR.cinzaCard : undefined, raio: 0.08 });
    texto(slide, rotulo, { x: x + 0.15, y: 1.28, w: 2.7, h: 0.24 }, { tamanho: 9, negrito: true, maiusculas: true, cor: fundo === COR.branco ? COR.grafite : COR.branco, margem: 0 });
    texto(slide, conteudo, { x: x + 0.15, y: 1.52, w: 2.7, h: 0.58 }, { vertical: 'middle', margem: 0, alinhar: 'left' });
    texto(slide, rodape, { x: x + 0.15, y: 2.1, w: 2.7, h: 0.2 }, { tamanho: 7, cor: fundo === COR.branco ? COR.cinzaTexto : 'E8E8E8', margem: 0 });
  };
  kpiDuplo(0.55, 'Receita projetada', linhasKpi(cols.map((c) => moeda(c.calculado.totalEntradas))), 'Entradas totais da safra');
  kpiDuplo(3.65, 'Total de saídas', linhasKpi(cols.map((c) => moeda(c.calculado.totalSaidas)), () => COR.terracota), 'Custos + dívidas + despesas');
  kpiDuplo(
    6.75,
    'Fluxo líquido',
    linhasKpi(cols.map((c) => moeda(c.calculado.fluxoLiquido)), (i) => (cols[i].calculado.fluxoLiquido >= 0 ? COR.receita : COR.despesa)),
    cols.every((c) => c.calculado.fluxoLiquido >= 0) ? 'Superávit em todas as safras exibidas' : 'Há safra com déficit'
  );
  card(ctx.pres, slide, { x: 9.85, y: 1.22, w: 2.95, h: 1.12 }, { fundo: COR.cinzaMedio, raio: 0.08 });
  texto(slide, 'ÍNDICE DE COBERTURA', { x: 10.0, y: 1.28, w: 2.7, h: 0.24 }, { tamanho: 9, negrito: true, cor: COR.branco, margem: 0 });
  cols.forEach((c, i) => {
    const y = 1.54 + i * 0.27;
    texto(slide, [
      { text: `${c.safra}  `, options: { fontSize: 8, color: 'F2F2F2' } },
      { text: `${numero(c.calculado.indiceCobertura, 2)}x`, options: { fontSize: 14, bold: true, color: COR.branco } }
    ], { x: 10.0, y, w: 1.85, h: 0.27 }, { vertical: 'middle', margem: 0 });
    const selo = SELO_COBERTURA[c.calculado.statusCobertura];
    badge(ctx.pres, slide, c.calculado.statusCobertura, { x: 11.75, y: y + 0.04, w: 0.95, h: 0.2 }, selo.fundo, selo.texto, 7);
  });
  texto(slide, 'Saudável ≥ 1,2x · Atenção ≥ 1,0x · Crítico < 1,0x', { x: 10.0, y: 2.1, w: 2.7, h: 0.2 }, { tamanho: 7, cor: 'F2F2F2', margem: 0 });

  // Demonstrativo.
  const al: Al[] = ['left', ...cols.map(() => 'right' as Al)];
  const cab = cabecalho(['', ...cols.map((c) => `Safra ${c.safra}`)], al);
  const grupo = (rotulo: string, vals: number[], neg: boolean): Celula[] =>
    linhaSimples([rotulo, ...vals.map((v) => (neg ? negativo(v) : moeda(v)))], al, 0, { negrito: true, fundo: COR.cinzaCard, tamanho: 8 });
  const item = (rotulo: string, vals: (number | null)[], neg: boolean, i: number): Celula[] =>
    linhaSimples([rotulo, ...vals.map((v) => (v === null ? 'indisponível' : neg ? negativo(v) : moeda(v)))], al, i, { tamanho: 8, cores: [undefined, ...vals.map((v) => (v === null ? COR.cinzaMedio : undefined))] });

  // Linhas na mesma ordem da tela; itens manuais só aparecem na coluna em que existem.
  const idsEntrada = Array.from(new Set(cols.flatMap((c) => c.calculado.entradas.map((l) => l.id))));
  const idsSaida = Array.from(new Set(cols.flatMap((c) => c.calculado.saidas.map((l) => l.id))));
  const valorDe = (lista: 'entradas' | 'saidas', id: string) =>
    cols.map((c) => {
      const l = c.calculado[lista].find((x) => x.id === id);
      return l ? l.valor : 0;
    });
  const rotuloDe = (lista: 'entradas' | 'saidas', id: string) => cols.map((c) => c.calculado[lista].find((x) => x.id === id)?.label).find(Boolean) ?? id;

  const rows: Celula[][] = [
    cab,
    grupo('(+) ENTRADAS', cols.map((c) => c.calculado.totalEntradas), false),
    ...idsEntrada.map((id, i) => item(rotuloDe('entradas', id), valorDe('entradas', id), false, i)),
    grupo('(–) SAÍDAS', cols.map((c) => c.calculado.totalSaidas), true),
    ...idsSaida.map((id, i) => item(rotuloDe('saidas', id), valorDe('saidas', id), true, i)),
    grupo('= FLUXO DE CAIXA LÍQUIDO', cols.map((c) => c.calculado.fluxoLiquido), false),
    linhaSimples(['ESTRUTURA DE FINANCIAMENTO NECESSÁRIA', ...cols.map(() => '')], al, 0, { negrito: true, fundo: COR.cinzaCard, tamanho: 8 }),
    item('Total de recursos a estruturar (bancos CP + LP + fornecedores)', cols.map((c) => c.calculado.totalRecursosEstruturar), false, 0)
  ];
  const rowH = Math.min(0.235, 4.35 / rows.length);
  card(ctx.pres, slide, { x: 0.55, y: 2.5, w: 7.5, h: 4.55 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Demonstrativo de fluxo de safra', { x: 0.7, y: 2.56, w: 6, h: 0.28 });
  tabela(slide, rows, { x: 0.65, y: 2.88, w: 7.3 }, [3.7, ...cols.map(() => 3.6 / cols.length)], rows.map(() => rowH), 'Demonstrativo de fluxo de safra');

  // Composição (barras).
  card(ctx.pres, slide, { x: 8.25, y: 2.5, w: 4.55, h: 2.15 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Composição do fluxo (R$ milhões)', { x: 8.4, y: 2.56, w: 4.2, h: 0.28 });
  const rotulos = cols.map((c) => `Safra ${c.safra}`);
  slide.addChart(
    ctx.pres.ChartType.bar,
    [
      { name: 'Entradas', labels: rotulos, values: cols.map((c) => emMilhoes(c.calculado.totalEntradas)) },
      { name: 'Saídas', labels: rotulos, values: cols.map((c) => emMilhoes(c.calculado.totalSaidas)) },
      { name: 'Fluxo líquido', labels: rotulos, values: cols.map((c) => emMilhoes(c.calculado.fluxoLiquido)) }
    ],
    {
      ...estiloGrafico(),
      x: 8.35,
      y: 2.86,
      w: 4.35,
      h: 1.75,
      barDir: 'col',
      barGrouping: 'clustered',
      barGapWidthPct: 50,
      chartColors: [COR.preto, COR.terracota, COR.olivaPalido],
      showValue: true,
      dataLabelPosition: 'outEnd',
      dataLabelFormatCode: '#,##0.0',
      valAxisHidden: true,
      valGridLine: { style: 'none' },
      showLegend: true,
      legendPos: 'r',
      catAxisLabelPos: 'low',
      objectName: 'Composição do fluxo'
    }
  );

  // Análise — próxima safra, com selo coerente com o índice de cobertura (desvio deliberado do modelo).
  card(ctx.pres, slide, { x: 8.25, y: 4.8, w: 4.55, h: 2.25 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Análise — próxima safra', { x: 8.4, y: 4.86, w: 4.2, h: 0.28 });
  const alA: Al[] = ['left', ...cols.map(() => 'right' as Al)];
  const rowsA = [
    linhaSimples(['', ...cols.map((c) => `Safra ${c.safra}`)], alA, 0, { negrito: true, tamanho: 7.5, fundo: COR.branco }),
    linhaSimples(['Fluxo disponível', ...cols.map((c) => moeda(c.calculado.fluxoLiquido))], alA, 1, { tamanho: 7.5 }),
    linhaSimples(['Custo projetado da safra', ...cols.map((c) => moeda(c.calculado.custoProximaSafra))], alA, 0, { tamanho: 7.5 }),
    linhaSimples(['Déficit / superávit', ...cols.map((c) => moeda(c.calculado.deficitSuperavitProximaSafra))], alA, 1, {
      tamanho: 7.5,
      negrito: true,
      cores: [undefined, ...cols.map((c) => (c.calculado.deficitSuperavitProximaSafra < 0 ? COR.despesa : COR.receita))]
    })
  ];
  tabela(slide, rowsA, { x: 8.35, y: 5.16, w: 4.35 }, [1.75, ...cols.map(() => 2.6 / cols.length)], rowsA.map(() => 0.24), 'Análise — próxima safra');
  const selo = SELO_COBERTURA[f.statusAnalise];
  badge(ctx.pres, slide, selo.frase, { x: 8.4, y: 6.18, w: 4.25, h: 0.42 }, selo.fundo, selo.texto, 7.5);
  texto(slide, `Critério: índice de cobertura da safra ${cols[0].safra} (${numero(cols[0].calculado.indiceCobertura, 2)}x), mesma régua dos cards acima.`, { x: 8.4, y: 6.63, w: 4.3, h: 0.36 }, {
    tamanho: 7,
    italico: true,
    cor: COR.cinzaTexto,
    margem: 0
  });
}

// ── Comercialização ────────────────────────────────────────────────────────

export function slideComercializacao(ctx: ContextoDeck, cols: ApresentacaoDTO['comercializacao']) {
  if (cols.length === 0) return;
  const slide = slideConteudo(ctx, 'Comercialização', 'Comercialização', cols.map((c) => c.safra).join(' e '));
  const linhas = (vals: string[], extra?: string[]) =>
    cols.flatMap((c, i) => [
      { text: `${safraCurta(c.safra)}  `, options: { fontSize: 8, color: COR.cinzaTexto } },
      { text: vals[i], options: { fontSize: 13, bold: true, color: COR.preto } },
      { text: extra ? `   ${extra[i]}` : '', options: { fontSize: 7.5, color: COR.cinzaTexto, breakLine: i < cols.length - 1 } }
    ]);
  const kpis: { rotulo: string; conteudo: ReturnType<typeof linhas>; fundo: string }[] = [
    { rotulo: 'Produção total', conteudo: linhas(cols.map((c) => `${numero(c.producaoTotal)} sc`)), fundo: COR.cinzaClaro },
    { rotulo: 'Qtd. fixada', conteudo: linhas(cols.map((c) => `${numero(Math.round(c.qtdFixada))} sc`), cols.map((c) => percentual(c.percentFixado))), fundo: COR.branco },
    { rotulo: 'Qtd. a fixar', conteudo: linhas(cols.map((c) => `${numero(Math.round(c.qtdAFixar))} sc`), cols.map((c) => percentual(100 - c.percentFixado))), fundo: COR.branco },
    { rotulo: 'Preço médio fixado', conteudo: linhas(cols.map((c) => (c.precoMedioFixado === null ? '—' : `${moeda(c.precoMedioFixado)}/sc`))), fundo: COR.branco },
    { rotulo: 'Receita fixada', conteudo: linhas(cols.map((c) => moeda(c.receitaFixada))), fundo: COR.cinzaClaro }
  ];
  kpis.forEach((k, i) => {
    const x = 0.55 + i * 2.47;
    card(ctx.pres, slide, { x, y: 1.22, w: 2.32, h: 1.02 }, { fundo: k.fundo, borda: k.fundo === COR.branco ? COR.cinzaCard : undefined, raio: 0.08 });
    texto(slide, k.rotulo, { x: x + 0.13, y: 1.28, w: 2.1, h: 0.24 }, { tamanho: 8.5, negrito: true, maiusculas: true, margem: 0 });
    texto(slide, k.conteudo, { x: x + 0.13, y: 1.52, w: 2.1, h: 0.66 }, { vertical: 'middle', margem: 0 });
  });

  // Progresso de comercialização.
  const hProg = 0.38 + cols.length * 0.55;
  card(ctx.pres, slide, { x: 0.55, y: 2.4, w: 12.25, h: hProg }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Progresso de comercialização', { x: 0.75, y: 2.46, w: 6, h: 0.28 });
  cols.forEach((c, i) => {
    const y = 2.82 + i * 0.55;
    texto(slide, `Safra ${c.safra}`, { x: 0.75, y, w: 1.4, h: 0.22 }, { tamanho: 9, negrito: true, vertical: 'middle', margem: 0 });
    slide.addShape(ctx.pres.ShapeType.roundRect, { x: 2.2, y: y + 0.03, w: 10.4, h: 0.16, rectRadius: 0.5, fill: { color: 'E6E6E6' }, line: { type: 'none' } });
    if (c.percentFixado > 0)
      slide.addShape(ctx.pres.ShapeType.roundRect, { x: 2.2, y: y + 0.03, w: Math.max(0.16, (10.4 * Math.min(100, c.percentFixado)) / 100), h: 0.16, rectRadius: 0.5, fill: { color: COR.olivaMedio }, line: { type: 'none' } });
    texto(slide, `${percentual(c.percentFixado)} fixado`, { x: 2.25 + (10.4 * Math.min(100, c.percentFixado)) / 100, y: y - 0.01, w: 1.6, h: 0.24 }, { tamanho: 8, negrito: true, cor: COR.cinzaEscuro, margem: 0, vertical: 'middle' });
    texto(slide, `${numero(Math.round(c.qtdFixada))} sc fixadas · ${moeda(c.receitaFixada)}`, { x: 2.2, y: y + 0.22, w: 5, h: 0.2 }, { tamanho: 7.5, cor: COR.cinzaTexto, margem: 0 });
    texto(
      slide,
      `${numero(Math.round(c.qtdAFixar))} sc a fixar · ${moeda(c.receitaAMercado)} a mercado${c.algumaCulturaSemCotacao ? ' (parcial — falta cotação de alguma cultura)' : ''}`,
      { x: 6.6, y: y + 0.22, w: 6.0, h: 0.2 },
      { tamanho: 7.5, cor: COR.cinzaTexto, alinhar: 'right', margem: 0 }
    );
  });

  // Posição por cultura.
  const yP = 2.4 + hProg + 0.15;
  const al: Al[] = ['left', 'center', 'right', 'right', 'right', 'right', 'right', 'right'];
  const pctDe = (v: number, total: number) => (total > 0 ? ` (${numero((v / total) * 100, 0)}%)` : '');
  const rows: Celula[][] = [cabecalho(['Cultura', 'Safra', 'Produção total', 'Fixado', 'A fixar', 'Receita fixada', 'Valor a mercado', 'Cotação'], al)];
  cols.forEach((c) => {
    c.porCultura.forEach((p, i) =>
      rows.push(
        linhaSimples(
          [
            p.cultura,
            c.safra,
            `${numero(p.producaoTotal)} sc`,
            `${numero(Math.round(p.quantidadeFixada))}${pctDe(p.quantidadeFixada, p.producaoTotal)}`,
            `${numero(Math.round(p.quantidadeAFixar))}${pctDe(p.quantidadeAFixar, p.producaoTotal)}`,
            moeda(p.receitaFixada),
            p.valorAMercado === null ? '—' : moeda(p.valorAMercado),
            p.cotacao === null ? '—' : `${moeda(p.cotacao)}/sc`
          ],
          al,
          i,
          { tamanho: 8, negritoColunas: [0, 5] }
        )
      )
    );
    rows.push(
      linhaSimples(['Total', c.safra, `${numero(c.producaoTotal)} sc`, `${numero(Math.round(c.qtdFixada))} sc`, `${numero(Math.round(c.qtdAFixar))} sc`, moeda(c.receitaFixada), moeda(c.receitaAMercado), ''], al, 0, {
        tamanho: 8,
        negrito: true,
        fundo: COR.cinzaClaro
      })
    );
  });
  const disponivel = 7.05 - yP - 0.35;
  const rowH = Math.min(0.28, disponivel / rows.length);
  card(ctx.pres, slide, { x: 0.55, y: yP, w: 12.25, h: 7.05 - yP }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Posição por cultura', { x: 0.75, y: yP + 0.06, w: 6, h: 0.26 });
  tabela(slide, rows, { x: 0.65, y: yP + 0.34, w: 12.05 }, [1.8, 1.3, 1.6, 1.55, 1.55, 1.55, 1.5, 1.2], rows.map(() => rowH), 'Posição por cultura');
}

// ── Análise Financeira ─────────────────────────────────────────────────────

type LinhaDemo = { rotulo: string; valor: number | null; tipo?: 'grupo' | 'total' | 'neg' | 'sub' | 'normal' | 'final' };

function demonstrativo(ctx: ContextoDeck, slide: Slide, titulo: string, linhas: LinhaDemo[], r: { x: number; y: number; w: number }, rowH: number, nome: string) {
  const al: Al[] = ['left', 'right'];
  const head = [celula(titulo, { bold: true, color: COR.branco, fill: { color: COR.preto }, fontSize: 8.5, colspan: 2, valign: 'middle' })];
  const rows: Celula[][] = [head];
  linhas.forEach((l, i) => {
    if (l.tipo === 'grupo') {
      rows.push([celula(l.rotulo, { bold: true, color: COR.cinzaMedio, fontSize: 8, colspan: 2, fill: { color: COR.branco }, valign: 'middle' })]);
      return;
    }
    const valor = l.valor === null ? 'indisponível' : l.tipo === 'neg' && l.valor !== 0 ? negativo(l.valor) : moeda(l.valor);
    const zero = l.valor === 0;
    const total = l.tipo === 'total' || l.tipo === 'final';
    rows.push(
      linhaSimples([l.rotulo, valor], al, i, {
        tamanho: 8,
        negrito: total,
        fundo: l.tipo === 'final' ? COR.preto : total ? COR.cinzaClaro : COR.branco,
        cores: l.tipo === 'final' ? [COR.branco, COR.branco] : [l.tipo === 'sub' ? COR.cinzaTexto : undefined, l.valor === null || (zero && !total) ? 'B0B0B0' : undefined]
      })
    );
  });
  card(ctx.pres, slide, { x: r.x - 0.08, y: r.y - 0.08, w: r.w + 0.16, h: rows.length * rowH + 0.16 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
  tabela(slide, rows, r, [r.w * 0.66, r.w * 0.34], rows.map(() => rowH), nome);
}

function slideBalanco(ctx: ContextoDeck, b: BalancoCalculado) {
  const slide = slideConteudo(ctx, 'Análise financeira', 'Análise financeira', b.safra);
  const a = b.ativo;
  const p = b.passivo;
  demonstrativo(
    ctx,
    slide,
    `ATIVO  ·  SAFRA ${b.safra}`,
    [
      { rotulo: 'ATIVO CIRCULANTE', valor: 0, tipo: 'grupo' },
      { rotulo: 'Caixa e equivalentes', valor: a.caixaEquivalentes },
      { rotulo: 'Aplicações financeiras', valor: a.aplicacoesFinanceiras },
      { rotulo: 'Contas a receber (safra)', valor: a.contasReceberSafra },
      { rotulo: 'Estoque de grãos', valor: a.estoqueGraos },
      { rotulo: 'Estoque de insumos', valor: a.estoqueInsumos },
      { rotulo: 'Estoque de rebanho (bovino)', valor: a.estoqueRebanhoBovino },
      { rotulo: 'Estoque de rebanho (suínos/aves)', valor: a.estoqueRebanhoAnimal },
      { rotulo: 'Arrendamentos a receber (safra)', valor: a.arrendamentosReceberCp },
      { rotulo: 'Outros créditos CP', valor: a.outrosCreditosCp },
      { rotulo: 'Total ativo circulante', valor: a.totalCirculante, tipo: 'total' },
      { rotulo: 'ATIVO NÃO CIRCULANTE', valor: 0, tipo: 'grupo' },
      { rotulo: 'Contas a receber LP', valor: a.contasReceberLp },
      { rotulo: 'Arrendamentos a receber LP', valor: a.arrendamentosReceberLp },
      { rotulo: 'Outros créditos LP', valor: a.outrosCreditosLp },
      { rotulo: 'Investimentos', valor: a.investimentos },
      { rotulo: 'Máquinas e equipamentos', valor: a.maquinasEquipamentos },
      { rotulo: 'Benfeitorias', valor: a.benfeitorias },
      { rotulo: 'Fazendas', valor: a.fazendas },
      { rotulo: '(–) Depreciação acumulada', valor: a.depreciacaoAcumulada, tipo: 'neg' },
      { rotulo: '↳ Bens IRPF (imóveis/móveis)', valor: a.bensIrpf, tipo: 'sub' },
      { rotulo: 'Total ativo não circulante', valor: a.totalNaoCirculante, tipo: 'total' },
      { rotulo: 'TOTAL DO ATIVO', valor: a.total, tipo: 'final' }
    ],
    { x: 0.65, y: 1.35, w: 5.9 },
    0.236,
    'Ativo'
  );
  demonstrativo(
    ctx,
    slide,
    `PASSIVO  ·  SAFRA ${b.safra}`,
    [
      { rotulo: 'PASSIVO CIRCULANTE', valor: 0, tipo: 'grupo' },
      { rotulo: 'Bancos CP', valor: p.bancosCp },
      { rotulo: 'Fornecedores CP', valor: p.fornecedoresCp },
      { rotulo: 'Arrendamentos a pagar (safra)', valor: p.arrendamentos },
      { rotulo: 'Aquisição de fazendas CP', valor: p.aquisicaoFazendasCp },
      { rotulo: 'Obrigações trabalhistas', valor: p.obrigTrabalhistasCp },
      { rotulo: 'Obrigações fiscais CP', valor: p.obrigFiscaisCp },
      { rotulo: 'Outras obrigações CP', valor: p.outrasObrigCp },
      { rotulo: 'Total passivo circulante', valor: p.totalCirculante, tipo: 'total' },
      { rotulo: 'PASSIVO NÃO CIRCULANTE', valor: 0, tipo: 'grupo' },
      { rotulo: 'Bancos LP', valor: p.bancosLp },
      { rotulo: 'Aquisição de fazendas LP', valor: p.aquisicaoFazendasLp },
      { rotulo: 'Fornecedores LP', valor: p.fornecedoresLp },
      { rotulo: 'Arrendamentos a pagar LP', valor: p.arrendamentosLp },
      { rotulo: 'Obrigações fiscais LP', valor: p.obrigFiscaisLp },
      { rotulo: 'Outras obrigações LP', valor: p.outrasObrigLp },
      { rotulo: 'Partes relacionadas', valor: p.partesRelacionadas },
      { rotulo: 'Total passivo não circulante', valor: p.totalNaoCirculante, tipo: 'total' },
      { rotulo: 'TOTAL DO PASSIVO', valor: p.total, tipo: 'final' }
    ],
    { x: 6.85, y: 1.35, w: 5.9 },
    0.236,
    'Passivo'
  );
  card(ctx.pres, slide, { x: 6.77, y: 6.25, w: 6.06, h: 0.82 }, { fundo: COR.cinzaMedio, raio: 0.08 });
  texto(slide, 'PATRIMÔNIO LÍQUIDO', { x: 6.95, y: 6.25, w: 2.8, h: 0.82 }, { tamanho: 13, negrito: true, cor: COR.branco, vertical: 'middle', margem: 0 });
  texto(slide, milhoes(b.pl.total), { x: 9.6, y: 6.25, w: 3.05, h: 0.82 }, { tamanho: 22, negrito: true, cor: COR.branco, alinhar: 'right', vertical: 'middle', margem: 0 });
}

function slideDre(ctx: ContextoDeck, b: BalancoCalculado) {
  const slide = slideConteudo(ctx, 'Análise financeira', 'DRE e PL', b.safra);
  const d = b.dre;
  demonstrativo(
    ctx,
    slide,
    `DRE  ·  SAFRA ${b.safra}`,
    [
      { rotulo: '(+) Receita bruta', valor: d.receitaBruta },
      { rotulo: '(–) Impostos / deduções', valor: d.deducoes, tipo: 'neg' },
      { rotulo: '= Receita líquida', valor: d.receitaLiquida, tipo: 'total' },
      { rotulo: '(–) Custos (CPV / custo safra)', valor: d.custos, tipo: 'neg' },
      { rotulo: '(–) Arrendamentos a pagar (safra)', valor: d.arrendamentos, tipo: 'neg' },
      { rotulo: '(+) Arrendamentos a receber (safra)', valor: d.arrendamentosReceber },
      { rotulo: '= Lucro bruto', valor: d.lucroBruto, tipo: 'total' },
      { rotulo: '(–) Despesas operacionais', valor: d.despesasOperacionais, tipo: 'neg' },
      { rotulo: '(–) Despesas administrativas', valor: d.despesasAdministrativas, tipo: 'neg' },
      { rotulo: '(–) Despesas comerciais (sc/ha)', valor: d.despesaComercial, tipo: 'neg' },
      { rotulo: '= Resultado operacional', valor: d.resultadoOperacional, tipo: 'total' },
      { rotulo: '(–) Dividendos', valor: d.dividendos, tipo: 'neg' },
      { rotulo: '= EBITDA', valor: d.ebitda, tipo: 'total' },
      { rotulo: '(–) Custo financeiro (juros / bancos)', valor: d.custoFinanceiro, tipo: 'neg' },
      { rotulo: '(–) Depreciação e amortização', valor: d.depreciacao, tipo: 'neg' },
      { rotulo: '= LAIR', valor: d.lair, tipo: 'total' },
      { rotulo: '(–) IR/CSLL', valor: d.irCsll, tipo: 'neg' },
      { rotulo: '= RESULTADO LÍQUIDO', valor: d.resultadoLiquido, tipo: 'final' }
    ],
    { x: 0.65, y: 1.35, w: 5.9 },
    0.296,
    'DRE'
  );
  demonstrativo(
    ctx,
    slide,
    'PATRIMÔNIO LÍQUIDO',
    [
      { rotulo: 'Capital social', valor: b.pl.capitalSocial },
      { rotulo: 'Reservas e lucros acumulados', valor: b.pl.reservasLucrosAcumulados },
      { rotulo: 'Resultado da safra', valor: b.pl.resultadoSafra },
      { rotulo: '↳ Bens IRPF (imóveis/móveis)', valor: b.pl.bensIrpf, tipo: 'sub' },
      { rotulo: 'Patrimônio líquido', valor: b.pl.total, tipo: 'total' },
      { rotulo: 'PASSIVO + PL', valor: b.passivo.total + b.pl.total, tipo: 'final' }
    ],
    { x: 6.85, y: 1.35, w: 5.9 },
    0.25,
    'Patrimônio líquido'
  );
  const p = b.passivo;
  const ref: [string, string][] = [
    ['Área total plantada', `${numero(b.areaTotalHa)} ha`],
    ['Bancos CP / LP', `${moeda(p.bancosCp)} / ${moeda(p.bancosLp)}`],
    ['Fornecedores CP / LP', `${moeda(p.fornecedoresCp)} / ${moeda(p.fornecedoresLp)}`],
    ['Arrendamentos a pagar CP / LP', `${moeda(p.arrendamentos)} / ${moeda(p.arrendamentosLp)}`],
    ['Fazendas (imobilizado)', moeda(b.ativo.fazendas)]
  ];
  const al: Al[] = ['left', 'right'];
  const rowsRef = [
    [celula('DADOS DE REFERÊNCIA', { bold: true, color: COR.branco, fill: { color: COR.preto }, fontSize: 8.5, colspan: 2, valign: 'middle' })],
    ...ref.map(([k, v], i) => linhaSimples([k, v], al, i, { tamanho: 8 }))
  ];
  card(ctx.pres, slide, { x: 6.77, y: 3.33, w: 6.06, h: rowsRef.length * 0.25 + 0.16 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
  tabela(slide, rowsRef, { x: 6.85, y: 3.41, w: 5.9 }, [3.0, 2.9], rowsRef.map(() => 0.25), 'Dados de referência');

  const receita = d.receitaLiquida || d.receitaBruta;
  const margemEbitda = receita > 0 ? (d.ebitda / receita) * 100 : null;
  const margemLiquida = receita > 0 ? (d.resultadoLiquido / receita) * 100 : null;
  const cards: { r: { x: number; y: number; w: number; h: number }; icone: string; rotulo: string; valor: string; sub: string; estilo: 'preto' | 'cinza' | 'branco' }[] = [
    { r: { x: 6.77, y: 5.25, w: 1.95, h: 1.8 }, icone: 'trofeu', rotulo: 'Resultado líquido', valor: milhoes(d.resultadoLiquido, true), sub: `Safra ${b.safra}`, estilo: 'preto' },
    { r: { x: 8.82, y: 5.25, w: 1.95, h: 1.8 }, icone: 'grafico', rotulo: 'Margem EBITDA', valor: margemEbitda === null ? '—' : percentual(margemEbitda), sub: 'EBITDA ÷ receita', estilo: 'cinza' },
    { r: { x: 10.87, y: 5.25, w: 1.95, h: 1.8 }, icone: 'percentual', rotulo: 'Margem líquida', valor: margemLiquida === null ? '—' : percentual(margemLiquida), sub: 'Resultado ÷ receita', estilo: 'branco' }
  ];
  for (const c of cards) {
    const escuro = c.estilo === 'preto';
    card(ctx.pres, slide, c.r, { fundo: escuro ? COR.preto : c.estilo === 'cinza' ? COR.cinzaClaro : COR.branco, borda: c.estilo === 'branco' ? COR.cinzaCard : undefined, raio: 0.07 });
    iconeCirculo(ctx.pres, slide, c.icone, c.r.x + 0.42, c.r.y + 0.42, 0.5, !escuro);
    texto(slide, [
      { text: c.rotulo.toUpperCase(), options: { fontSize: 8, bold: true, color: escuro ? COR.branco : COR.grafite, breakLine: true } },
      { text: c.valor, options: { fontSize: 18, bold: true, color: escuro ? COR.branco : COR.preto, breakLine: true } },
      { text: c.sub, options: { fontSize: 7.5, color: escuro ? 'D9D9D9' : COR.cinzaTexto } }
    ], { x: c.r.x + 0.15, y: c.r.y + 0.8, w: c.r.w - 0.25, h: 0.9 }, { vertical: 'top', margem: 0 });
  }
}

function slideIndicadores(ctx: ContextoDeck, a: ApresentacaoDTO['analise'][number]) {
  const slide = slideConteudo(ctx, 'Análise financeira', 'Indicadores financeiros', a.safra);
  // Duas colunas como no modelo: [Liquidez, Estrutura (8), Cobertura] | [Rentabilidade (8), Eficiência, Agronegócio].
  const colunas = [
    { x: 0.55, grupos: [a.indicadores[0], a.indicadores[1], a.indicadores[2]] },
    { x: 6.85, grupos: [a.indicadores[3], a.indicadores[4], a.indicadores[5]] }
  ];
  const wCard = 1.42;
  const hCard = 1.02;
  const gap = 0.1;
  for (const col of colunas) {
    let y = 1.18;
    for (const g of col.grupos) {
      tituloSecao(slide, g.titulo, { x: col.x, y, w: 5.9, h: 0.22 });
      y += 0.25;
      g.indicadores.forEach((ind, i) => {
        const x = col.x + (i % 4) * (wCard + gap);
        const yy = y + Math.floor(i / 4) * (hCard + gap);
        const semDados = ind.status === 'Sem dados';
        card(ctx.pres, slide, { x, y: yy, w: wCard, h: hCard }, { fundo: semDados ? 'EDEDED' : COR.cinzaClaro, raio: 0.08 });
        texto(slide, ind.nome, { x: x + 0.08, y: yy + 0.05, w: wCard - 0.14, h: 0.34 }, { tamanho: 7.5, negrito: true, maiusculas: true, cor: semDados ? COR.cinzaTexto : COR.grafite, margem: 0 });
        texto(slide, ind.valor, { x: x + 0.08, y: yy + 0.4, w: wCard - 0.12, h: 0.3 }, { tamanho: ind.valor.length > 11 ? 11 : 14, negrito: true, cor: COR.preto, vertical: 'middle', margem: 0 });
        badgeStatus(ctx.pres, slide, ind.status, { x: x + 0.08, y: yy + 0.74, w: 0.98, h: 0.2 });
      });
      y += Math.ceil(g.indicadores.length / 4) * (hCard + gap) + 0.04;
    }
  }
}

export function slidesAnalise(ctx: ContextoDeck, analise: ApresentacaoDTO['analise']) {
  for (const a of analise) {
    slideBalanco(ctx, a.balanco);
    slideDre(ctx, a.balanco);
    slideIndicadores(ctx, a);
  }
}

// ── Fluxo Mensal ───────────────────────────────────────────────────────────

export function slideFluxoMensal(ctx: ContextoDeck, f: NonNullable<ApresentacaoDTO['fluxoMensal']>) {
  const slide = slideConteudo(ctx, 'Fluxo mensal', 'Fluxo mensal');
  const c = f.calculado;
  const meses = c.resumoPorMes;
  const periodo = `${meses.length} meses · ${meses[0]?.label.toLowerCase()} a ${meses[meses.length - 1]?.label.toLowerCase()}`;
  const pctEntradas = (v: number) => (c.totalEntradas > 0 ? `${percentual((v / c.totalEntradas) * 100)} das entradas` : '—');
  kpi(ctx.pres, slide, { x: 0.55, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Total entradas', valor: moeda(c.totalEntradas), detalhe: periodo }, 'preto');
  kpi(ctx.pres, slide, { x: 3.65, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Total saídas', valor: moeda(c.totalSaidas), detalhe: pctEntradas(c.totalSaidas), tom: 'despesa' }, 'cinza');
  kpi(ctx.pres, slide, { x: 6.75, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Resultado líquido', valor: moeda(c.resultadoLiquido), detalhe: pctEntradas(c.resultadoLiquido), tom: c.resultadoLiquido >= 0 ? 'receita' : 'despesa' }, 'cinza');
  const risco = c.mesesSaldoAcumuladoNegativo > 0;
  kpi(ctx.pres, slide, { x: 9.85, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Situação do caixa', valor: risco ? 'Risco' : 'Saudável', detalhe: `${c.mesesSaldoAcumuladoNegativo} meses com saldo acumulado negativo` }, 'preto');
  badgeStatus(ctx.pres, slide, risco ? 'Atenção' : 'Excelente', { x: 11.65, y: 1.42, w: 1.0, h: 0.22 });

  card(ctx.pres, slide, { x: 0.55, y: 2.6, w: 8.9, h: 4.45 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Curva de caixa (R$ milhões)', { x: 0.75, y: 2.68, w: 6, h: 0.28 });
  texto(slide, `Safras ${f.safras.join(' e ')} · ${meses.length} meses · só lavoura (padrão da tela; bancos, fornecedores, arrendamentos e aquisição sempre entram)`, { x: 0.75, y: 2.95, w: 8.5, h: 0.22 }, {
    tamanho: 7.5,
    cor: COR.cinzaTexto,
    margem: 0
  });
  const rotulos = meses.map((m) => m.label);
  // Gráfico combinado: o runtime lê as opções no 2º argumento (a tipagem do pptxgenjs 4.0.1 declara `data`).
  const addCombo = slide.addChart.bind(slide) as unknown as (tipos: PptxGenJS.IChartMulti[], opcoes: PptxGenJS.IChartOpts) => void;
  addCombo(
    [
      {
        type: ctx.pres.ChartType.bar,
        data: [
          { name: 'Entradas', labels: rotulos, values: meses.map((m) => emMilhoes(m.entradas)) },
          { name: 'Saídas', labels: rotulos, values: meses.map((m) => -emMilhoes(m.saidas)) }
        ],
        options: { barGrouping: 'clustered', chartColors: [COR.preto, COR.terracota], barGapWidthPct: 40 }
      },
      {
        type: ctx.pres.ChartType.line,
        data: [{ name: 'Saldo acumulado', labels: rotulos, values: meses.map((m) => emMilhoes(m.saldoAcumulado)) }],
        options: { chartColors: [COR.cinzaMedio], lineSize: 2, lineDataSymbol: 'circle', lineDataSymbolSize: 5 }
      }
    ],
    {
      ...estiloGrafico(),
      x: 0.65,
      y: 3.2,
      w: 8.7,
      h: 3.8,
      catAxisLabelRotate: -45,
      catAxisLabelFontSize: 7,
      valAxisLabelFormatCode: '#,##0',
      showLegend: true,
      legendPos: 'b',
      objectName: 'Curva de caixa'
    }
  );

  // Leitura do período.
  card(ctx.pres, slide, { x: 9.65, y: 2.6, w: 3.15, h: 4.45 }, { fundo: COR.cinzaClaro, raio: 0.06 });
  tituloSecao(slide, 'Leitura do período', { x: 9.85, y: 2.7, w: 2.8, h: 0.3 });
  const blocos: { rotulo: string; valor: string; sub: string; cor: string }[] = [
    { rotulo: 'Menor saldo', valor: f.menorSaldo ? milhoes(f.menorSaldo.valor) : '—', sub: f.menorSaldo?.mes ?? '', cor: f.menorSaldo && f.menorSaldo.valor < 0 ? COR.despesa : COR.preto },
    {
      rotulo: 'Virada para positivo',
      valor: f.viradaPositivo ? f.viradaPositivo.mes : risco ? 'Não ocorre' : 'Sempre positivo',
      sub: f.viradaPositivo ? `entradas de ${milhoes(f.viradaPositivo.entradasMes, true)} no mês` : risco ? 'saldo termina negativo' : 'sem mês com saldo negativo',
      cor: COR.preto
    },
    { rotulo: 'Pico do saldo', valor: f.picoSaldo ? milhoes(f.picoSaldo.valor) : '—', sub: f.picoSaldo?.mes ?? '', cor: COR.preto },
    { rotulo: 'Saldo final', valor: f.saldoFinal ? milhoes(f.saldoFinal.valor) : '—', sub: f.saldoFinal?.mes ?? '', cor: f.saldoFinal && f.saldoFinal.valor < 0 ? COR.despesa : COR.receita }
  ];
  blocos.forEach((b, i) => {
    const y = 3.08 + i * 0.97;
    texto(slide, [
      { text: b.rotulo.toUpperCase(), options: { fontSize: 8, bold: true, color: COR.grafite, breakLine: true } },
      { text: b.valor, options: { fontSize: 16, bold: true, color: b.cor, breakLine: true } },
      { text: b.sub, options: { fontSize: 7.5, color: COR.cinzaTexto } }
    ], { x: 9.85, y, w: 2.8, h: 0.85 }, { vertical: 'top', margem: 0 });
    if (i < blocos.length - 1) slide.addShape(ctx.pres.ShapeType.line, { x: 9.85, y: y + 0.9, w: 2.75, h: 0, line: { color: 'BFBFBF', width: 0.5 } });
  });
}
