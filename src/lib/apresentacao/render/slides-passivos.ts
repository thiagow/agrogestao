// Slides de Passivos: Bancos, Fornecedores, Aquisição de Fazendas + CAPEX e
// Arrendamentos.

import { paginarLista } from '../paginar';
import { emMilhoes, milhoes, moeda, numero, percentual, safraCurta } from '../formatar';
import type { ApresentacaoDTO } from '../tipos';
import {
  COR,
  cabecalho,
  card,
  estiloGrafico,
  icone,
  kpi,
  linhaSimples,
  rosca,
  tabela,
  texto,
  tituloSecao,
  type Slide
} from './base';
import { slideConteudo, type ContextoDeck } from './deck';

const SECAO = 'Passivos';
type Al = 'left' | 'center' | 'right';

/** Barras horizontais (R$ milhões) — saldo por banco / dívida por fornecedor. */
function barrasHorizontais(ctx: ContextoDeck, slide: Slide, itens: { rotulo: string; valor: number }[], r: { x: number; y: number; w: number; h: number }, nome: string) {
  // Barra horizontal desenha a 1ª categoria embaixo — inverte para o maior ficar no topo.
  const top = itens.slice(0, 8).reverse();
  slide.addChart(ctx.pres.ChartType.bar, [{ name: 'Saldo', labels: top.map((i) => i.rotulo), values: top.map((i) => emMilhoes(i.valor)) }], {
    ...estiloGrafico(),
    ...r,
    barDir: 'bar',
    barGapWidthPct: 45,
    chartColors: top.map((_, i) => (i % 2 === 0 ? COR.preto : COR.olivaPalido)),
    showValue: true,
    dataLabelPosition: 'outEnd',
    dataLabelFormatCode: '#,##0.0',
    valAxisHidden: true,
    valGridLine: { style: 'none' },
    showLegend: false,
    objectName: nome
  });
}

