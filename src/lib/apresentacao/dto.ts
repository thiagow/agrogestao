// Monta o conteúdo da Apresentação do Grupo (.pptx, modelo "Terra Partners –
// Design v2") — função pura, sem I/O.
//
// Regra central: este módulo NÃO recalcula nada. Todo número sai das mesmas
// funções puras que as telas usam (montarBalanco, calcularFluxoSafra,
// calcularFluxoMensal, calcularKpisBancos, calcularPosicaoComercializacao,
// consolidarProducaoTotal, calcularSafra, calcularPecuariaBovina…), com os
// mesmos parâmetros que a tela usa por padrão — então o deck bate com o app
// para a mesma safra. Onde a apresentação precisa de um corte que a tela não
// tem (ex.: KPIs de Aquisição/Arrendamento da safra SELECIONADA em vez da
// "última safra com parcela" da tela), o desvio está documentado no ponto.
//
// Dado ausente nunca vira número inventado: seção sem registro some do deck
// (com aviso), texto não preenchido vira "Não informado.".

import { calcularSafra, consolidarMargemLavoura } from '@/lib/agro';
import { montarBalanco, complementaresVazio } from '@/lib/balanco-calc';
import { calcularKpisBancos } from '@/lib/bancos-kpis';
import { rotuloTipoBem } from '@/lib/bens-direitos-constantes';
import { calcularPosicaoComercializacao } from '@/lib/comercializacao';
import { commodityDaCultura } from '@/lib/cultura-commodity';
import { montarFluxoSafraDTO, calcularFluxoSafra } from '@/lib/fluxo-safra-calc';
import {
  calcularFluxoMensal,
  gerarLancamentosCusteioSafraProjecao,
  gerarLancamentosManuais,
  gerarLancamentosVinculados,
  horizonteMeses,
  safrasDaJanela
} from '@/lib/fluxo-mensal-calc';
import {
  anosPecuariaVisiveis,
  calcularPecuariaBovina,
  calcularProducaoAnimal,
  calcularQuantidadeTotalBovina,
  consolidarProducaoTotal,
  custoTotalPorCabecaBovino,
  estoqueTotalBovino,
  receitaCustoPecuariaSafraBlend
} from '@/lib/pecuaria-calc';
import { CHAVES_RESPOSTAS_GRUPO } from '@/lib/perfil-grupo-perguntas';
import {
  anoCivilDaSafra,
  anoInicioSafra,
  classificarSafra,
  safraDoAno,
  safraDoAnoCivil,
  safraSeguinte
} from '@/lib/safra-periodo';
import { dataBR, moeda, numero, percentual, safraCurta, valorIndicador } from './formatar';
import {
  CAIXA_CONTINUACAO,
  LAYOUT_DOIS_POR_DOIS,
  LAYOUT_GESTAO,
  LAYOUT_HISTORICO,
  LAYOUT_MISSAO,
  LAYOUT_PECUARIA_A,
  LAYOUT_QUATRO_COLUNAS,
  caixasDe
} from './layout';
import { paginarQuadrosTexto, type QuadroTexto } from './paginar';
import { safrasDisponiveisApresentacao } from './safras';

export { safrasDisponiveisApresentacao };
import type {
  ApresentacaoDTO,
  ApresentacaoEntrada,
  ColunaPeriodo,
  CulturaQuadro,
  GrupoIndicadores,
  LinhaTabela,
  SecaoTexto
} from './tipos';
import type { GrupoIndicador, PecuariaBovinaAno, ProducaoAnimalAno, StatusIndicador } from '@/types';

// ── Safras ─────────────────────────────────────────────────────────────────

/** 6 colunas de safra centradas na referência — até 4 anteriores, a referência e a seguinte, completando com o que houver. */
export function janelaSeisSafras(safrasComDado: string[], referencia: string): string[] {
  const todas = Array.from(new Set([...safrasComDado, referencia, safraSeguinte(referencia)])).sort(
    (a, b) => anoInicioSafra(a) - anoInicioSafra(b)
  );
  const idx = todas.indexOf(referencia);
  let inicio = Math.max(0, idx - 4);
  const fim = Math.min(todas.length, inicio + 6);
  inicio = Math.max(0, fim - 6);
  return todas.slice(inicio, fim);
}

const colunasSafra = (safras: string[], referencia: string): ColunaPeriodo[] =>
  safras.map((s) => ({ rotulo: s, status: classificarSafra(s, referencia) }));

// ── Texto do questionário ──────────────────────────────────────────────────

function respostas(entrada: ApresentacaoEntrada): Record<string, string> {
  const r = entrada.perfil?.respostas ?? {};
  // Só chaves conhecidas do questionário — nunca texto arbitrário do JSON.
  return Object.fromEntries(CHAVES_RESPOSTAS_GRUPO.map((k) => [k, (r[k] ?? '').trim()]));
}

function secaoTexto(titulo: string, subtitulo: string | undefined, quadros: QuadroTexto[], caixas = caixasDe(LAYOUT_HISTORICO)): SecaoTexto {
  return { titulo, subtitulo, paginacao: paginarQuadrosTexto(quadros, caixas, CAIXA_CONTINUACAO) };
}

// ── Cadastro ───────────────────────────────────────────────────────────────

function montarGrupoEconomico(entrada: ApresentacaoEntrada): ApresentacaoDTO['grupoEconomico'] {
  const p = entrada.perfil;
  const campos = [
    { rotulo: 'Nome do grupo', valor: entrada.conta.nome || null },
    { rotulo: 'Razão social', valor: entrada.conta.razaoSocial || null },
    { rotulo: 'CNPJ', valor: entrada.conta.cnpj || null },
    { rotulo: 'E-mail', valor: p?.email || null },
    { rotulo: 'Telefone', valor: p?.telefone || null },
    { rotulo: 'Atividade principal', valor: p?.atividadePrincipal || null },
    { rotulo: 'Fundação', valor: p?.fundacao ? dataBR(p.fundacao) : null },
    { rotulo: 'Sede', valor: p?.sede || null },
    { rotulo: 'Consultor responsável', valor: p?.consultorResponsavel || null }
  ];

  const nomePorId = new Map(entrada.socios.map((s) => [s.id, s.nome]));
  const entidade = (s: (typeof entrada.socios)[number]) => ({
    nome: s.nome,
    subtitulo: s.cargoOuAtividade || undefined,
    donos: (s.participacoes ?? [])
      .map((d) => ({ percentual: d.percentual, nome: d.socioDonoNome ?? nomePorId.get(d.socioDonoId) ?? '—' }))
      .sort((a, b) => b.percentual - a.percentual)
  });

  return {
    campos,
    socios: entrada.socios.filter((s) => s.tipoPessoa === 'PF').map(entidade),
    holdings: entrada.socios.filter((s) => s.tipoPessoa === 'PJ' && s.tipoEmpresa === 'Holding').map(entidade),
    operacionais: entrada.socios.filter((s) => s.tipoPessoa === 'PJ' && s.tipoEmpresa !== 'Holding').map(entidade)
  };
}

