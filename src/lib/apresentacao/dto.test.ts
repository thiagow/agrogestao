import { describe, expect, it } from 'vitest';
import { montarBalanco, complementaresVazio } from '@/lib/balanco-calc';
import { classificarCobertura } from '@/lib/fluxo-safra-calc';
import { calcularKpisBancos } from '@/lib/bancos-kpis';
import { janelaSeisSafras, montarApresentacaoDTO, safrasDisponiveisApresentacao } from './dto';
import { TEXTO_NAO_INFORMADO } from './paginar';
import { entradaExemplo } from './__testes__/entrada-exemplo';

const SAFRA = '2026/2027';

describe('montarApresentacaoDTO — números saem das mesmas funções das telas', () => {
  const entrada = entradaExemplo();
  const dto = montarApresentacaoDTO(entrada, SAFRA);

  it('Balanço/DRE da safra = montarBalanco com os argumentos da AnaliseFinanceiraView', () => {
    const esperado = montarBalanco({
      safra: SAFRA,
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
      complementares: complementaresVazio(SAFRA)
    });
    expect(dto.analise[0].balanco).toEqual(esperado);
    expect(dto.analise[0].balanco.pl.total).toBeCloseTo(esperado.ativo.total - esperado.passivo.total, 6);
  });

  it('agrupa os 32 indicadores nos 6 grupos do modelo, sem perder nenhum', () => {
    const total = dto.analise[0].indicadores.reduce((s, g) => s + g.indicadores.length, 0);
    expect(total).toBe(dto.analise[0].balanco.indicadores.length);
    expect(dto.analise[0].indicadores.map((g) => g.titulo)).toHaveLength(6);
  });

  it('selo da análise do Fluxo de Safra segue o índice de cobertura (nunca selo verde com déficit)', () => {
    const col = dto.fluxoSafra.colunas[0].calculado;
    expect(dto.fluxoSafra.statusAnalise).toBe(classificarCobertura(col.indiceCobertura));
    expect(col.statusCobertura).toBe(dto.fluxoSafra.statusAnalise);
  });

  it('KPIs de Bancos = calcularKpisBancos (BRL pelas parcelas do Fluxo Detalhado)', () => {
    const k = calcularKpisBancos(
      entrada.contratosBancarios,
      new Map(entrada.fluxoDetalhado.contratos.map((f) => [f.contratoId, f.anos.flatMap((a) => a.parcelas)])),
      new Map(entrada.contratosBancarios.map((c) => [c.id, c.tipoTaxa])),
      entrada.indices.usdBrl,
      entrada.hojeISO
    );
    expect(dto.bancos?.saldoTotal).toBe(k.saldoTotal);
    expect(dto.bancos!.curtoPrazo + dto.bancos!.longoPrazo).toBeCloseTo(dto.bancos!.saldoTotal, 6);
    expect(dto.bancos!.porBanco.reduce((s, b) => s + b.saldo, 0)).toBeCloseTo(dto.bancos!.saldoTotal, 6);
  });

  it('inclui a safra seguinte quando ela tem dado', () => {
    expect(dto.safraSeguinte).toBe('2027/2028');
    expect(dto.analise.map((a) => a.safra)).toEqual([SAFRA, '2027/2028']);
    expect(dto.fluxoSafra.colunas.map((c) => c.safra)).toEqual([SAFRA, '2027/2028']);
  });

  it('texto não respondido vira "Não informado." e chave desconhecida do JSON é ignorada', () => {
    const e = entradaExemplo();
    e.perfil = { ...e.perfil!, respostas: { ...e.perfil!.respostas, chave_injetada: 'não deve aparecer' } };
    const d = montarApresentacaoDTO(e, SAFRA);
    const textos = [d.historico, d.gestao, d.missao, d.agriculturaModus, d.pecuariaModus, d.gestaoFinanceira].flatMap((s) => [
      ...s.paginacao.principal.map((q) => q.texto),
      ...s.paginacao.continuacoes.flatMap((p) => p.blocos.map((b) => b.texto))
    ]);
    expect(textos.join(' ')).not.toContain('não deve aparecer');
    expect(d.gestao.paginacao.principal.find((q) => q.titulo === 'Divisão de responsabilidades entre os sócios')?.texto).toBe(TEXTO_NAO_INFORMADO);
    expect(d.avisos.some((a) => a.includes('Não informado'))).toBe(true);
  });
});

describe('montarApresentacaoDTO — dado ausente não vira número', () => {
  it('sem safra seguinte: só a safra selecionada, com aviso', () => {
    const e = entradaExemplo();
    e.quadroSafra = e.quadroSafra.filter((r) => r.anoSafra <= SAFRA);
    e.pecuariaBovina = [];
    e.producaoAnimal = [];
    const d = montarApresentacaoDTO(e, SAFRA);
    expect(d.safraSeguinte).toBeNull();
    expect(d.analise).toHaveLength(1);
    expect(d.fluxoSafra.colunas).toHaveLength(1);
    expect(d.avisos.some((a) => a.includes('2027/2028'))).toBe(true);
  });

  it('sem contratos/fornecedores/arrendamentos/pecuária: seções omitidas, não zeradas', () => {
    const e = entradaExemplo();
    e.contratosBancarios = [];
    e.fluxoDetalhado = { contratos: [], totalJuros: 0, totalAmortizacao: 0, totalParcelas: 0 };
    e.suppliers = [];
    e.arrendamentos = [];
    e.pecuariaBovina = [];
    e.producaoAnimal = [];
    const d = montarApresentacaoDTO(e, SAFRA);
    expect(d.bancos).toBeNull();
    expect(d.fornecedores).toBeNull();
    expect(d.arrendamento).toBeNull();
    expect(d.pecuaria).toBeNull();
    expect(d.avesSuinos).toBeNull();
  });
});

describe('janelaSeisSafras', () => {
  it('até 4 anteriores, a referência e a seguinte', () => {
    const safras = ['2020/2021', '2021/2022', '2022/2023', '2023/2024', '2024/2025', '2025/2026', '2026/2027'];
    expect(janelaSeisSafras(safras, '2026/2027')).toEqual(['2022/2023', '2023/2024', '2024/2025', '2025/2026', '2026/2027', '2027/2028']);
  });

  it('com poucas safras anteriores, completa com as posteriores disponíveis', () => {
    expect(janelaSeisSafras(['2026/2027', '2027/2028', '2028/2029'], '2026/2027')).toEqual(['2026/2027', '2027/2028', '2028/2029']);
  });
});

describe('safrasDisponiveisApresentacao', () => {
  it('une lavoura e as safras do blend da pecuária, ordenadas', () => {
    expect(
      safrasDisponiveisApresentacao({ quadroSafra: [{ anoSafra: '2026/2027' }], pecuariaBovina: [{ anoCivil: 2028 }], producaoAnimal: [] })
    ).toEqual(['2026/2027', '2027/2028', '2028/2029']);
  });
});
