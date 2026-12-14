// Gera o .pptx da Apresentação do Grupo a partir do DTO (dto.ts).
// Ordem e conteúdo seguem o modelo "Terra Partners – Design v2"; capa e
// encerramento são design próprio (o modelo trazia fotos e marca de outra
// empresa, que nunca vão para o arquivo gerado — decisão de 14/12/2026).

import type { ApresentacaoDTO } from '../tipos';
import { COR, card, texto } from './base';
import { criarDeck, encaixarLogo, slideLayout, LAYOUT_ABERTURA, LAYOUT_CAPA, type ContextoDeck, type LogoApresentacao } from './deck';
import { slidesGrupoEconomico, slidesIntegrantesGarantias, slidesPatrimonio } from './slides-cadastro';
import { slideAvesSuinos, slideConsolidado, slidesLavoura, slidesPecuaria } from './slides-producao';
import { slideAquisicaoCapex, slideArrendamento, slideBancos, slidesFornecedores } from './slides-passivos';
import { slideComercializacao, slideFluxoMensal, slideFluxoSafra, slidesAnalise } from './slides-financeiro';
import {
  slidesAgriculturaModus,
  slidesGestao,
  slidesGestaoFinanceira,
  slidesHistorico,
  slidesMissao,
  slidesPecuariaModus
} from './slides-texto';

export type { LogoApresentacao };

function logoEmCartao(ctx: ContextoDeck, slide: ReturnType<typeof slideLayout>, caixa: { x: number; y: number; w: number; h: number }) {
  if (!ctx.logo) return;
  card(ctx.pres, slide, caixa, { fundo: COR.branco, raio: 0.12, semSombra: true });
  const pad = 0.14;
  const pos = encaixarLogo(ctx.logo, { x: caixa.x + pad, y: caixa.y + pad, w: caixa.w - pad * 2, h: caixa.h - pad * 2 }, 'left');
  slide.addImage({ data: `${ctx.logo.mime};base64,${ctx.logo.base64}`, ...pos, altText: 'Logo do grupo' });
}

function slideCapa(ctx: ContextoDeck, dto: ApresentacaoDTO) {
  const slide = slideLayout(ctx, 'Abertura', LAYOUT_CAPA);
  logoEmCartao(ctx, slide, { x: 0.8, y: 0.75, w: 2.6, h: 1.0 });
  texto(slide, 'Apresentação institucional e financeira', { x: 0.8, y: 2.65, w: 9, h: 0.4 }, { tamanho: 13, negrito: true, maiusculas: true, cor: COR.olivaMedio, margem: 0 });
  texto(slide, dto.grupo, { x: 0.8, y: 3.1, w: 11.5, h: 1.3 }, { tamanho: 44, negrito: true, cor: COR.branco, vertical: 'top', margem: 0 });
  texto(slide, `Safra ${dto.safra}`, { x: 0.8, y: 4.45, w: 9, h: 0.55 }, { tamanho: 22, cor: 'D9D9D9', margem: 0 });
  texto(slide, `Documento gerado em ${dto.geradoEm} · Informações confidenciais`, { x: 0.8, y: 6.6, w: 9, h: 0.3 }, { tamanho: 9, cor: '8C9199', margem: 0 });
}

function slideAbertura(ctx: ContextoDeck, dto: ApresentacaoDTO) {
  const slide = slideLayout(ctx, 'Abertura', LAYOUT_ABERTURA);
  texto(slide, 'Indicadores financeiros', { x: 0.8, y: 2.55, w: 11.73, h: 0.9 }, { tamanho: 44, negrito: true, maiusculas: true, cor: '1F2A33', alinhar: 'center', vertical: 'middle', margem: 0 });
  texto(slide, `Safra ${dto.safra}`, { x: 0.8, y: 3.4, w: 11.73, h: 0.6 }, { tamanho: 22, negrito: true, maiusculas: true, cor: '5C6B77', alinhar: 'center', vertical: 'middle', margem: 0 });
  texto(slide, 'Informações sigilosas', { x: 2.0, y: 5.9, w: 9.33, h: 0.3 }, { tamanho: 11, negrito: true, maiusculas: true, cor: 'A6A6A6', alinhar: 'center', margem: 0 });
  texto(
    slide,
    'Este material contém informações financeiras e operacionais confidenciais, destinadas exclusivamente à análise da instituição financeira destinatária. Sua divulgação ou compartilhamento depende de autorização prévia.',
    { x: 2.0, y: 6.22, w: 9.33, h: 0.6 },
    { tamanho: 10, cor: 'A6A6A6', alinhar: 'center', margem: 0 }
  );
}

