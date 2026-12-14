// Tipos da Apresentação do Grupo (.pptx) — entrada (dados já carregados do
// banco) e DTO (um bloco por slide/seção do modelo "Terra Partners – Design v2").

import type { CronogramaConsolidado, FluxoDetalhado } from '@/server/contratos-bancarios';
import type { LinhaFluxoConsolidado } from '@/server/aquisicoes';
import type { LinhaFluxoConsolidadoArrendamento } from '@/server/arrendamentos';
import type { IndicesVigentes } from '@/lib/taxa-efetiva';
import type { FluxoMensalCalculado } from '@/lib/fluxo-mensal-calc';
import type { PosicaoCultura } from '@/lib/comercializacao';
import type { ResultadoPaginacaoTexto } from './paginar';
import type {
  Aquisicao,
  BalancoCalculado,
  BemDireito,
  Capex,
  ContratoArrendamento,
  ContratoBancario,
  ContratoComercial,
  Cotacao,
  CulturaSafraAno,
  DadosComplementaresFinanceiro,
  FluxoSafraCalculado,
  Garantia,
  ItemFluxoManual,
  ItemLancamentoManualMensal,
  PecuariaBovinaAno,
  PerfilGrupoEconomico,
  PrecoDefinidoSafra,
  ProducaoAnimalAno,
  Socio,
  StatusIndiceCobertura,
  StatusIndicador,
  Supplier
} from '@/types';

/** Tudo que a apresentação lê — as mesmas listas que `(app)/[tab]/page.tsx` carrega para as telas. */
export interface ApresentacaoEntrada {
  conta: { nome: string; razaoSocial?: string | null; cnpj?: string | null };
  perfil: PerfilGrupoEconomico | null;
  socios: Socio[];
  bens: BemDireito[];
  garantias: Garantia[];
  capex: Capex[];
  quadroSafra: CulturaSafraAno[];
  pecuariaBovina: PecuariaBovinaAno[];
  producaoAnimal: ProducaoAnimalAno[];
  suppliers: Supplier[];
  contratosBancarios: ContratoBancario[];
  fluxoDetalhado: FluxoDetalhado;
  cronograma: CronogramaConsolidado;
  indices: IndicesVigentes;
  aquisicoes: Aquisicao[];
  linhasAquisicao: LinhaFluxoConsolidado[];
  arrendamentos: ContratoArrendamento[];
  linhasArrendamento: LinhaFluxoConsolidadoArrendamento[];
  contratosComerciais: ContratoComercial[];
  precosDefinidos: PrecoDefinidoSafra[];
  cotacoesCommodities: Cotacao[];
  itensFluxoManual: ItemFluxoManual[];
  itensLancamentoMensal: ItemLancamentoManualMensal[];
  dadosComplementares: DadosComplementaresFinanceiro[];
  /** "YYYY-MM-DD" — injetável para teste; CP/LP de Bancos e Fornecedores dependem de "hoje", como nas telas. */
  hojeISO: string;
}

export type StatusColuna = 'Realizado' | 'Atual' | 'Previsão';

export interface ColunaPeriodo {
  /** "2026/2027" (safra) ou "2026" (ano civil). */
  rotulo: string;
  status: StatusColuna;
}

/** Uma linha de tabela já formatada; `valores[i]` = coluna i (null = "—"). */
export interface LinhaTabela {
  rotulo: string;
  valores: (string | null)[];
  estilo?: 'normal' | 'destaque' | 'receita' | 'despesa' | 'resultado' | 'secao' | 'sub';
}

export interface CampoRotulado {
  rotulo: string;
  valor: string | null;
}

export interface EntidadeSocietaria {
  nome: string;
  subtitulo?: string;
  donos: { percentual: number; nome: string }[];
}

export interface CategoriaPatrimonio {
  rotulo: string;
  itens: number;
  valor: number;
  percentual: number;
}

export interface CulturaQuadro {
  cultura: string;
  icone: string;
  linhas: LinhaTabela[];
}

export interface KpiValor {
  rotulo: string;
  valor: string;
  detalhe?: string;
  tom?: 'normal' | 'receita' | 'despesa' | 'destaque';
}

export interface FatiaRosca {
  rotulo: string;
  valor: number;
}

export interface IndicadorCard {
  nome: string;
  valor: string;
  status: StatusIndicador;
}

export interface GrupoIndicadores {
  titulo: string;
  indicadores: IndicadorCard[];
}

export interface FluxoSafraColuna {
  safra: string;
  calculado: FluxoSafraCalculado;
}

export interface BancosSecao {
  quantidadeContratos: number;
  saldoTotal: number;
  curtoPrazo: number;
  longoPrazo: number;
  custoMedioPonderado: number;
  custoPorTipo: { tipo: string; taxa: number; saldo: number }[];
  contratosSemConversao: number;
  porBanco: { banco: string; saldo: number }[];
  anosVencimento: number[];
  /** Uma linha por banco: saldo devedor + valor das parcelas (juros + amortização) por ano. */
  tabela: { banco: string; saldo: number; porAno: number[]; total: number }[];
}