const valorBem = (b: { valorMercadoEstimado?: number; valorDeclaradoIrpf?: number }) => b.valorMercadoEstimado ?? b.valorDeclaradoIrpf ?? 0;

function montarPatrimonio(entrada: ApresentacaoEntrada): ApresentacaoDTO['patrimonio'] {
  const bens = entrada.bens;
  const total = bens.reduce((s, b) => s + valorBem(b), 0);
  const porGrupo = new Map<string, { itens: number; valor: number }>();
  for (const b of bens) {
    const g = porGrupo.get(b.grupoIrpf) ?? { itens: 0, valor: 0 };
    g.itens += 1;
    g.valor += valorBem(b);
    porGrupo.set(b.grupoIrpf, g);
  }
  const categorias = Array.from(porGrupo.entries())
    .map(([grupo, g]) => ({ rotulo: rotuloTipoBem(grupo), itens: g.itens, valor: g.valor, percentual: total > 0 ? (g.valor / total) * 100 : 0 }))
    .sort((a, b) => b.valor - a.valor);

  const rurais = bens.filter((b) => b.grupoIrpf === 'Imóveis Rurais - ANEXO A');
  return {
    categorias,
    total,
    quantidadeBens: bens.length,
    imoveisRurais: rurais.map((b) => ({
      denominacao: b.detalheImovelRural?.denominacaoImovel || b.descricao,
      municipio: b.detalheImovelRural?.municipioUf || '—',
      matricula: b.detalheImovelRural?.matricula || '—',
      areaHa: b.detalheImovelRural?.areaHa ?? 0,
      areaPlantadaHa: b.detalheImovelRural?.areaPropriaPlantadaHa ?? null,
      valorHa: b.detalheImovelRural?.valorMercadoHa ?? null,
      valor: valorBem(b),
      situacao: b.detalheImovelRural?.situacaoCredor || '—'
    })),
    demais: bens
      .filter((b) => b.grupoIrpf !== 'Imóveis Rurais - ANEXO A')
      .map((b) => ({ descricao: b.descricao, tipo: rotuloTipoBem(b.grupoIrpf), socio: b.socioNome || 'Grupo', liquidez: b.liquidez, valor: valorBem(b) }))
      .sort((a, b) => b.valor - a.valor)
  };
}

// ── Quadro de Produção ─────────────────────────────────────────────────────

const ICONE_CULTURA: [RegExp, string][] = [
  [/caf[eé]/i, 'coffee'],
  [/soja|feij[aã]o/i, 'bean'],
  [/milho|trigo|arroz|sorgo|aveia|cevada/i, 'wheat'],
  [/laranja|lim[aã]o|citr/i, 'citrus'],
  [/algod|cana|eucalipto|pasto/i, 'leaf']
];
const iconeDaCultura = (cultura: string) => ICONE_CULTURA.find(([re]) => re.test(cultura))?.[1] ?? 'sprout';

function montarLavoura(entrada: ApresentacaoEntrada, colunas: ColunaPeriodo[]): ApresentacaoDTO['lavoura'] {
  const safras = colunas.map((c) => c.rotulo);
  const nomes = Array.from(new Set(entrada.quadroSafra.filter((r) => safras.includes(r.anoSafra)).map((r) => r.cultura)));

  const culturas: CulturaQuadro[] = nomes.map((cultura) => {
    const regs = safras.map((s) => entrada.quadroSafra.find((r) => r.cultura === cultura && r.anoSafra === s) ?? null);
    const calc = regs.map((r) => (r ? calcularSafra(r) : null));
    const un = regs.find(Boolean)?.unidadeProducao ?? 'sc';
    const col = (f: (i: number) => string | null) => safras.map((_, i) => (regs[i] ? f(i) : null));
    return {
      cultura,
      icone: iconeDaCultura(cultura),
      linhas: [
        { rotulo: 'Área plantada total', valores: col((i) => `${numero(regs[i]!.hectares)} ha`) },
        { rotulo: 'Área própria', valores: col((i) => `${numero(regs[i]!.haPropria)} ha`) },
        { rotulo: 'Área arrendada', valores: col((i) => `${numero(regs[i]!.haArrendada)} ha`) },
        { rotulo: 'Rendimento por hectare', valores: col((i) => `${numero(regs[i]!.rendimento)} ${un}/ha`) },
        { rotulo: 'Total de produção', valores: col((i) => `${numero(calc[i]!.totalProducao)} ${un}`) },
        { rotulo: 'Preço médio', valores: col((i) => moeda(regs[i]!.precoMedio)) },
        { rotulo: 'Custo de produção/ha', valores: col((i) => `${moeda(regs[i]!.custoProducao)}/ha`) },
        { rotulo: 'RECEITA BRUTA (R$)', valores: col((i) => moeda(calc[i]!.receitaBruta)), estilo: 'destaque' },
        { rotulo: 'DESPESA (R$)', valores: col((i) => moeda(calc[i]!.despesa)), estilo: 'despesa' },
        { rotulo: 'RECEITA LÍQUIDA (R$)', valores: col((i) => moeda(calc[i]!.receitaLiquida)), estilo: 'receita' },
        { rotulo: 'MARGEM (%)', valores: col((i) => percentual(calc[i]!.margem)), estilo: 'destaque' }
      ]
    };
  });

  // Totais por safra — mesmo cálculo do rodapé "Totais por Safra" do Quadro de Produção (todas as culturas).
  const totaisNumericos = safras.map((s) => {
    const regs = entrada.quadroSafra.filter((r) => r.anoSafra === s);
    const calcs = regs.map(calcularSafra);
    const receitaBruta = calcs.reduce((t, c) => t + c.receitaBruta, 0);
    const despesa = calcs.reduce((t, c) => t + c.despesa, 0);
    return { area: regs.reduce((t, r) => t + r.hectares, 0), receitaBruta, despesa, receitaLiquida: receitaBruta - despesa, n: regs.length };
  });
  const tot = (f: (t: (typeof totaisNumericos)[number]) => string) => totaisNumericos.map((t) => (t.n > 0 ? f(t) : null));
  const totais: LinhaTabela[] = [
    { rotulo: 'Total de área utilizada (ha)', valores: tot((t) => `${numero(t.area)} ha`), estilo: 'destaque' },
    { rotulo: 'Total receita bruta', valores: tot((t) => moeda(t.receitaBruta)) },
    { rotulo: 'Total despesas', valores: tot((t) => moeda(t.despesa)), estilo: 'despesa' },
    { rotulo: 'Total receita líquida', valores: tot((t) => moeda(t.receitaLiquida)), estilo: 'receita' },
    {
      rotulo: 'Margem final (%)',
      valores: tot((t) => percentual(t.receitaBruta > 0 ? (t.receitaLiquida / t.receitaBruta) * 100 : 0)),
      estilo: 'destaque'
    }
  ];

  return {
    colunas,
    culturas,
    totais,
    totaisNumericos: totaisNumericos.map(({ receitaBruta, despesa, receitaLiquida }) => ({ receitaBruta, despesa, receitaLiquida }))
  };
}

