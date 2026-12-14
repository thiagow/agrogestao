// Carrega tudo que a Apresentação do Grupo lê — exatamente as mesmas funções
// de leitura que `(app)/[tab]/page.tsx` usa para as telas, para que o deck
// bata com o que o usuário vê no app. Cada `list*` resolve conta/propriedade
// pela sessão (requireContext) — nada vem de parâmetro do client.
//
// Módulo de servidor comum (sem 'use server'): é chamado pela rota
// /api/apresentacao, não exposto como server action.

import 'server-only';
import type { RequestContext } from '@/lib/session';
import type { ApresentacaoEntrada } from '@/lib/apresentacao/tipos';
import { listSuppliers } from './suppliers';
import { listSocios } from './socios';
import { listBensDireitos } from './bens-direitos';
import { listGarantias } from './garantias';
import { listCapex } from './capex';
import { getPerfilGrupo } from './perfil-grupo';
import { listQuadroSafra } from './quadro-safra';
import { listQuadroPecuariaBovina } from './quadro-pecuaria';
import { listQuadroProducaoAnimal } from './producao-animal';
import { listContratosBancarios, listCronogramaConsolidado, listFluxoDetalhado } from './contratos-bancarios';
import { listIndices } from './indices';
import { listAquisicoes, listFluxoConsolidadoAquisicoes } from './aquisicoes';
import { listArrendamentos, listFluxoConsolidadoArrendamentos } from './arrendamentos';
import { listContratosComerciais } from './contratos-comerciais';
import { listDadosComplementares } from './balanco';
import { listCotacoes, listPrecosDefinidos } from './cotacoes';
import { listItensFluxoManual } from './fluxo-safra';
import { listItensLancamentoManualMensal } from './lancamentos-manuais';

export async function carregarEntradaApresentacao(ctx: RequestContext, hojeISO: string): Promise<ApresentacaoEntrada> {
  const [
    perfil,
    socios,
    bens,
    garantias,
    capex,
    quadroSafra,
    pecuariaBovina,
    producaoAnimal,
    suppliers,
    contratosBancarios,
    fluxoDetalhado,
    cronograma,
    indices,
    aquisicoes,
    linhasAquisicao,
    arrendamentos,
    linhasArrendamento,
    contratosComerciais,
    precosDefinidos,
    cotacoes,
    itensFluxoManual,
    itensLancamentoMensal,
    dadosComplementares
  ] = await Promise.all([
    getPerfilGrupo(),
    listSocios(),
    listBensDireitos(),
    listGarantias(),
    listCapex(),
    listQuadroSafra(),
    listQuadroPecuariaBovina(),
    listQuadroProducaoAnimal(),
    listSuppliers(),
    listContratosBancarios(),
    listFluxoDetalhado(),
    listCronogramaConsolidado(),
    listIndices(),
    listAquisicoes(),
    listFluxoConsolidadoAquisicoes(),
    listArrendamentos(),
    listFluxoConsolidadoArrendamentos(),
    listContratosComerciais(),
    listPrecosDefinidos(),
    listCotacoes(),
    listItensFluxoManual(),
    listItensLancamentoManualMensal(),
    listDadosComplementares()
  ]);

  return {
    conta: { nome: ctx.conta.nome, razaoSocial: ctx.conta.razaoSocial, cnpj: ctx.conta.cnpj },
    perfil,
    socios,
    bens,
    garantias,
    capex,
    quadroSafra,
    pecuariaBovina,
    producaoAnimal,
    suppliers,
    contratosBancarios,
    fluxoDetalhado,
    cronograma,
    indices,
    aquisicoes,
    linhasAquisicao,
    arrendamentos,
    linhasArrendamento,
    contratosComerciais,
    precosDefinidos,
    cotacoesCommodities: cotacoes.commodities,
    itensFluxoManual,
    itensLancamentoMensal,
    dadosComplementares,
    hojeISO
  };
}