function slideEncerramento(ctx: ContextoDeck, dto: ApresentacaoDTO) {
  const slide = slideLayout(ctx, 'Encerramento', LAYOUT_CAPA);
  logoEmCartao(ctx, slide, { x: 0.8, y: 0.75, w: 2.6, h: 1.0 });
  texto(slide, 'Obrigado.', { x: 0.8, y: 2.6, w: 9, h: 1.0 }, { tamanho: 44, negrito: true, cor: COR.branco, margem: 0 });
  texto(slide, dto.grupo, { x: 0.8, y: 3.6, w: 11, h: 0.5 }, { tamanho: 20, cor: 'D9D9D9', margem: 0 });
  const contato = dto.grupoEconomico.campos.filter((c) => ['E-mail', 'Telefone', 'Sede', 'Consultor responsável'].includes(c.rotulo) && c.valor);
  contato.forEach((c, i) => {
    texto(slide, [
      { text: `${c.rotulo.toUpperCase()}  `, options: { fontSize: 9, bold: true, color: COR.olivaMedio } },
      { text: c.valor ?? '', options: { fontSize: 11, color: COR.branco } }
    ], { x: 0.8, y: 4.75 + i * 0.4, w: 10, h: 0.36 }, { vertical: 'middle', margem: 0 });
  });
}

/** Gera o arquivo .pptx (bytes). */
export async function gerarPptx(dto: ApresentacaoDTO, logo: LogoApresentacao | null): Promise<Uint8Array> {
  const ctx = criarDeck(`Apresentação do Grupo — ${dto.grupo} — Safra ${dto.safra}`, dto.grupo, logo);

  slideCapa(ctx, dto);
  slideAbertura(ctx, dto);

  slidesHistorico(ctx, dto.historico);
  slidesGestao(ctx, dto.gestao);
  slidesGrupoEconomico(ctx, dto.grupoEconomico);
  slidesIntegrantesGarantias(ctx, dto.integrantes, dto.garantias);
  slidesPatrimonio(ctx, dto.patrimonio);
  slidesMissao(ctx, dto.missao);

  const temAgricultura = dto.lavoura.culturas.length > 0 || dto.agriculturaModus.paginacao.principal.some((q) => q.informado);
  if (dto.lavoura.culturas.length > 0) slidesLavoura(ctx, dto.lavoura);
  if (temAgricultura) slidesAgriculturaModus(ctx, dto.agriculturaModus);
  if (dto.pecuaria) slidesPecuaria(ctx, dto.pecuaria);
  if (dto.pecuaria || dto.pecuariaModus.paginacao.principal.some((q) => q.informado) || dto.pecuariaModus.taxaDesfrute !== null)
    slidesPecuariaModus(ctx, dto.pecuariaModus);
  if (dto.avesSuinos) slideAvesSuinos(ctx, dto.avesSuinos);
  slideConsolidado(ctx, dto.consolidado, dto.safra);

  if (dto.bancos) slideBancos(ctx, dto.bancos);
  if (dto.fornecedores) slidesFornecedores(ctx, dto.fornecedores);
  if (dto.aquisicaoCapex) slideAquisicaoCapex(ctx, dto.aquisicaoCapex);
  if (dto.arrendamento) slideArrendamento(ctx, dto.arrendamento);

  slideFluxoSafra(ctx, dto.fluxoSafra);
  slideComercializacao(ctx, dto.comercializacao);
  slidesAnalise(ctx, dto.analise);
  if (dto.fluxoMensal) slideFluxoMensal(ctx, dto.fluxoMensal);
  slidesGestaoFinanceira(ctx, dto.gestaoFinanceira);

  slideEncerramento(ctx, dto);

  // 'STREAM' é a única saída Node em que o pptxgenjs 4.0.1 respeita `compression` (DEFLATE);
  // as demais gravam o zip sem compressão (~10x maior).
  const saida = await ctx.pres.write({ outputType: 'STREAM', compression: true });
  return saida as Uint8Array;
}