function colunasAnoCivil(referencia: string): ColunaPeriodo[] {
  return anosPecuariaVisiveis(referencia).map((ano) => ({ rotulo: String(ano), status: classificarSafra(safraDoAno(ano), referencia) }));
}

function montarPecuaria(entrada: ApresentacaoEntrada, referencia: string): ApresentacaoDTO['pecuaria'] {
  const colunas = colunasAnoCivil(referencia);
  const regs = colunas.map((c) => entrada.pecuariaBovina.find((r) => r.anoCivil === Number(c.rotulo)) ?? null);
  if (regs.every((r) => r === null)) return null;

  const col = (f: (r: PecuariaBovinaAno) => string | null) => regs.map((r) => (r ? f(r) : null));
  const qtd = (v: number) => (v > 0 ? numero(v) : null);
  const rs = (v: number) => (v > 0 ? moeda(v) : null);
  const ha = (v: number) => (v > 0 ? `${numero(v)} ha` : null);
  const cat = (k: keyof PecuariaBovinaAno, rotulo: string): LinhaTabela => ({ rotulo, valores: col((r) => numero(r[k] as number)) });

  return {
    colunas,
    estoque: [
      cat('femeas0a12', 'Fêmeas 0–12 meses'),
      cat('femeas12a24', 'Fêmeas 12–24 meses'),
      cat('femeas24a36', 'Fêmeas 24–36 meses'),
      cat('femeasAcima36', 'Fêmeas +36 meses'),
      cat('machos0a12', 'Machos 0–12 meses'),
      cat('machos12a24', 'Machos 12–24 meses'),
      cat('machos24a36', 'Machos 24–36 meses'),
      cat('machosAcima36', 'Machos +36 meses'),
      { rotulo: 'Plantel total', valores: col((r) => numero(estoqueTotalBovino(r))), estilo: 'destaque' }
    ],
    bovinos: [
      { rotulo: 'Ciclo produtivo pecuário', valores: col((r) => r.cicloProdutivo || null) },
      { rotulo: 'Área de pastagem total', valores: col((r) => `${numero(r.areaPastagemPropria + r.areaPastagemArrendada)} ha`), estilo: 'destaque' },
      { rotulo: 'Própria', valores: col((r) => ha(r.areaPastagemPropria)), estilo: 'sub' },
      { rotulo: 'Arrendada', valores: col((r) => ha(r.areaPastagemArrendada)), estilo: 'sub' },
      { rotulo: 'Tipo de terminação', valores: col((r) => r.tipoTerminacao || null) }
    ],
    custos: [
      { rotulo: 'Custo total (R$/cabeça)', valores: col((r) => moeda(custoTotalPorCabecaBovino(r))), estilo: 'destaque' },
      { rotulo: 'Cabeças adquiridas (R$/cabeça)', valores: col((r) => rs(r.custoAquisicaoPorCabeca)), estilo: 'sub' },
      { rotulo: 'Custo de produção da pastagem (R$/ha)', valores: col((r) => rs(r.custoPastagemPorHectare)), estilo: 'sub' },
      { rotulo: 'Diária de confinamento (R$/dia)', valores: col((r) => rs(r.diariaConfinamento)), estilo: 'sub' },
      { rotulo: 'Dias de confinamento', valores: col((r) => qtd(r.diasConfinamento)), estilo: 'sub' },
      { rotulo: 'Quantidade de animais confinados', valores: col((r) => qtd(r.qtdAnimaisConfinados)), estilo: 'sub' }
    ],
    confinamento: [
      { rotulo: 'Capacidade do confinamento (cab.)', valores: col((r) => qtd(r.capacidadeLotacaoConfinamento)) },
      { rotulo: 'Ganho de peso médio diário (kg/dia)', valores: col((r) => (r.ganhoPesoMedioDiarioKg > 0 ? numero(r.ganhoPesoMedioDiarioKg, 2) : null)) },
      { rotulo: 'Dias de confinamento por lote', valores: col((r) => qtd(r.diasConfinamentoPorLote)) }
    ],
    comercializados: [
      { rotulo: 'Faturamento machos (R$)', valores: col((r) => moeda(r.qtdMachosComercializados * r.pesoMedioMachos * r.precoMedioMachos)), estilo: 'destaque' },
      { rotulo: 'Quantidade de machos (cabeças)', valores: col((r) => qtd(r.qtdMachosComercializados)), estilo: 'sub' },
      { rotulo: 'Peso médio machos (@)', valores: col((r) => qtd(r.pesoMedioMachos)), estilo: 'sub' },
      { rotulo: 'Preço médio machos (R$/@)', valores: col((r) => rs(r.precoMedioMachos)), estilo: 'sub' },
      { rotulo: 'Faturamento fêmeas (R$)', valores: col((r) => moeda(r.qtdFemeasComercializadas * r.pesoMedioFemeas * r.precoMedioFemeas)), estilo: 'destaque' },
      { rotulo: 'Quantidade de fêmeas (cabeças)', valores: col((r) => qtd(r.qtdFemeasComercializadas)), estilo: 'sub' },
      { rotulo: 'Peso médio fêmeas (@)', valores: col((r) => qtd(r.pesoMedioFemeas)), estilo: 'sub' },
      { rotulo: 'Preço médio fêmeas (R$/@)', valores: col((r) => rs(r.precoMedioFemeas)), estilo: 'sub' },
      { rotulo: 'Faturamento outras categorias (R$)', valores: col((r) => moeda(r.qtdOutrasComercializadas * r.pesoMedioOutras * r.precoMedioOutras)), estilo: 'destaque' },
      { rotulo: 'Quantidade de outras (cabeças)', valores: col((r) => qtd(r.qtdOutrasComercializadas)), estilo: 'sub' },
      { rotulo: 'Peso médio outras (@)', valores: col((r) => qtd(r.pesoMedioOutras)), estilo: 'sub' },
      { rotulo: 'Preço médio outras (R$/@)', valores: col((r) => rs(r.precoMedioOutras)), estilo: 'sub' }
    ],
    resumo: [
      { rotulo: 'Receita total (R$)', valores: col((r) => moeda(calcularPecuariaBovina(r).receitaBruta)), estilo: 'destaque' },
      { rotulo: 'Custo total de produção (R$)', valores: col((r) => moeda(calcularPecuariaBovina(r).despesa)), estilo: 'despesa' },
      { rotulo: 'Resultado bruto (R$)', valores: col((r) => moeda(calcularPecuariaBovina(r).receitaLiquida)), estilo: 'receita' },
      { rotulo: 'Margem bruta (%)', valores: col((r) => percentual(calcularPecuariaBovina(r).margem)), estilo: 'destaque' },
      { rotulo: 'Total de cabeças comercializadas', valores: col((r) => numero(calcularQuantidadeTotalBovina(r).totalCabecas)) },
      { rotulo: 'Preço médio total (R$/@)', valores: col((r) => moeda(calcularQuantidadeTotalBovina(r).precoMedioTotal)) },
      { rotulo: 'Peso médio total (@)', valores: col((r) => numero(calcularQuantidadeTotalBovina(r).pesoMedio, 1)) }
    ]
  };
}

