// Entrada sintética da Apresentação do Grupo — usada pelos testes (dto.test.ts)
// e pelo script de inspeção visual (scripts/gerar-apresentacao-exemplo.ts).
// Dados fictícios, de ordem de grandeza realista; nenhum dado de cliente.

import type { CronogramaConsolidado, FluxoContrato, FluxoDetalhado } from '@/server/contratos-bancarios';
import type { ApresentacaoEntrada } from '../tipos';
import type { ContratoBancario, CulturaSafraAno } from '@/types';

const TEXTO_LONGO =
  'A operação começou com pecuária extensiva em área herdada da geração anterior e foi ampliada com recursos próprios, crédito rural e aquisição parcelada de áreas vizinhas. ' +
  'Ao longo de duas décadas, o grupo incorporou plantio direto, correção de solo orientada por análise, mecanização compatível com a escala e integração lavoura-pecuária em talhões selecionados. ' +
  'A gestão passou a acompanhar produtividade por hectare, custo por saca, ganho médio diário, conversão alimentar e margem por atividade, com orçamento anual aprovado pelos sócios. ';

function culturaSafra(cultura: string, anoSafra: string, hectares: number, rendimento: number, precoMedio: number, custoProducao: number): CulturaSafraAno {
  return {
    id: `${cultura}-${anoSafra}`,
    cultura,
    anoSafra,
    hectares,
    haPropria: hectares,
    haArrendada: 0,
    rendimento,
    unidadeProducao: 'sc',
    precoMedio,
    custoProducao
  };
}

/** Parcelas anuais SAC simples — só para a fixture (o motor real é src/lib/amortizacao.ts). */
function fluxoSac(c: ContratoBancario, juros: number): FluxoContrato {
  const inicio = Number(c.dataContratacao.slice(0, 4)) + 1;
  const fim = Number(c.dataVencimento.slice(0, 4));
  const n = fim - inicio + 1;
  let saldo = c.saldoAtual;
  const anos = Array.from({ length: n }, (_, i) => {
    const ano = inicio + i;
    const amort = c.saldoAtual / n;
    const j = saldo * (juros / 100);
    const saldoInicial = saldo;
    saldo -= amort;
    const parcela = { numero: i + 1, data: `${ano}-08-15`, saldoInicial, juros: j, amortizacao: amort, parcela: j + amort, saldoFinal: saldo };
    return { ano, saldoInicial, juros: j, amortizacao: amort, parcela: j + amort, saldoFinal: saldo, parcelas: [parcela] };
  });
  return {
    contratoId: c.id,
    banco: c.banco,
    tipoOperacao: c.tipoOperacao,
    sistemaAmortizacao: c.sistemaAmortizacao,
    periodicidadePrincipal: c.periodicidadePrincipal,
    periodicidadeJuros: c.periodicidadeJuros,
    moeda: c.moeda,
    saldoContratado: c.saldoInicial,
    saldoAtual: c.saldoAtual,
    dataVencimento: c.dataVencimento,
    tipoTaxa: c.tipoTaxa,
    taxaCadastrada: c.taxaJuros,
    taxaEfetiva: juros,
    memoriaTaxa: `${juros.toFixed(2)}% a.a.`,
    cenarioTaxa: 'PADRAO',
    agrupadoPorAno: false,
    anos,
    totalJuros: anos.reduce((s, a) => s + a.juros, 0),
    totalAmortizacao: anos.reduce((s, a) => s + a.amortizacao, 0),
    totalParcelas: anos.reduce((s, a) => s + a.parcela, 0)
  };
}

function contrato(id: string, banco: string, saldo: number, taxa: number, tipoTaxa: ContratoBancario['tipoTaxa'], contratacao: string, vencimento: string): ContratoBancario {
  return {
    id,
    banco,
    tipoOperacao: 'CUSTEIO AGRICOLA',
    saldoInicial: saldo,
    saldoAtual: saldo,
    taxaJuros: taxa,
    tipoTaxa,
    baseCalculo: '252 dias úteis',
    capitalizacao: 'Composta',
    sistemaAmortizacao: 'SAC',
    periodicidadePrincipal: 'Anual',
    periodicidadeJuros: 'Anual',
    possuiCarencia: false,
    dataContratacao: contratacao,
    dataVencimento: vencimento,
    moeda: 'BRL',
    taxaEfetivaAplicada: taxa
  };
}