function painelCpLp(ctx: ContextoDeck, slide: Slide, cp: number, lp: number, r: { x: number; y: number; w: number; h: number }) {
  card(ctx.pres, slide, r, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Curto × longo prazo (% do total)', { x: r.x + 0.2, y: r.y + 0.1, w: r.w - 0.4, h: 0.3 });
  rosca(
    ctx.pres,
    slide,
    [
      { rotulo: 'Curto prazo', valor: cp, detalhe: milhoes(cp, true) },
      { rotulo: 'Longo prazo', valor: lp, detalhe: milhoes(lp, true) }
    ],
    { cx: r.x + r.w / 2 + 0.1, cy: r.y + r.h / 2 + 0.18, d: 1.55 },
    [COR.olivaMedio, COR.preto],
    ['direita', 'esquerda']
  );
}

export function slideBancos(ctx: ContextoDeck, b: NonNullable<ApresentacaoDTO['bancos']>) {
  const slide = slideConteudo(ctx, SECAO, 'Passivos - Bancos');
  const pct = (v: number) => (b.saldoTotal > 0 ? `${percentual((v / b.saldoTotal) * 100)} do total` : '—');
  kpi(ctx.pres, slide, { x: 0.55, y: 1.3, w: 2.95, h: 1.2 }, { rotulo: 'Saldo devedor total', valor: moeda(b.saldoTotal), detalhe: `${b.quantidadeContratos} contratos · em R$ (US$ convertido)` }, 'branco');
  kpi(ctx.pres, slide, { x: 3.65, y: 1.3, w: 2.95, h: 1.2 }, { rotulo: 'Curto prazo (≤ 12 meses)', valor: moeda(b.curtoPrazo), detalhe: pct(b.curtoPrazo) }, 'cinza');
  kpi(ctx.pres, slide, { x: 6.75, y: 1.3, w: 2.95, h: 1.2 }, { rotulo: 'Longo prazo (> 12 meses)', valor: moeda(b.longoPrazo), detalhe: pct(b.longoPrazo) }, 'cinza');
  kpi(
    ctx.pres,
    slide,
    { x: 9.85, y: 1.3, w: 2.95, h: 1.2 },
    {
      rotulo: 'Custo médio ponderado',
      valor: `${numero(b.custoMedioPonderado, 2)}% a.a.`,
      detalhe: b.custoPorTipo
        .slice(0, 4)
        .map((t) => `${t.tipo}: ${numero(t.taxa, 2)}% (${milhoes(t.saldo, true)})`)
        .join('\n')
    },
    'branco',
    18,
    7
  );

  card(ctx.pres, slide, { x: 0.55, y: 2.65, w: 7.6, h: 2.1 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Saldo devedor por banco (R$ milhões)', { x: 0.75, y: 2.73, w: 6, h: 0.3 });
  barrasHorizontais(ctx, slide, b.porBanco.map((x) => ({ rotulo: x.banco, valor: x.saldo })), { x: 0.7, y: 3.03, w: 7.3, h: 1.67 }, 'Saldo por banco');
  painelCpLp(ctx, slide, b.curtoPrazo, b.longoPrazo, { x: 8.35, y: 2.65, w: 4.45, h: 2.1 });

  const al: Al[] = ['left', 'right', ...b.anosVencimento.map(() => 'right' as Al), 'right'];
  const linhas = b.tabela.slice(0, 6);
  const rows = [
    cabecalho(['Banco', 'Saldo devedor', ...b.anosVencimento.map(String), `Total ${b.anosVencimento[0]}–${b.anosVencimento[b.anosVencimento.length - 1]}`], al),
    ...linhas.map((t, i) => linhaSimples([t.banco, moeda(t.saldo), ...t.porAno.map((v) => (v > 0 ? moeda(v) : '—')), moeda(t.total)], al, i, { negritoColunas: [0, al.length - 1] }))
  ];
  tituloSecao(slide, 'Fluxo de vencimento (valor da parcela: juros + amortização)', { x: 0.55, y: 4.88, w: 9, h: 0.28 });
  card(ctx.pres, slide, { x: 0.55, y: 5.2, w: 12.25, h: 0.34 + linhas.length * 0.27 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
  tabela(slide, rows, { x: 0.55, y: 5.2, w: 12.25 }, [2.35, 1.9, ...b.anosVencimento.map(() => 1.6), 1.6], [0.34, ...linhas.map(() => 0.27)], 'Fluxo de vencimento por banco');
  if (b.tabela.length > linhas.length)
    texto(slide, `+ ${b.tabela.length - linhas.length} banco(s) com saldo menor — detalhe na tela de Bancos.`, { x: 0.55, y: 7.08, w: 9, h: 0.2 }, {
      tamanho: 7.5,
      italico: true,
      cor: COR.cinzaTexto,
      margem: 0
    });
}

export function slidesFornecedores(ctx: ContextoDeck, f: NonNullable<ApresentacaoDTO['fornecedores']>) {
  const pct = (v: number) => (f.dividaTotal > 0 ? `${percentual((v / f.dividaTotal) * 100, 0)} do total` : '—');
  const paginas = paginarLista(f.lista, 6);
  const al: Al[] = ['left', 'left', 'center', 'center', 'right', 'center', 'center', 'center', 'center'];

  paginas.forEach((lista, p) => {
    const slide = slideConteudo(ctx, SECAO, 'Passivos - Fornecedores');
    let yLista = 1.3;
    if (p === 0) {
      kpi(ctx.pres, slide, { x: 0.55, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Dívida total', valor: moeda(f.dividaTotal), detalhe: `${f.quantidadeTitulos} títulos · ${f.quantidadeFornecedores} fornecedores` }, 'branco');
      kpi(ctx.pres, slide, { x: 3.65, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Curto prazo (≤ 360 dias)', valor: moeda(f.curtoPrazo), detalhe: pct(f.curtoPrazo) }, 'cinza');
      kpi(ctx.pres, slide, { x: 6.75, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Longo prazo (> 360 dias)', valor: moeda(f.longoPrazo), detalhe: pct(f.longoPrazo) }, 'cinza');
      kpi(ctx.pres, slide, { x: 9.85, y: 1.3, w: 2.95, h: 1.12 }, { rotulo: 'Pendentes / vencidos', valor: String(f.pendentesVencidos), detalhe: 'títulos em aberto' }, 'branco');

      card(ctx.pres, slide, { x: 0.55, y: 2.6, w: 7.6, h: 2.05 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
      tituloSecao(slide, 'Dívida por fornecedor (R$ milhões)', { x: 0.75, y: 2.7, w: 6, h: 0.3 });
      barrasHorizontais(ctx, slide, f.porFornecedor.map((x) => ({ rotulo: x.nome, valor: x.valor })), { x: 0.7, y: 3.0, w: 7.3, h: 1.6 }, 'Dívida por fornecedor');
      painelCpLp(ctx, slide, f.curtoPrazo, f.longoPrazo, { x: 8.35, y: 2.6, w: 4.45, h: 2.05 });
      yLista = 4.8;
    }
    tituloSecao(slide, paginas.length > 1 ? `Lista de fornecedores (${p + 1}/${paginas.length})` : 'Lista de fornecedores', { x: 0.55, y: yLista, w: 6, h: 0.28 });
    const ultima = p === paginas.length - 1;
    const rows = [
      cabecalho(['Fornecedor', 'Categoria', 'Cultura', 'Safra', 'Dívida total', 'Moeda', 'Vencimento', 'CP/LP', 'Status'], al),
      ...lista.map((x, i) => linhaSimples([x.nome, x.categoria, x.cultura, x.safra, moeda(x.divida), x.moeda, x.vencimento, x.prazo, x.status], al, i, { negritoColunas: [0, 4] })),
      ...(ultima
        ? [
            linhaSimples(['TOTAL', '', '', '', moeda(f.dividaTotal), `CP: ${moeda(f.curtoPrazo)} · LP: ${moeda(f.longoPrazo)}`, '', '', ''], al, 0, {
              negrito: true,
              fundo: COR.cinzaClaro
            })
          ]
        : [])
    ];
    if (ultima) {
      // "CP: … · LP: …" ocupa as colunas Moeda→Status da linha de total.
      const ultimaLinha = rows[rows.length - 1];
      ultimaLinha[5] = { ...ultimaLinha[5], options: { ...ultimaLinha[5].options, colspan: 4, align: 'left' } };
      ultimaLinha.splice(6, 3);
    }
    const n = rows.length - 1;
    card(ctx.pres, slide, { x: 0.55, y: yLista + 0.32, w: 12.25, h: 0.34 + n * 0.28 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
    tabela(slide, rows, { x: 0.55, y: yLista + 0.32, w: 12.25 }, [1.9, 1.45, 1.25, 0.9, 1.6, 0.85, 1.35, 0.95, 2.0], [0.34, ...rows.slice(1).map(() => 0.28)], 'Lista de fornecedores');
  });
}

export function slideAquisicaoCapex(ctx: ContextoDeck, a: NonNullable<ApresentacaoDTO['aquisicaoCapex']>) {
  const comAquisicao = a.aquisicoes > 0;
  const slide = comAquisicao ? slideConteudo(ctx, SECAO, 'Passivos', 'Fazendas e CAPEX') : slideConteudo(ctx, SECAO, 'CAPEX', String(a.capexAno));
  const s = safraCurta(a.safra);
  const kpiIcone = (x: number, y: number, nomeIcone: string, rotulo: string, valor: string, escuro: boolean) => {
    card(ctx.pres, slide, { x, y, w: 2.95, h: 0.88 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.08 });
    slide.addShape(ctx.pres.ShapeType.ellipse, { x: x + 0.15, y: y + 0.17, w: 0.55, h: 0.55, fill: { color: escuro ? COR.preto : COR.cinzaClaro }, line: { type: 'none' } });
    icone(slide, nomeIcone, { x: x + 0.28, y: y + 0.3, w: 0.29, h: 0.29 }, escuro ? 'branco' : 'preto');
    texto(slide, [
      { text: rotulo.toUpperCase(), options: { fontSize: 8, bold: true, color: COR.grafite, breakLine: true } },
      { text: valor, options: { fontSize: 17, bold: true, color: COR.preto } }
    ], { x: x + 0.82, y: y + 0.08, w: 2.05, h: 0.72 }, { vertical: 'middle', margem: 0 });
  };

  let yC = 1.22;
  if (comAquisicao) {
    tituloSecao(slide, 'Aquisição de fazendas', { x: 0.55, y: 1.22, w: 6, h: 0.28 });
    kpiIcone(0.55, 1.52, 'assinatura', 'Aquisições', String(a.aquisicoes), false);
    kpiIcone(3.65, 1.52, 'regua', 'Área total adquirida', `${numero(a.areaTotalHa)} ha`, true);
    kpiIcone(6.75, 1.52, 'caixas', `Sacas / safra ${s}`, `${numero(Math.round(a.sacasSafra))} sc`, false);
    kpiIcone(9.85, 1.52, 'moedas', `Valor safra ${s}`, moeda(a.valorSafra), true);

    const alF: Al[] = ['left', 'right', 'center', 'center', 'right'];
    const fazendas = a.fazendas.slice(0, 4);
    const rowsF = [
      cabecalho(['Nome da fazenda', `Valor safra ${s}`, 'Início dos pagamentos', 'Vencimento', 'Total do fluxo'], alF),
      ...fazendas.map((f, i) => linhaSimples([f.nome, f.valorSafra > 0 ? moeda(f.valorSafra) : '—', f.inicio, f.vencimento, moeda(f.total)], alF, i, { negritoColunas: [0, 4] })),
      linhaSimples(['Total', moeda(a.valorSafra), '', '', moeda(a.fazendas.reduce((t, f) => t + f.total, 0))], alF, 0, { negrito: true, fundo: COR.cinzaClaro })
    ];
    card(ctx.pres, slide, { x: 0.55, y: 2.55, w: 12.25, h: 0.32 + (rowsF.length - 1) * 0.27 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
    tabela(slide, rowsF, { x: 0.55, y: 2.55, w: 12.25 }, [4.25, 2.0, 2.0, 2.0, 2.0], [0.32, ...rowsF.slice(1).map(() => 0.27)], 'Aquisição de fazendas');
    if (a.fazendas.length > fazendas.length)
      texto(slide, `+ ${a.fazendas.length - fazendas.length} fazenda(s) — totais incluem todas.`, { x: 0.55, y: 2.55 + 0.32 + (rowsF.length - 1) * 0.27, w: 8, h: 0.2 }, { tamanho: 7.5, italico: true, cor: COR.cinzaTexto, margem: 0 });
    yC = 2.55 + 0.32 + (rowsF.length - 1) * 0.27 + 0.25;
  }

  tituloSecao(slide, `CAPEX — investimentos e manutenções ${a.capexAno}`, { x: 0.55, y: yC, w: 8, h: 0.28 });
  kpiIcone(0.55, yC + 0.3, 'prancheta', 'Total planejado', moeda(a.capex.totalPlanejado), false);
  kpiIcone(3.65, yC + 0.3, 'check', 'Total executado', moeda(a.capex.totalExecutado), true);
  kpiIcone(6.75, yC + 0.3, 'banco', 'Financiamento', moeda(a.capex.financiamento), false);
  kpiIcone(9.85, yC + 0.3, 'carteira', 'Capital próprio', moeda(a.capex.capitalProprio), true);

  const alC: Al[] = ['left', 'left', 'right', 'right', 'center'];
  const yT = yC + 1.32;
  const cabem = Math.max(1, Math.floor((7.05 - yT - 0.32 - 0.27) / 0.27));
  const itens = a.capex.itens.slice(0, cabem);
  const rowsC = [
    cabecalho(['Descrição', 'Tipo', 'Planejado', 'Executado', 'Status'], alC),
    ...(itens.length > 0
      ? itens.map((c, i) => linhaSimples([c.descricao, c.tipo, moeda(c.planejado), moeda(c.executado), c.status], alC, i, { negritoColunas: [0, 2] }))
      : [linhaSimples([`Nenhum CAPEX cadastrado para ${a.capexAno}.`, '', '', '', ''], alC, 0, { cores: [COR.cinzaMedio] })]),
    linhaSimples([`Total ${a.capexAno}`, '', moeda(a.capex.totalPlanejado), moeda(a.capex.totalExecutado), ''], alC, 0, { negrito: true, fundo: COR.cinzaClaro })
  ];
  card(ctx.pres, slide, { x: 0.55, y: yT, w: 12.25, h: 0.32 + (rowsC.length - 1) * 0.27 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
  tabela(slide, rowsC, { x: 0.55, y: yT, w: 12.25 }, [4.25, 2.6, 2.0, 2.0, 1.4], [0.32, ...rowsC.slice(1).map(() => 0.27)], 'CAPEX do ano');
  if (a.capex.itens.length > itens.length)
    texto(slide, `+ ${a.capex.itens.length - itens.length} item(ns) de CAPEX — totais incluem todos.`, { x: 0.55, y: 7.08, w: 8, h: 0.2 }, { tamanho: 7.5, italico: true, cor: COR.cinzaTexto, margem: 0 });
}

export function slideArrendamento(ctx: ContextoDeck, a: NonNullable<ApresentacaoDTO['arrendamento']>) {
  const slide = slideConteudo(ctx, SECAO, 'Arrendamento');
  const s = safraCurta(a.safra);
  const kpiIcone = (x: number, nomeIcone: string, rotulo: string, valor: string, escuro: boolean, cor?: string, detalhe?: string) => {
    card(ctx.pres, slide, { x, y: 1.25, w: 2.95, h: 0.85 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.08 });
    slide.addShape(ctx.pres.ShapeType.ellipse, { x: x + 0.15, y: 1.4, w: 0.55, h: 0.55, fill: { color: escuro ? COR.preto : COR.cinzaClaro }, line: { type: 'none' } });
    icone(slide, nomeIcone, { x: x + 0.28, y: 1.53, w: 0.29, h: 0.29 }, escuro ? 'branco' : 'preto');
    texto(slide, [
      { text: rotulo.toUpperCase(), options: { fontSize: 8, bold: true, color: COR.grafite, breakLine: true } },
      { text: valor, options: { fontSize: 17, bold: true, color: cor ?? COR.preto, breakLine: !!detalhe } },
      ...(detalhe ? [{ text: detalhe, options: { fontSize: 7, italic: true, color: COR.cinzaTexto } }] : [])
    ], { x: x + 0.82, y: 1.3, w: 2.05, h: 0.75 }, { vertical: 'middle', margem: 0 });
  };
  kpiIcone(0.55, 'mapPin', 'Área arrendada total', `${numero(a.areaTotalHa)} ha`, false);
  kpiIcone(3.65, 'pacote', `Sacas (safra ${s})`, `${numero(Math.round(a.sacasSafra))} sc`, true);
  kpiIcone(6.75, 'moedas', `Custo (safra ${s})`, moeda(a.custoSafra), false, COR.terracota, a.custoParcial ? 'Parcial — falta preço em algum contrato' : undefined);
  kpiIcone(9.85, 'contrato', 'Contratos ativos', String(a.contratosAtivos), true);

  card(ctx.pres, slide, { x: 0.55, y: 2.3, w: 7.6, h: 4.75 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Sacas de arrendamento × produção de soja por safra (mil sc)', { x: 0.75, y: 2.4, w: 7.2, h: 0.3 });
  const rotulos = a.porSafra.map((p) => safraCurta(p.safra));
  slide.addChart(
    ctx.pres.ChartType.bar,
    [
      { name: 'Arrendamento (sc)', labels: rotulos, values: a.porSafra.map((p) => Math.round(p.sacasArrendamento / 100) / 10) },
      { name: 'Produção de soja (sc)', labels: rotulos, values: a.porSafra.map((p) => (p.producaoSoja === null ? 0 : Math.round(p.producaoSoja / 100) / 10)) }
    ],
    {
      ...estiloGrafico(),
      x: 0.7,
      y: 2.8,
      w: 7.3,
      h: 4.15,
      barDir: 'col',
      barGrouping: 'clustered',
      barGapWidthPct: 60,
      chartColors: [COR.olivaPalido, COR.preto],
      showValue: true,
      dataLabelPosition: 'outEnd',
      // Zero aparece como "-": safra sem produção de soja cadastrada no Quadro de Produção (não é produção zero).
      dataLabelFormatCode: '#,##0;-#,##0;"-"',
      valAxisHidden: true,
      valGridLine: { style: 'none' },
      showLegend: true,
      legendPos: 'b',
      objectName: 'Arrendamento × produção de soja'
    }
  );

  card(ctx.pres, slide, { x: 8.35, y: 2.3, w: 4.45, h: 4.75 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.05 });
  tituloSecao(slide, 'Valor total do contrato por fazenda', { x: 8.55, y: 2.4, w: 4.1, h: 0.3 });
  const principais = a.porFazenda.slice(0, 3);
  const outras = a.porFazenda.slice(3).reduce((t, f) => t + f.valor, 0);
  rosca(
    ctx.pres,
    slide,
    [...principais.map((f) => ({ rotulo: f.rotulo, valor: f.valor, detalhe: moeda(f.valor) })), ...(outras > 0 ? [{ rotulo: 'Demais fazendas', valor: outras, detalhe: moeda(outras) }] : [])],
    { cx: 10.55, cy: 4.5, d: 1.65 },
    [COR.preto, COR.olivaMedio, COR.cinzaMedio, COR.cinzaClaro],
    ['esquerda', 'direita', 'direita', 'esquerda']
  );
  texto(slide, `TOTAL  ${moeda(a.porFazenda.reduce((t, f) => t + f.valor, 0))}`, { x: 8.55, y: 6.55, w: 4.05, h: 0.35 }, { tamanho: 11, negrito: true, alinhar: 'center', vertical: 'middle' });
}