function montarAvesSuinos(entrada: ApresentacaoEntrada, referencia: string): ApresentacaoDTO['avesSuinos'] {
  const colunas = colunasAnoCivil(referencia);
  const atividades = (['Avicultura', 'Suinocultura'] as const)
    .map((atividade) => {
      const regs = colunas.map((c) => entrada.producaoAnimal.find((r) => r.tipo === atividade && r.anoCivil === Number(c.rotulo)) ?? null);
      if (regs.every((r) => r === null)) return null;
      const col = (f: (r: ProducaoAnimalAno) => string) => regs.map((r) => (r ? f(r) : null));
      return {
        atividade,
        linhas: [
          { rotulo: 'Plantel', valores: col((r) => `${numero(r.plantel)} cab.`) },
          { rotulo: 'Produção (cabeças)', valores: col((r) => `${numero(r.producaoCabecas)} cab.`) },
          { rotulo: 'Preço médio (R$/cabeça)', valores: col((r) => moeda(r.precoMedioPorCabeca)) },
          { rotulo: 'Custo médio (R$/cabeça)', valores: col((r) => moeda(r.custoMedioPorCabeca)) },
          { rotulo: 'RECEITA TOTAL (R$)', valores: col((r) => moeda(calcularProducaoAnimal(r).receitaBruta)), estilo: 'destaque' as const },
          { rotulo: 'CUSTO TOTAL DE PRODUÇÃO (R$)', valores: col((r) => moeda(calcularProducaoAnimal(r).despesa)), estilo: 'despesa' as const },
          { rotulo: 'RESULTADO BRUTO (R$)', valores: col((r) => moeda(calcularProducaoAnimal(r).receitaLiquida)), estilo: 'receita' as const },
          { rotulo: 'MARGEM BRUTA (%)', valores: col((r) => percentual(calcularProducaoAnimal(r).margem)), estilo: 'destaque' as const }
        ]
      };
    })
    .filter((a): a is NonNullable<typeof a> => a !== null);
  return atividades.length > 0 ? { colunas, atividades } : null;
}

function montarConsolidado(entrada: ApresentacaoEntrada, colunas: ColunaPeriodo[], safra: string): ApresentacaoDTO['consolidado'] {
  // Mesmo cálculo do "Resumo — Quadro de Produção": lavoura + blend 50/50 da pecuária.
  const porSafra = (s: string) =>
    consolidarProducaoTotal(
      consolidarMargemLavoura(entrada.quadroSafra.filter((r) => r.anoSafra === s)),
      receitaCustoPecuariaSafraBlend(s, entrada.pecuariaBovina, entrada.producaoAnimal)
    );
  const valores = colunas.map((c) => porSafra(c.rotulo));
  const atual = porSafra(safra);
  return {
    colunas: colunas.map((c) => ({ ...c, rotulo: safraCurta(c.rotulo) })),
    linhas: [
      { rotulo: 'Receita total (R$)', valores: valores.map((v) => moeda(v.receitaTotal)), estilo: 'destaque' },
      { rotulo: 'Custo total (R$)', valores: valores.map((v) => moeda(v.custoTotal)), estilo: 'despesa' },
      { rotulo: 'Resultado bruto (R$)', valores: valores.map((v) => moeda(v.margemRs)), estilo: 'receita' },
      { rotulo: 'Margem bruta (%)', valores: valores.map((v) => percentual(v.margemPercent, 0)), estilo: 'destaque' }
    ],
    serie: colunas.map((c, i) => ({ rotulo: safraCurta(c.rotulo), receita: valores[i].receitaTotal, custo: valores[i].custoTotal, resultado: valores[i].margemRs })),
    kpisSafra: { receita: atual.receitaTotal, resultado: atual.margemRs, margem: atual.margemPercent }
  };
}

// ── Passivos ───────────────────────────────────────────────────────────────

/** Mesmo rótulo que o Drawer de Contrato Bancário mostra para cada tipo de taxa. */
const ROTULO_TIPO_TAXA: Record<string, string> = {
  'Pré-fixado (% a.a.)': 'Pré-fixado',
  'CDI + spread': 'CDI + spread',
  'IPCA + spread': 'IPCA + spread',
  'Dólar + juros': 'Variação Cambial (VC)'
};