export interface FornecedoresSecao {
  dividaTotal: number;
  quantidadeTitulos: number;
  quantidadeFornecedores: number;
  curtoPrazo: number;
  longoPrazo: number;
  pendentesVencidos: number;
  porFornecedor: { nome: string; valor: number }[];
  lista: {
    nome: string;
    categoria: string;
    cultura: string;
    safra: string;
    divida: number;
    moeda: string;
    vencimento: string;
    prazo: 'CP' | 'LP';
    status: string;
  }[];
}

export interface AquisicaoCapexSecao {
  safra: string;
  aquisicoes: number;
  areaTotalHa: number;
  sacasSafra: number;
  valorSafra: number;
  fazendas: { nome: string; valorSafra: number; inicio: string; vencimento: string; total: number }[];
  capexAno: number;
  capex: {
    totalPlanejado: number;
    totalExecutado: number;
    financiamento: number;
    capitalProprio: number;
    itens: { descricao: string; tipo: string; planejado: number; executado: number; status: string }[];
  };
}

export interface ArrendamentoSecao {
  safra: string;
  areaTotalHa: number;
  sacasSafra: number;
  custoSafra: number;
  custoParcial: boolean;
  contratosAtivos: number;
  porSafra: { safra: string; sacasArrendamento: number; producaoSoja: number | null }[];
  porFazenda: FatiaRosca[];
}

export interface ComercializacaoColuna {
  safra: string;
  producaoTotal: number;
  qtdFixada: number;
  qtdAFixar: number;
  percentFixado: number;
  precoMedioFixado: number | null;
  receitaFixada: number;
  receitaAMercado: number;
  algumaCulturaSemCotacao: boolean;
  porCultura: PosicaoCultura[];
}

export interface FluxoMensalSecao {
  safras: string[];
  calculado: FluxoMensalCalculado;
  menorSaldo: { valor: number; mes: string } | null;
  viradaPositivo: { mes: string; entradasMes: number } | null;
  picoSaldo: { valor: number; mes: string } | null;
  saldoFinal: { valor: number; mes: string } | null;
}

export interface SecaoTexto {
  titulo: string;
  subtitulo?: string;
  paginacao: ResultadoPaginacaoTexto;
}

export interface ApresentacaoDTO {
  grupo: string;
  safra: string;
  safraSeguinte: string | null;
  geradoEm: string; // dd/mm/aaaa

  historico: SecaoTexto;
  gestao: SecaoTexto;
  grupoEconomico: {
    campos: CampoRotulado[];
    socios: EntidadeSocietaria[];
    holdings: EntidadeSocietaria[];
    operacionais: EntidadeSocietaria[];
  };
  integrantes: { tipo: string; nome: string; documento: string; estadoCivil: string; data: string }[];
  garantias: { itens: { descricao: string; tipoAtivo: string; tipoGarantia: string; banco: string; operacao: string; valor: string }[]; total: number };
  patrimonio: {
    categorias: CategoriaPatrimonio[];
    total: number;
    quantidadeBens: number;
    imoveisRurais: {
      denominacao: string;
      municipio: string;
      matricula: string;
      areaHa: number;
      areaPlantadaHa: number | null;
      valorHa: number | null;
      valor: number;
      situacao: string;
    }[];
    demais: { descricao: string; tipo: string; socio: string; liquidez: string; valor: number }[];
  };
  missao: SecaoTexto;
  lavoura: {
    colunas: ColunaPeriodo[];
    culturas: CulturaQuadro[];
    totais: LinhaTabela[];
    totaisNumericos: { receitaBruta: number; despesa: number; receitaLiquida: number }[];
  };
  agriculturaModus: SecaoTexto;
  pecuaria: {
    colunas: ColunaPeriodo[];
    estoque: LinhaTabela[];
    bovinos: LinhaTabela[];
    custos: LinhaTabela[];
    confinamento: LinhaTabela[];
    comercializados: LinhaTabela[];
    resumo: LinhaTabela[];
  } | null;
  pecuariaModus: SecaoTexto & { taxaDesfrute: number | null };
  avesSuinos: { colunas: ColunaPeriodo[]; atividades: { atividade: string; linhas: LinhaTabela[] }[] } | null;
  consolidado: {
    colunas: ColunaPeriodo[];
    linhas: LinhaTabela[];
    serie: { rotulo: string; receita: number; custo: number; resultado: number }[];
    kpisSafra: { receita: number; resultado: number; margem: number };
  };
  bancos: BancosSecao | null;
  fornecedores: FornecedoresSecao | null;
  aquisicaoCapex: AquisicaoCapexSecao | null;
  arrendamento: ArrendamentoSecao | null;
  fluxoSafra: { colunas: FluxoSafraColuna[]; statusAnalise: StatusIndiceCobertura };
  comercializacao: ComercializacaoColuna[];
  analise: { safra: string; balanco: BalancoCalculado; indicadores: GrupoIndicadores[] }[];
  fluxoMensal: FluxoMensalSecao | null;
  gestaoFinanceira: SecaoTexto;
  /** Dados ausentes que o usuário deveria saber antes de enviar o deck (nunca escondidos). */
  avisos: string[];
}