export function entradaExemplo(): ApresentacaoEntrada {
  const contratos = [
    contrato('c1', 'Banco do Brasil', 42_000_000, 12.5, 'Pré-fixado (% a.a.)', '2025-07-10', '2030-07-10'),
    contrato('c2', 'Itaú', 28_500_000, 15.9, 'CDI + spread', '2025-09-01', '2029-09-01'),
    contrato('c3', 'Rabobank', 9_800_000, 11.2, 'Pré-fixado (% a.a.)', '2026-03-01', '2028-03-01'),
    contrato('c4', 'Sicredi', 6_200_000, 13.4, 'IPCA + spread', '2025-05-20', '2031-05-20')
  ];
  const fluxos = contratos.map((c) => fluxoSac(c, c.taxaJuros));
  const fluxoDetalhado: FluxoDetalhado = {
    contratos: fluxos,
    totalJuros: fluxos.reduce((s, f) => s + f.totalJuros, 0),
    totalAmortizacao: fluxos.reduce((s, f) => s + f.totalAmortizacao, 0),
    totalParcelas: fluxos.reduce((s, f) => s + f.totalParcelas, 0)
  };
  const parcelas = fluxos.flatMap((f) => f.anos.flatMap((a) => a.parcelas.map((p) => ({ data: p.data, juros: p.juros, amortizacao: p.amortizacao }))));
  const anosMap = new Map<number, { juros: number; amortizacao: number }>();
  for (const p of parcelas) {
    const a = Number(p.data.slice(0, 4));
    const v = anosMap.get(a) ?? { juros: 0, amortizacao: 0 };
    v.juros += p.juros;
    v.amortizacao += p.amortizacao;
    anosMap.set(a, v);
  }
  const cronograma: CronogramaConsolidado = {
    anos: Array.from(anosMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([ano, v]) => ({ ano, juros: v.juros, amortizacao: v.amortizacao, total: v.juros + v.amortizacao, porTipo: [] })),
    parcelas,
    totalJuros: fluxoDetalhado.totalJuros,
    totalAmortizacao: fluxoDetalhado.totalAmortizacao,
    totalGeral: fluxoDetalhado.totalParcelas,
    anoInicial: 2026,
    anoFinal: 2031,
    contratosSemIndice: 0
  };

  const quadroSafra: CulturaSafraAno[] = [
    ...['2022/2023', '2023/2024', '2024/2025', '2025/2026', '2026/2027', '2027/2028'].map((s, i) => culturaSafra('Soja', s, 4000 + i * 250, 62 + i, 118 + i * 2, 5600 + i * 80)),
    ...['2023/2024', '2024/2025', '2025/2026', '2026/2027', '2027/2028'].map((s, i) => culturaSafra('Milho', s, 1300 + i * 50, 110 + i * 2, 55 + i, 4200 + i * 60)),
    culturaSafra('Café Irrigado', '2027/2028', 300, 48, 1750, 32000)
  ];

  return {
    conta: { nome: 'Grupo Exemplo Agro', razaoSocial: 'Exemplo Agropecuária Ltda', cnpj: '00.000.000/0001-00' },
    perfil: {
      email: 'financeiro@exemplo.agr.br',
      telefone: '(62) 3000-0000',
      atividadePrincipal: 'Agronegócio',
      fundacao: '1988-03-15',
      sede: 'Rio Verde - GO',
      consultorResponsavel: 'Consultoria Exemplo',
      respostas: {
        historico_inicio: 'A atividade começou em 1988 no sudoeste goiano, com uma área de 600 hectares dedicada à pecuária de cria.',
        historico_heranca: TEXTO_LONGO,
        historico_evolucao: TEXTO_LONGO + TEXTO_LONGO + TEXTO_LONGO,
        historico_crises: 'Veranico na safra 2020/2021 reduziu a produtividade da soja em 18%; o grupo acionou o seguro rural e renegociou preventivamente o custeio.',
        gestao_conducao: 'A administração é conduzida por um diretor executivo da família, com gerentes agrícola e pecuário.',
        gestao_parceria: 'Exploração direta nas áreas próprias e arrendamentos com valor fixo em sacas.',
        gestao_sucessao: TEXTO_LONGO,
        agricultura_custos: 'Sementes, fertilizantes, defensivos, diesel e mão de obra, orçados por talhão.',
        agricultura_cronograma: 'Soja plantada de setembro a novembro e colhida de janeiro a março; milho safrinha em seguida.',
        pecuaria_ciclo: 'Ciclo completo, com recria a pasto e terminação em semiconfinamento.',
        financeiro_financiamento: 'Crédito rural de custeio e investimento, barter com fornecedores e capital próprio.',
        financeiro_hedge: 'Venda antecipada de até 30% da safra esperada, sem posições especulativas.'
      },
      pecuariaTaxaDesfrutePercent: 32,
      missao: 'Produzir alimentos com eficiência e responsabilidade.',
      visao: 'Ser referência regional em produtividade e gestão.',
      valores: 'Ética; segurança; disciplina financeira; respeito ao meio ambiente.'
    } as ApresentacaoEntrada['perfil'],
    socios: [
      { id: 's1', tipoPessoa: 'PF', nome: 'Ana Exemplo', cpf: '000.000.000-01', cargoOuAtividade: 'Diretora executiva', estadoCivil: 'Casado', dataNascimento: '1970-05-02' },
      { id: 's2', tipoPessoa: 'PF', nome: 'Bruno Exemplo', cpf: '000.000.000-02', estadoCivil: 'Solteiro' },
      {
        id: 's3',
        tipoPessoa: 'PJ',
        nome: 'Exemplo Participações',
        cnpj: '00.000.000/0002-00',
        tipoEmpresa: 'Holding',
        participacoes: [
          { socioDonoId: 's1', socioDonoNome: 'Ana Exemplo', percentual: 60 },
          { socioDonoId: 's2', socioDonoNome: 'Bruno Exemplo', percentual: 40 }
        ]
      },
      {
        id: 's4',
        tipoPessoa: 'PJ',
        nome: 'Exemplo Grãos',
        cnpj: '00.000.000/0003-00',
        tipoEmpresa: 'Empresa Operacional',
        cargoOuAtividade: 'Produção de grãos',
        participacoes: [{ socioDonoId: 's3', socioDonoNome: 'Exemplo Participações', percentual: 100 }]
      }
    ],
    bens: [
      {
        id: 'b1',
        grupoIrpf: 'Imóveis Rurais - ANEXO A',
        descricao: 'Fazenda Boa Vista',
        valorMercadoEstimado: 64_000_000,
        liquidez: 'Baixa',
        elegivelGarantia: true,
        geraFluxoCaixa: true,
        detalheImovelRural: { denominacaoImovel: 'Fazenda Boa Vista', municipioUf: 'Rio Verde/GO', matricula: '12.345', areaHa: 3200, areaPropriaPlantadaHa: 2900, valorMercadoHa: 20000, situacaoCredor: 'Livre' }
      },
      { id: 'b2', grupoIrpf: 'Máquinas Agrícolas', descricao: 'Colheitadeiras (2)', valorMercadoEstimado: 7_400_000, liquidez: 'Média', elegivelGarantia: true, geraFluxoCaixa: false },
      { id: 'b3', grupoIrpf: 'Benfeitorias e Instalações', descricao: 'Armazém 30 mil t', valorMercadoEstimado: 9_000_000, liquidez: 'Baixa', elegivelGarantia: false, geraFluxoCaixa: false, socioNome: 'Exemplo Participações' }
    ],
    garantias: [{ id: 'g1', tipoAtivo: 'Imóvel', tipoGarantia: 'Alienação fiduciária', descricao: 'Fazenda Boa Vista', bancoVinculado: 'Banco do Brasil', numeroOperacao: '40/0001', valor: 30_000_000, moeda: 'BRL' }],
    capex: [{ id: 'k1', descricao: 'Pivô central', tipo: 'Máquina / Equipamento', ano: 2027, valorPlanejado: 4_500_000, valorExecutado: 1_200_000, percentualFinanciamento: 70, status: 'Planejado' }],
    quadroSafra,
    pecuariaBovina: [
      {
        id: 'p1',
        anoCivil: 2026,
        femeas0a12: 800,
        femeas12a24: 700,
        femeas24a36: 600,
        femeasAcima36: 1500,
        machos0a12: 820,
        machos12a24: 650,
        machos24a36: 400,
        machosAcima36: 90,
        cicloProdutivo: 'Ciclo completo',
        areaPastagemPropria: 4200,
        areaPastagemArrendada: 0,
        tipoTerminacao: 'Semiconfinamento',
        custoAquisicaoPorCabeca: 2800,
        custoPastagemPorHectare: 900,
        diariaConfinamento: 14,
        diasConfinamento: 90,
        qtdAnimaisConfinados: 1200,
        valorArrobaFemea: 290,
        valorArrobaMacho: 310,
        qtdMachosComercializados: 1300,
        pesoMedioMachos: 20,
        precoMedioMachos: 310,
        qtdFemeasComercializadas: 600,
        pesoMedioFemeas: 15,
        precoMedioFemeas: 290,
        qtdOutrasComercializadas: 0,
        pesoMedioOutras: 0,
        precoMedioOutras: 0,
        capacidadeLotacaoConfinamento: 2000,
        ganhoPesoMedioDiarioKg: 1.4,
        diasConfinamentoPorLote: 95
      }
    ],
    producaoAnimal: [{ id: 'a1', tipo: 'Suinocultura', anoCivil: 2026, producaoCabecas: 12000, precoMedioPorCabeca: 780, custoMedioPorCabeca: 610, plantel: 4000 }],
    suppliers: [
      { id: 'f1', nome: 'Fertilizantes Alfa', categoria: 'FERTILIZANTES', cultura: 'Soja', safra: '2026/2027', dividaTotal: 14_000_000, moeda: 'BRL', vencimento: '2027-04-30', status: 'PENDENTE' },
      { id: 'f2', nome: 'Sementes Beta', categoria: 'SEMENTES', cultura: 'Soja', safra: '2026/2027', dividaTotal: 5_200_000, moeda: 'BRL', vencimento: '2027-03-15', status: 'PENDENTE' },
      { id: 'f3', nome: 'Defensivos Gama', categoria: 'DEFENSIVOS', cultura: 'Milho', safra: '2027/2028', dividaTotal: 3_800_000, moeda: 'BRL', vencimento: '2028-05-10', status: 'PENDENTE' }
    ],
    contratosBancarios: contratos,
    fluxoDetalhado,
    cronograma,
    indices: { cdiAA: 13.9, ipcaAA: 4.6, usdBrl: 5.4 },
    aquisicoes: [],
    linhasAquisicao: [],
    arrendamentos: [
      {
        id: 'r1',
        nomeFazenda: 'Fazenda Santa Rita',
        areaArrendadaHa: 900,
        dataInicio: '2024-07-01',
        dataVencimento: '2030-06-30',
        direcao: 'A_PAGAR',
        tipoPagamento: 'SACAS',
        periodicidade: 'Anual',
        sacasHa: 12,
        possuiPagamentoAntecipado: false,
        status: 'ATIVO',
        valorTotalFluxo: 7_800_000,
        totalSacas: 64_800,
        parcelas: ['2024/2025', '2025/2026', '2026/2027', '2027/2028', '2028/2029', '2029/2030'].map((s, i) => ({
          id: `r1-${i}`,
          safra: s,
          sacasBrutas: 10_800,
          sacasAntecipadas: 0,
          sacasLiquidas: 10_800,
          precoSc: 120,
          origemPreco: 'CONTRATO' as const,
          valorTotal: 1_296_000
        }))
      }
    ],
    linhasArrendamento: ['2024/2025', '2025/2026', '2026/2027', '2027/2028', '2028/2029', '2029/2030'].map((s) => ({
      safra: s,
      fazenda: 'Fazenda Santa Rita',
      cultura: 'Soja',
      direcao: 'A_PAGAR' as const,
      sacasBrutas: 10_800,
      sacasAntecipadas: 0,
      sacasLiquidas: 10_800,
      precoSc: 120,
      origemPreco: 'CONTRATO' as const,
      valorTotal: 1_296_000
    })),
    contratosComerciais: [
      { id: 'cc1', cultura: 'Soja', safra: '2026/2027', quantidadeSc: 90_000, precoFixado: 124, tipoContrato: 'VENDA_A_TERMO', dataContrato: '2026-05-10', dataVencimento: '2027-03-30', status: 'ATIVO', compradorNome: 'Trading Delta' }
    ],
    precosDefinidos: [{ id: 'pd1', commodity: 'Soja Grão', anoSafra: '2026/2027', precoBrl: 126, definidoEm: '2026-06-01' }],
    cotacoesCommodities: [],
    itensFluxoManual: [],
    itensLancamentoMensal: [],
    dadosComplementares: [],
    hojeISO: '2026-12-14'
  };
}