function montarBancos(entrada: ApresentacaoEntrada, safra: string): ApresentacaoDTO['bancos'] {
  const contratos = entrada.contratosBancarios;
  if (contratos.length === 0) return null;

  // Mesmos argumentos da BancosView: parcelas do Fluxo Detalhado (BRL), tipo de taxa e câmbio vigente.
  const parcelasPorContrato = new Map(
    entrada.fluxoDetalhado.contratos.map((f) => [f.contratoId, f.anos.flatMap((a) => a.parcelas.map((p) => ({ data: p.data, amortizacao: p.amortizacao })))])
  );
  const tipoTaxa = new Map(contratos.map((c) => [c.id, c.tipoTaxa as string]));
  const kpis = calcularKpisBancos(contratos, parcelasPorContrato, tipoTaxa, entrada.indices.usdBrl, entrada.hojeISO);

  const saldoPorBanco = new Map<string, number>();
  for (const c of contratos) saldoPorBanco.set(c.banco, (saldoPorBanco.get(c.banco) ?? 0) + (kpis.porContrato.get(c.id)?.saldoBrl ?? 0));

  const anoBase = anoCivilDaSafra(safra);
  const anosVencimento = [anoBase, anoBase + 1, anoBase + 2, anoBase + 3];
  const parcelasPorBanco = new Map<string, number[]>();
  for (const f of entrada.fluxoDetalhado.contratos) {
    const linha = parcelasPorBanco.get(f.banco) ?? anosVencimento.map(() => 0);
    for (const a of f.anos)
      for (const p of a.parcelas) {
        const i = anosVencimento.indexOf(Number(p.data.slice(0, 4)));
        if (i >= 0) linha[i] += p.parcela;
      }
    parcelasPorBanco.set(f.banco, linha);
  }

  const porBanco = Array.from(saldoPorBanco.entries())
    .map(([banco, saldo]) => ({ banco, saldo }))
    .sort((a, b) => b.saldo - a.saldo);

  return {
    quantidadeContratos: contratos.length,
    saldoTotal: kpis.saldoTotal,
    curtoPrazo: kpis.curtoPrazo,
    longoPrazo: kpis.longoPrazo,
    custoMedioPonderado: kpis.custoMedioPonderado,
    custoPorTipo: Array.from(kpis.gruposPorTaxa.entries()).map(([tipo, g]) => ({
      tipo: ROTULO_TIPO_TAXA[tipo] ?? tipo,
      taxa: g.saldo > 0 ? g.somaPonderada / g.saldo : 0,
      saldo: g.saldo
    })),
    contratosSemConversao: kpis.contratosSemConversao,
    porBanco,
    anosVencimento,
    tabela: porBanco.map(({ banco, saldo }) => {
      const porAno = parcelasPorBanco.get(banco) ?? anosVencimento.map(() => 0);
      return { banco, saldo, porAno, total: porAno.reduce((s, v) => s + v, 0) };
    })
  };
}

/** Mesma regra de `isCurtoPrazo` (src/lib/agro.ts) — CP se vence em até 360 dias —, com "hoje" injetável. */
function curtoPrazoFornecedor(vencimento: string, hojeISO: string): boolean {
  if (!vencimento) return true;
  const dias = Math.ceil((Date.parse(vencimento.slice(0, 10)) - Date.parse(hojeISO.slice(0, 10))) / 86_400_000);
  return dias <= 360;
}

function montarFornecedores(entrada: ApresentacaoEntrada): ApresentacaoDTO['fornecedores'] {
  const s = entrada.suppliers;
  if (s.length === 0) return null;
  const cp = (x: (typeof s)[number]) => curtoPrazoFornecedor(x.vencimento, entrada.hojeISO);
  const porNome = new Map<string, number>();
  for (const x of s) porNome.set(x.nome, (porNome.get(x.nome) ?? 0) + x.dividaTotal);
  return {
    dividaTotal: s.reduce((t, x) => t + x.dividaTotal, 0),
    quantidadeTitulos: s.length,
    quantidadeFornecedores: porNome.size,
    curtoPrazo: s.filter(cp).reduce((t, x) => t + x.dividaTotal, 0),
    longoPrazo: s.filter((x) => !cp(x)).reduce((t, x) => t + x.dividaTotal, 0),
    pendentesVencidos: s.filter((x) => x.status === 'PENDENTE' || x.status === 'VENCIDO').length,
    porFornecedor: Array.from(porNome.entries())
      .map(([nome, valor]) => ({ nome, valor }))
      .sort((a, b) => b.valor - a.valor),
    lista: [...s]
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
      .map((x) => ({
        nome: x.nome,
        categoria: x.categoria.charAt(0) + x.categoria.slice(1).toLowerCase(),
        cultura: x.cultura || '—',
        safra: x.safra ? safraCurta(x.safra) : '—',
        divida: x.dividaTotal,
        moeda: x.moeda,
        vencimento: dataBR(x.vencimento),
        prazo: cp(x) ? ('CP' as const) : ('LP' as const),
        status: x.status
      }))
  };
}

function montarAquisicaoCapex(entrada: ApresentacaoEntrada, safra: string): ApresentacaoDTO['aquisicaoCapex'] {
  const capexAno = anoCivilDaSafra(safra);
  const capexDoAno = entrada.capex.filter((c) => c.ano === capexAno);
  if (entrada.aquisicoes.length === 0 && capexDoAno.length === 0) return null;

  // Desvio deliberado da tela de Aquisição: lá "Safra Atual" é a última safra
  // com parcela; aqui é a safra da apresentação, para todo o deck falar da mesma safra.
  const parcelasSafra = entrada.aquisicoes.flatMap((a) => a.parcelas.filter((p) => p.safra === safra));
  // Mesma fórmula dos KPIs de CAPEX do Cadastro.
  const totalPlanejado = capexDoAno.reduce((s, c) => s + c.valorPlanejado, 0);
  const financiamento = capexDoAno.reduce((s, c) => s + c.valorPlanejado * ((c.percentualFinanciamento ?? 0) / 100), 0);

  return {
    safra,
    aquisicoes: entrada.aquisicoes.length,
    areaTotalHa: entrada.aquisicoes.reduce((s, a) => s + a.areaTotalHa, 0),
    sacasSafra: parcelasSafra.reduce((s, p) => s + p.sacas, 0),
    valorSafra: parcelasSafra.reduce((s, p) => s + p.valorTotal, 0),
    fazendas: entrada.aquisicoes.map((a) => ({
      nome: a.nomeFazenda,
      valorSafra: a.parcelas.filter((p) => p.safra === safra).reduce((s, p) => s + p.valorTotal, 0),
      inicio: dataBR(a.dataInicioPagamento),
      vencimento: dataBR(a.dataVencimento),
      total: a.valorTotalFluxo
    })),
    capexAno,
    capex: {
      totalPlanejado,
      totalExecutado: capexDoAno.reduce((s, c) => s + c.valorExecutado, 0),
      financiamento,
      capitalProprio: totalPlanejado - financiamento,
      itens: capexDoAno.map((c) => ({ descricao: c.descricao, tipo: c.tipo, planejado: c.valorPlanejado, executado: c.valorExecutado, status: c.status }))
    }
  };
}

function montarArrendamento(entrada: ApresentacaoEntrada, safra: string): ApresentacaoDTO['arrendamento'] {
  const ativos = entrada.arrendamentos.filter((a) => a.status === 'ATIVO');
  if (ativos.length === 0) return null;

  // Mesmo desvio documentado em Aquisição: KPIs da safra da apresentação.
  const parcelasSafra = ativos.flatMap((a) => a.parcelas.filter((p) => p.safra === safra));
  const todasSafras = Array.from(new Set(ativos.flatMap((a) => a.parcelas.map((p) => p.safra)))).sort();
  const visiveis = todasSafras.filter((s) => anoInicioSafra(s) >= anoInicioSafra(safra) - 3).slice(0, 9);

  const producaoSoja = (s: string): number | null => {
    const soja = entrada.quadroSafra.filter((r) => r.anoSafra === s && r.cultura.toLowerCase().includes('soja'));
    return soja.length === 0 ? null : soja.reduce((t, r) => t + calcularSafra(r).totalProducao, 0);
  };

  return {
    safra,
    areaTotalHa: ativos.reduce((s, a) => s + a.areaArrendadaHa, 0),
    sacasSafra: parcelasSafra.reduce((s, p) => s + p.sacasLiquidas, 0),
    custoSafra: parcelasSafra.reduce((s, p) => s + (p.valorTotal ?? 0), 0),
    custoParcial: parcelasSafra.some((p) => p.valorTotal == null),
    contratosAtivos: ativos.length,
    porSafra: visiveis.map((s) => ({
      safra: s,
      sacasArrendamento: ativos.flatMap((a) => a.parcelas.filter((p) => p.safra === s)).reduce((t, p) => t + p.sacasLiquidas, 0),
      producaoSoja: producaoSoja(s)
    })),
    porFazenda: ativos
      .map((a) => ({ rotulo: a.direcao === 'A_RECEBER' ? `${a.nomeFazenda} (a receber)` : a.nomeFazenda, valor: a.valorTotalFluxo }))
      .filter((f) => f.valor > 0)
      .sort((a, b) => b.valor - a.valor)
  };
}

// ── Fluxos, Comercialização e Análise Financeira ───────────────────────────

function montarFluxoSafra(entrada: ApresentacaoEntrada, safra: string) {
  // Preço de soja da Despesa Comercial — mesma prioridade da FluxoSafraView: travado na safra, senão mercado do dia.
  const commodity = commodityDaCultura('Soja');
  const definido = commodity ? entrada.precosDefinidos.find((p) => p.commodity === commodity && p.anoSafra === safra) : undefined;
  const mercado = commodity ? entrada.cotacoesCommodities.find((c) => c.commodity === commodity) : undefined;
  const precoSoja = definido?.precoBrl ?? mercado?.precoBrl ?? null;
  const precoSojaFonte = definido ? ('DEFINIDO' as const) : mercado ? ('MERCADO' as const) : null;

  const dto = montarFluxoSafraDTO({
    safra,
    quadroSafra: entrada.quadroSafra,
    pecuariaBovina: entrada.pecuariaBovina,
    producaoAnimal: entrada.producaoAnimal,
    suppliers: entrada.suppliers,
    contratosBancarios: entrada.contratosBancarios,
    parcelasBancos: entrada.cronograma.parcelas,
    linhasArrendamento: entrada.linhasArrendamento,
    linhasAquisicao: entrada.linhasAquisicao,
    contratosComerciais: entrada.contratosComerciais,
    itensManuais: entrada.itensFluxoManual,
    precoSoja,
    precoSojaFonte
  });
  return { safra, calculado: calcularFluxoSafra(dto) };
}

function montarComercializacao(entrada: ApresentacaoEntrada, safra: string): ApresentacaoDTO['comercializacao'][number] {
  const { porCultura } = calcularPosicaoComercializacao({
    quadroSafra: entrada.quadroSafra,
    contratos: entrada.contratosComerciais,
    precosDefinidos: entrada.precosDefinidos,
    safra
  });
  // Mesmos agregados dos KPIs da ComercializacaoView.
  const producaoTotal = porCultura.reduce((s, p) => s + p.producaoTotal, 0);
  const qtdFixada = porCultura.reduce((s, p) => s + p.quantidadeFixada, 0);
  const receitaFixada = porCultura.reduce((s, p) => s + p.receitaFixada, 0);
  return {
    safra,
    producaoTotal,
    qtdFixada,
    qtdAFixar: porCultura.reduce((s, p) => s + p.quantidadeAFixar, 0),
    percentFixado: producaoTotal > 0 ? (qtdFixada / producaoTotal) * 100 : 0,
    precoMedioFixado: qtdFixada > 0 ? receitaFixada / qtdFixada : null,
    receitaFixada,
    receitaAMercado: porCultura.reduce((s, p) => s + (p.valorAMercado ?? 0), 0),
    algumaCulturaSemCotacao: porCultura.some((p) => p.quantidadeAFixar > 0 && p.valorAMercado == null),
    porCultura
  };
}

const GRUPOS_INDICADORES: { titulo: string; grupo: GrupoIndicador }[] = [
  { titulo: 'Índices de liquidez', grupo: 'Liquidez' },
  { titulo: 'Estrutura de capital e endividamento', grupo: 'Estrutura de Capital' },
  { titulo: 'Cobertura e capacidade de pagamento', grupo: 'Cobertura' },
  { titulo: 'Rentabilidade e lucratividade', grupo: 'Rentabilidade' },
  { titulo: 'Eficiência operacional', grupo: 'Eficiência' },
  { titulo: 'Indicadores do agronegócio', grupo: 'Agronegócio' }
];

function montarAnalise(entrada: ApresentacaoEntrada, safra: string): ApresentacaoDTO['analise'][number] {
  // Mesmos argumentos da AnaliseFinanceiraView.
  const balanco = montarBalanco({
    safra,
    quadroSafra: entrada.quadroSafra,
    pecuariaBovina: entrada.pecuariaBovina,
    producaoAnimal: entrada.producaoAnimal,
    suppliers: entrada.suppliers,
    fluxoDetalhadoBancos: entrada.fluxoDetalhado.contratos.map((c) => ({ anos: c.anos })),
    anosCronograma: entrada.cronograma.anos,
    arrendamentos: entrada.arrendamentos,
    aquisicoes: entrada.aquisicoes,
    bensDireitos: entrada.bens,
    precosDefinidos: entrada.precosDefinidos,
    complementares: entrada.dadosComplementares.find((d) => d.safra === safra) ?? complementaresVazio(safra)
  });
  const indicadores: GrupoIndicadores[] = GRUPOS_INDICADORES.map(({ titulo, grupo }) => ({
    titulo,
    indicadores: balanco.indicadores
      .filter((i) => i.grupo === grupo)
      .map((i) => ({ nome: i.nome, valor: valorIndicador(i.valor, i.unidade), status: i.status as StatusIndicador }))
  }));
  return { safra, balanco, indicadores };
}

function montarFluxoMensal(entrada: ApresentacaoEntrada, safra: string): ApresentacaoDTO['fluxoMensal'] {
  // Mesma lista de safras da FluxoMensalView (ano civil → safra pelo 2º ano) e
  // mesmo padrão da tela: Multi-Safra desligado (só lavoura nas linhas de
  // custeio/receita; Fornecedores/Bancos/Arrendamentos/Aquisição sempre entram).
  const disponiveis = Array.from(
    new Set([
      ...entrada.quadroSafra.map((r) => r.anoSafra),
      ...entrada.pecuariaBovina.map((r) => safraDoAnoCivil(r.anoCivil)),
      ...entrada.producaoAnimal.map((r) => safraDoAnoCivil(r.anoCivil))
    ])
  ).sort();
  if (disponiveis.length === 0) return null;
  const janela = safrasDaJanela(safra, disponiveis);
  const horizonte = horizonteMeses(janela[0]);
  const lancamentos = [
    ...gerarLancamentosCusteioSafraProjecao({
      quadroSafra: entrada.quadroSafra,
      pecuariaBovina: entrada.pecuariaBovina,
      producaoAnimal: entrada.producaoAnimal,
      safrasDaJanela: janela,
      multiSafra: false,
      horizonte
    }),
    ...gerarLancamentosVinculados({
      suppliers: entrada.suppliers,
      contratosBancarios: entrada.fluxoDetalhado.contratos.map((c) => ({ banco: c.banco, anos: c.anos })),
      arrendamentos: entrada.arrendamentos,
      aquisicoes: entrada.aquisicoes,
      safrasDaJanela: janela
    }),
    ...gerarLancamentosManuais(entrada.itensLancamentoMensal.filter((i) => horizonte.some((h) => h.mes === i.mes && h.ano === i.ano)))
  ];
  const calculado = calcularFluxoMensal(lancamentos, horizonte);
  const meses = calculado.resumoPorMes;
  if (meses.length === 0) return null;

  const menor = meses.reduce((m, x) => (x.saldoAcumulado < m.saldoAcumulado ? x : m));
  const pico = meses.reduce((m, x) => (x.saldoAcumulado > m.saldoAcumulado ? x : m));
  const virada = meses.find((m, i) => i > 0 && meses[i - 1].saldoAcumulado < 0 && m.saldoAcumulado >= 0);
  const ultimo = meses[meses.length - 1];

  return {
    safras: janela,
    calculado,
    menorSaldo: { valor: menor.saldoAcumulado, mes: menor.label },
    viradaPositivo: virada ? { mes: virada.label, entradasMes: virada.entradas } : null,
    picoSaldo: { valor: pico.saldoAcumulado, mes: pico.label },
    saldoFinal: { valor: ultimo.saldoAcumulado, mes: ultimo.label }
  };
}

// ── Montagem ───────────────────────────────────────────────────────────────

export function montarApresentacaoDTO(entrada: ApresentacaoEntrada, safra: string): ApresentacaoDTO {
  const avisos: string[] = [];
  const disponiveis = safrasDisponiveisApresentacao(entrada);
  const seguinte = safraSeguinte(safra);
  const temSeguinte = disponiveis.includes(seguinte);
  const r = respostas(entrada);

  const historico = secaoTexto('Informações cadastrais', '(Histórico)', [
    { titulo: 'Origem da atividade', texto: r.historico_inicio },
    { titulo: 'Evolução e desenvolvimento da operação', texto: r.historico_evolucao },
    { titulo: 'Origem do patrimônio e início da operação', texto: r.historico_heranca },
    { titulo: 'Desafios climáticos e medidas de enfrentamento', texto: r.historico_crises }
  ]);
  const gestao = secaoTexto(
    'Informações cadastrais',
    '(Gestão e sucessão)',
    [
      { titulo: 'Gestão e administração da atividade', texto: r.gestao_conducao },
      { titulo: 'Parcerias e composição societária', texto: r.gestao_parceria },
      { titulo: 'Divisão de responsabilidades entre os sócios', texto: r.gestao_distribuicao },
      { titulo: 'Participação nos custos e no faturamento', texto: r.gestao_custos_faturamento },
      { titulo: 'Planejamento sucessório e atuação dos herdeiros', texto: r.gestao_sucessao }
    ],
    caixasDe(LAYOUT_GESTAO)
  );
  const missao = secaoTexto(
    'Informações cadastrais',
    undefined,
    [
      { titulo: 'Participações societárias e atividades das empresas', texto: r.coligadas_participacoes },
      { titulo: 'Missão', texto: entrada.perfil?.missao ?? null },
      { titulo: 'Visão', texto: entrada.perfil?.visao ?? null },
      { titulo: 'Valores', texto: entrada.perfil?.valores ?? null }
    ],
    caixasDe(LAYOUT_MISSAO)
  );
  const agriculturaModus = secaoTexto(
    'Quadro de produção',
    'Agricultura (modus operandi)',
    [
      { titulo: 'Composição dos custos', texto: r.agricultura_custos },
      { titulo: 'Plantio, colheita e comercialização', texto: r.agricultura_cronograma },
      { titulo: 'Compra de insumos e defensivos', texto: r.agricultura_insumos },
      { titulo: 'Armazenagem', texto: r.agricultura_armazenagem },
      { titulo: 'Fornecedores e clientes', texto: r.agricultura_fornecedores_clientes },
      { titulo: 'Política de compras e fixação de preços', texto: r.agricultura_compras },
      { titulo: 'Prazos de pagamento e recebimento', texto: r.agricultura_prazos },
      { titulo: 'Atuação no mercado externo', texto: r.agricultura_exportacao }
    ],
    caixasDe([...LAYOUT_QUATRO_COLUNAS, ...LAYOUT_QUATRO_COLUNAS])
  );
  const pecuariaModusBase = secaoTexto(
    'Quadro de produção',
    'Pecuária (modus operandi)',
    [
      { titulo: 'Ciclo de produção', texto: r.pecuaria_ciclo },
      { titulo: 'Confinamento próprio', texto: r.pecuaria_confinamento },
      { titulo: 'Animais abatidos em confinamento', texto: r.pecuaria_percentual_confinados },
      { titulo: 'Composição dos custos', texto: r.pecuaria_custos },
      { titulo: 'Cronograma da atividade', texto: r.pecuaria_cronograma },
      { titulo: 'Fornecedores e clientes', texto: r.pecuaria_fornecedores_clientes },
      { titulo: 'Compras: troca, trava, à vista e prazo', texto: r.pecuaria_compras }
    ],
    caixasDe([...LAYOUT_PECUARIA_A, ...LAYOUT_DOIS_POR_DOIS])
  );
  const gestaoFinanceira = secaoTexto(
    'Gestão financeira',
    undefined,
    [
      { titulo: 'Fontes de financiamento', texto: r.financeiro_financiamento },
      { titulo: 'Política de hedge', texto: r.financeiro_hedge },
      { titulo: 'Gestão da exposição cambial', texto: r.financeiro_cambio },
      { titulo: 'Comercialização da safra: volumes, preços e tradings', texto: r.financeiro_posicao }
    ],
    caixasDe(LAYOUT_DOIS_POR_DOIS)
  );

  const textos = [historico, gestao, missao, agriculturaModus, pecuariaModusBase, gestaoFinanceira];
  const naoInformados = textos.flatMap((t) => t.paginacao.principal).filter((q) => !q.informado).length;
  if (naoInformados > 0) avisos.push(`${naoInformados} quadro(s) de texto sem resposta no questionário do Grupo Econômico — saem como "Não informado."`);

  const colunasLavoura = colunasSafra(janelaSeisSafras(entrada.quadroSafra.map((q) => q.anoSafra), safra), safra);
  const lavoura = montarLavoura(entrada, colunasLavoura);
  if (lavoura.culturas.length === 0) avisos.push('Nenhuma cultura no Quadro de Produção nas safras exibidas — slides de Agricultura saem sem culturas.');
  const pecuaria = montarPecuaria(entrada, safra);
  const avesSuinos = montarAvesSuinos(entrada, safra);

  const bancos = montarBancos(entrada, safra);
  if (!bancos) avisos.push('Sem contratos bancários ativos — slide de Bancos omitido.');
  else if (bancos.contratosSemConversao > 0) avisos.push(`${bancos.contratosSemConversao} contrato(s) em US$ sem câmbio para conversão — entram pelo valor em dólar.`);
  const fornecedores = montarFornecedores(entrada);
  if (!fornecedores) avisos.push('Sem fornecedores cadastrados — slide de Fornecedores omitido.');
  const aquisicaoCapex = montarAquisicaoCapex(entrada, safra);
  const arrendamento = montarArrendamento(entrada, safra);

  const colunasFluxo = [montarFluxoSafra(entrada, safra), ...(temSeguinte ? [montarFluxoSafra(entrada, seguinte)] : [])];
  const comercializacao = [safra, ...(temSeguinte ? [seguinte] : [])]
    .filter((s) => entrada.quadroSafra.some((q) => q.anoSafra === s))
    .map((s) => montarComercializacao(entrada, s));
  const analise = [montarAnalise(entrada, safra), ...(temSeguinte ? [montarAnalise(entrada, seguinte)] : [])];
  if (!temSeguinte) avisos.push(`Safra ${seguinte} sem dados cadastrados — Fluxo de Safra, Comercialização e Análise Financeira saem só com ${safra}.`);
  if (analise.some((a) => a.balanco.dre.despesaComercial === null))
    avisos.push('Despesa comercial indisponível em alguma safra (sem preço de Soja definido em Cotações) — aparece como "indisponível" no DRE.');

  const fluxoMensal = montarFluxoMensal(entrada, safra);

  const geradoEm = entrada.hojeISO.slice(0, 10).split('-').reverse().join('/');

  return {
    grupo: entrada.conta.nome,
    safra,
    safraSeguinte: temSeguinte ? seguinte : null,
    geradoEm,
    historico,
    gestao,
    grupoEconomico: montarGrupoEconomico(entrada),
    integrantes: entrada.socios.map((s) => ({
      tipo: s.tipoPessoa,
      nome: s.nome,
      documento: (s.tipoPessoa === 'PF' ? s.cpf : s.cnpj) || '—',
      estadoCivil: s.tipoPessoa === 'PF' ? s.estadoCivil || '—' : '—',
      data: s.dataNascimento ? dataBR(s.dataNascimento) : '—'
    })),
    garantias: {
      itens: entrada.garantias.map((g) => ({
        descricao: g.descricao,
        tipoAtivo: g.tipoAtivo,
        tipoGarantia: g.tipoGarantia,
        banco: g.bancoVinculado || '—',
        operacao: g.numeroOperacao || '—',
        valor: g.moeda === 'USD' ? `US$ ${numero(g.valor)}` : moeda(g.valor)
      })),
      total: entrada.garantias.filter((g) => g.moeda !== 'USD').reduce((s, g) => s + g.valor, 0)
    },
    patrimonio: montarPatrimonio(entrada),
    missao,
    lavoura,
    agriculturaModus,
    pecuaria,
    pecuariaModus: { ...pecuariaModusBase, taxaDesfrute: entrada.perfil?.pecuariaTaxaDesfrutePercent ?? null },
    avesSuinos,
    consolidado: montarConsolidado(entrada, colunasLavoura, safra),
    bancos,
    fornecedores,
    aquisicaoCapex,
    arrendamento,
    fluxoSafra: { colunas: colunasFluxo, statusAnalise: colunasFluxo[0].calculado.statusCobertura },
    comercializacao,
    analise,
    fluxoMensal,
    gestaoFinanceira,
    avisos
  };
}

