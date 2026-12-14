// Slides de Informações Cadastrais com dados estruturados: grupo econômico,
// estrutura societária, integrantes, garantias e patrimônio.

import { paginarLista } from '../paginar';
import { moeda, numero, percentual } from '../formatar';
import type { ApresentacaoDTO, EntidadeSocietaria } from '../tipos';
import {
  COR,
  cabecalho,
  card,
  icone,
  linhaSimples,
  rosca,
  tabela,
  texto,
  tituloSecao,
  type Slide
} from './base';
import { slideConteudo, type ContextoDeck } from './deck';

const SECAO = 'Informações cadastrais';

/** Até 4 entidades por linha da estrutura societária — o excedente vai para um slide extra. */
const POR_LINHA = 4;

function linhaEstrutura(
  ctx: ContextoDeck,
  slide: Slide,
  y: number,
  iconeNome: string,
  rotulo: string,
  sub: string,
  entidades: EntidadeSocietaria[],
  estilo: 'pf' | 'holding' | 'operacional'
) {
  icone(slide, iconeNome, { x: 4.28, y: y + 0.08, w: 0.48, h: 0.48 });
  texto(slide, [
    { text: rotulo.toUpperCase(), options: { bold: true, fontSize: 9, color: COR.grafite, breakLine: true } },
    { text: sub, options: { fontSize: 8, color: COR.cinzaMedio } }
  ], { x: 4.85, y, w: 1.1, h: 0.66 }, { vertical: 'middle', margem: 0 });

  for (let i = 0; i < POR_LINHA; i++) {
    const x = 5.98 + i * 1.64;
    const e = entidades[i];
    if (!e) {
      slide.addShape(ctx.pres.ShapeType.roundRect, {
        x,
        y,
        w: 1.51,
        h: 0.66,
        rectRadius: 0.1,
        fill: { color: COR.fundo, transparency: 100 },
        line: { color: 'C8C8C8', width: 1, dashType: 'dash' }
      });
      continue;
    }
    const escuro = estilo === 'operacional';
    card(ctx.pres, slide, { x, y, w: 1.51, h: 0.66 }, { fundo: escuro ? COR.preto : estilo === 'holding' ? COR.cinzaClaro : COR.cinzaCard, raio: 0.1 });
    texto(
      slide,
      [
        { text: e.nome.toUpperCase(), options: { bold: true, fontSize: 8.5, color: escuro ? COR.branco : COR.preto, breakLine: !!e.subtitulo } },
        ...(e.subtitulo ? [{ text: e.subtitulo, options: { fontSize: 7.5, color: escuro ? 'D9D9D9' : COR.cinzaTexto } }] : [])
      ],
      { x: x + 0.05, y, w: 1.41, h: 0.66 },
      { alinhar: 'center', vertical: 'middle', margem: 0 }
    );
    e.donos.slice(0, 3).forEach((d, j) => {
      const yd = y + 0.74 + j * 0.34;
      card(ctx.pres, slide, { x, y: yd, w: 1.51, h: 0.28 }, { fundo: 'F4F4F4', raio: 0.15, semSombra: true });
      texto(slide, [
        { text: `${numero(d.percentual, d.percentual % 1 === 0 ? 0 : 2)}%`, options: { bold: true } },
        { text: ` | ${d.nome}` }
      ], { x: x + 0.05, y: yd, w: 1.41, h: 0.28 }, { tamanho: 7.5, vertical: 'middle', margem: 0 });
    });
    if (e.donos.length > 3)
      texto(slide, `+${e.donos.length - 3} sócio(s)`, { x, y: y + 0.74 + 3 * 0.34, w: 1.51, h: 0.2 }, { tamanho: 7, italico: true, cor: COR.cinzaMedio, alinhar: 'center', margem: 0 });
  }
}

export function slidesGrupoEconomico(ctx: ContextoDeck, g: ApresentacaoDTO['grupoEconomico']) {
  const paginas = Math.max(
    1,
    Math.ceil(g.socios.length / POR_LINHA),
    Math.ceil(g.holdings.length / POR_LINHA),
    Math.ceil(g.operacionais.length / POR_LINHA)
  );
  for (let p = 0; p < paginas; p++) {
    const slide = slideConteudo(ctx, SECAO, 'Informações cadastrais');

    // Ficha do grupo (coluna escura).
    card(ctx.pres, slide, { x: 0.68, y: 1.42, w: 3.05, h: 5.6 }, { fundo: COR.preto, raio: 0.05 });
    texto(slide, 'GRUPO ECONÔMICO', { x: 0.68, y: 1.5, w: 3.05, h: 0.32 }, { tamanho: 11, negrito: true, cor: COR.branco, alinhar: 'center', vertical: 'middle' });
    slide.addShape(ctx.pres.ShapeType.line, { x: 0.68, y: 1.86, w: 3.05, h: 0, line: { color: '7F8996', width: 0.75 } });
    g.campos.forEach((c, i) => {
      const y = 1.95 + i * 0.555;
      texto(slide, [
        { text: c.rotulo.toUpperCase(), options: { fontSize: 7.5, color: 'C8CDD4', breakLine: true } },
        { text: c.valor ?? '—', options: { fontSize: 10.5, bold: true, color: c.valor ? COR.branco : '8C9199' } }
      ], { x: 0.82, y, w: 2.8, h: 0.5 }, { vertical: 'middle', margem: 0 });
      if (i < g.campos.length - 1) slide.addShape(ctx.pres.ShapeType.line, { x: 0.68, y: y + 0.53, w: 3.05, h: 0, line: { color: '3A3F46', width: 0.5 } });
    });

    // Estrutura societária.
    card(ctx.pres, slide, { x: 4.2, y: 1.42, w: 8.45, h: 0.5 }, { fundo: COR.cinzaClaro, raio: 0.15 });
    texto(slide, paginas > 1 ? `ESTRUTURA SOCIETÁRIA DO GRUPO (${p + 1}/${paginas})` : 'ESTRUTURA SOCIETÁRIA DO GRUPO', { x: 4.4, y: 1.42, w: 8, h: 0.5 }, {
      tamanho: 13,
      negrito: true,
      cor: COR.preto,
      vertical: 'middle'
    });
    const fatia = (l: EntidadeSocietaria[]) => l.slice(p * POR_LINHA, p * POR_LINHA + POR_LINHA);
    linhaEstrutura(ctx, slide, 2.15, 'socios', 'Sócios', 'Pessoa física', fatia(g.socios), 'pf');
    linhaEstrutura(ctx, slide, 3.55, 'holding', 'Holdings', 'Pessoa jurídica', fatia(g.holdings), 'holding');
    linhaEstrutura(ctx, slide, 5.05, 'operacional', 'Empresas operacionais', 'Pessoa jurídica', fatia(g.operacionais), 'operacional');
  }
}

export function slidesIntegrantesGarantias(ctx: ContextoDeck, integrantes: ApresentacaoDTO['integrantes'], garantias: ApresentacaoDTO['garantias']) {
  const paginasIntegrantes = paginarLista(integrantes, 7);
  const paginasGarantias = paginarLista(garantias.itens, 5);
  const n = Math.max(1, paginasIntegrantes.length, paginasGarantias.length);

  for (let p = 0; p < n; p++) {
    const slide = slideConteudo(ctx, SECAO, 'Informações cadastrais');
    const gs = paginasGarantias[p] ?? [];
    const al: ('left' | 'center' | 'right')[] = ['left', 'center', 'center', 'center', 'center', 'right'];

    // Garantias.
    tituloSecao(slide, 'Garantias', { x: 0.5, y: 1.3, w: 4, h: 0.3 });
    card(ctx.pres, slide, { x: 0.5, y: 1.65, w: 8.9, h: 0.36 + 0.32 * 5 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
    const linhasG = [
      cabecalho(['Descrição', 'Tipo de ativo', 'Tipo de garantia', 'Banco vinculado', 'Nº operação', 'Valor'], al),
      ...(gs.length > 0
        ? gs.map((g, i) => linhaSimples([g.descricao, g.tipoAtivo, g.tipoGarantia, g.banco, g.operacao, g.valor], al, i, { negritoColunas: [0, 5] }))
        : [linhaSimples(['Nenhuma garantia cadastrada.', '', '', '', '', ''], al, 0, { cores: [COR.cinzaMedio] })])
    ];
    tabela(slide, linhasG, { x: 0.5, y: 1.65, w: 8.9 }, [2.0, 1.35, 1.6, 1.4, 1.15, 1.4], [0.36, ...linhasG.slice(1).map(() => 0.32)], 'Tabela de garantias');

    // KPIs de garantias.
    card(ctx.pres, slide, { x: 9.65, y: 1.65, w: 3.15, h: 0.92 }, { fundo: COR.cinzaClaro, raio: 0.08 });
    icone(slide, 'escudo', { x: 9.82, y: 1.8, w: 0.62, h: 0.62 });
    texto(slide, [
      { text: 'TOTAL DE GARANTIAS', options: { fontSize: 9, bold: true, color: COR.cinzaEscuro, breakLine: true } },
      { text: `${garantias.itens.length} ${garantias.itens.length === 1 ? 'item' : 'itens'}`, options: { fontSize: 20, bold: true, color: COR.preto } }
    ], { x: 10.55, y: 1.7, w: 2.2, h: 0.82 }, { vertical: 'middle', margem: 0 });
    card(ctx.pres, slide, { x: 9.65, y: 2.72, w: 3.15, h: 0.92 }, { fundo: COR.cinzaClaro, raio: 0.08 });
    icone(slide, 'cifrao', { x: 9.82, y: 2.87, w: 0.62, h: 0.62 });
    texto(slide, [
      { text: 'VALOR TOTAL', options: { fontSize: 9, bold: true, color: COR.cinzaEscuro, breakLine: true } },
      { text: moeda(garantias.total), options: { fontSize: 18, bold: true, color: COR.preto } }
    ], { x: 10.55, y: 2.77, w: 2.2, h: 0.82 }, { vertical: 'middle', margem: 0 });

    // Integrantes.
    const is = paginasIntegrantes[p] ?? [];
    tituloSecao(slide, 'Integrantes do grupo', { x: 0.5, y: 3.98, w: 5, h: 0.3 });
    const alI: ('left' | 'center' | 'right')[] = ['center', 'left', 'center', 'center', 'center'];
    const linhasI = [
      cabecalho(['Tipo', 'Integrante', 'Documento (CPF/CNPJ)', 'Estado civil', 'Nascimento / Fundação'], alI),
      ...(is.length > 0
        ? is.map((x, i) => linhaSimples([x.tipo, x.nome, x.documento, x.estadoCivil, x.data], alI, i, { negritoColunas: [0, 1] }))
        : [linhaSimples(['', 'Nenhum integrante cadastrado.', '', '', ''], alI, 0, { cores: [undefined, COR.cinzaMedio] })])
    ];
    card(ctx.pres, slide, { x: 0.5, y: 4.33, w: 12.3, h: 0.36 + 0.33 * Math.max(1, is.length) }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
    tabela(slide, linhasI, { x: 0.5, y: 4.33, w: 12.3 }, [1.0, 3.6, 2.9, 2.2, 2.6], [0.36, ...linhasI.slice(1).map(() => 0.33)], 'Tabela de integrantes');
  }
}

export function slidesPatrimonio(ctx: ContextoDeck, pat: ApresentacaoDTO['patrimonio']) {
  const slide = slideConteudo(ctx, SECAO, 'Informações cadastrais');

  // Composição (rosca) + resumo por categoria.
  card(ctx.pres, slide, { x: 0.5, y: 1.3, w: 6.95, h: 2.3 }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.06 });
  tituloSecao(slide, 'Composição do patrimônio', { x: 0.72, y: 1.4, w: 4, h: 0.3 });
  const principais = pat.categorias.slice(0, 3);
  const outros = pat.categorias.slice(3).reduce((s, c) => s + c.valor, 0);
  const fatias = [
    ...principais.map((c) => ({ rotulo: c.rotulo, valor: c.valor, detalhe: `${moeda(c.valor)} · ${c.itens} ${c.itens === 1 ? 'item' : 'itens'}` })),
    ...(outros > 0 ? [{ rotulo: 'Demais categorias', valor: outros, detalhe: moeda(outros) }] : [])
  ];
  rosca(ctx.pres, slide, fatias, { cx: 4.0, cy: 2.55, d: 1.75 }, [COR.preto, COR.olivaMedio, COR.cinzaMedio, COR.cinzaClaro], ['esquerda', 'direita', 'esquerda', 'direita']);
  if (pat.categorias.length === 0)
    texto(slide, 'Nenhum bem ou direito cadastrado.', { x: 0.72, y: 2.2, w: 6.5, h: 0.4 }, { italico: true, cor: COR.cinzaMedio, alinhar: 'center' });

  card(ctx.pres, slide, { x: 7.7, y: 1.3, w: 5.1, h: 2.3 }, { fundo: COR.cinzaClaro, raio: 0.06 });
  tituloSecao(slide, 'Resumo por categoria', { x: 7.92, y: 1.38, w: 4.6, h: 0.3 });
  pat.categorias.slice(0, 3).forEach((c, i) => {
    const y = 1.72 + i * 0.38;
    texto(slide, [
      { text: c.rotulo, options: { bold: true, fontSize: 9.5, breakLine: true } },
      { text: `${c.itens} ${c.itens === 1 ? 'item' : 'itens'} · ${percentual(c.percentual, 0)}`, options: { fontSize: 7.5, color: COR.cinzaTexto } }
    ], { x: 7.92, y, w: 2.9, h: 0.38 }, { vertical: 'middle', margem: 0 });
    texto(slide, moeda(c.valor), { x: 10.6, y, w: 2.0, h: 0.38 }, { tamanho: 11, negrito: true, alinhar: 'right', vertical: 'middle', margem: 0 });
  });
  if (pat.categorias.length > 3)
    texto(slide, `+ ${pat.categorias.length - 3} categoria(s)`, { x: 7.92, y: 2.86, w: 4.7, h: 0.18 }, { tamanho: 7.5, italico: true, cor: COR.cinzaTexto, margem: 0 });
  card(ctx.pres, slide, { x: 7.85, y: 3.02, w: 4.8, h: 0.48 }, { fundo: COR.preto, raio: 0.12, semSombra: true });
  texto(slide, 'TOTAL PATRIMÔNIO', { x: 8.0, y: 3.02, w: 2.2, h: 0.48 }, { tamanho: 10, negrito: true, cor: COR.branco, vertical: 'middle', margem: 0 });
  texto(slide, moeda(pat.total), { x: 10.0, y: 3.02, w: 2.5, h: 0.48 }, { tamanho: 17, negrito: true, cor: COR.branco, alinhar: 'right', vertical: 'middle', margem: 0 });

  // Imóveis rurais.
  const totalRurais = pat.imoveisRurais.reduce((s, i) => s + i.valor, 0);
  const alR: ('left' | 'center' | 'right')[] = ['left', 'left', 'center', 'right', 'right', 'right', 'right', 'center'];
  const rurais = pat.imoveisRurais.slice(0, 3);
  tituloSecao(slide, 'Imóveis rurais', { x: 0.5, y: 3.72, w: 4, h: 0.28 });
  texto(slide, moeda(totalRurais), { x: 9.3, y: 3.72, w: 3.5, h: 0.28 }, { tamanho: 11, negrito: true, alinhar: 'right', vertical: 'middle', margem: 0 });
  const linhasR = [
    cabecalho(['Denominação do imóvel', 'Município/UF', 'Matrícula', 'Área (ha)', 'Área plantada (ha)', 'R$/ha', 'Valor de mercado', 'Situação/credor'], alR, 8),
    ...(rurais.length > 0
      ? rurais.map((r, i) =>
          linhaSimples(
            [r.denominacao, r.municipio, r.matricula, numero(r.areaHa), r.areaPlantadaHa === null ? '—' : numero(r.areaPlantadaHa), r.valorHa === null ? '—' : moeda(r.valorHa), moeda(r.valor), r.situacao],
            alR,
            i,
            { tamanho: 8, negritoColunas: [0, 6] }
          )
        )
      : [linhaSimples(['Nenhum imóvel rural cadastrado.', '', '', '', '', '', '', ''], alR, 0, { tamanho: 8, cores: [COR.cinzaMedio] })])
  ];
  card(ctx.pres, slide, { x: 0.5, y: 4.03, w: 12.3, h: 0.3 + 0.27 * (linhasR.length - 1) }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
  tabela(slide, linhasR, { x: 0.5, y: 4.03, w: 12.3 }, [2.5, 1.7, 1.1, 1.0, 1.35, 1.15, 1.75, 1.75], [0.3, ...linhasR.slice(1).map(() => 0.27)], 'Tabela de imóveis rurais');

  // Demais bens.
  const yDemais = 4.03 + 0.3 + 0.27 * (linhasR.length - 1) + 0.15;
  const demais = pat.demais.slice(0, 3);
  const totalDemais = pat.demais.reduce((s, d) => s + d.valor, 0);
  tituloSecao(slide, 'Demais bens e direitos', { x: 0.5, y: yDemais, w: 4, h: 0.28 });
  texto(slide, moeda(totalDemais), { x: 9.3, y: yDemais, w: 3.5, h: 0.28 }, { tamanho: 11, negrito: true, alinhar: 'right', vertical: 'middle', margem: 0 });
  const alD: ('left' | 'center' | 'right')[] = ['left', 'left', 'left', 'center', 'right'];
  const linhasD = [
    cabecalho(['Descrição', 'Tipo', 'Sócio titular', 'Liquidez', 'Valor de mercado'], alD, 8),
    ...(demais.length > 0
      ? demais.map((d, i) => linhaSimples([d.descricao, d.tipo, d.socio, d.liquidez, moeda(d.valor)], alD, i, { tamanho: 8, negritoColunas: [0, 4] }))
      : [linhaSimples(['Nenhum outro bem cadastrado.', '', '', '', ''], alD, 0, { tamanho: 8, cores: [COR.cinzaMedio] })])
  ];
  card(ctx.pres, slide, { x: 0.5, y: yDemais + 0.31, w: 12.3, h: 0.3 + 0.27 * (linhasD.length - 1) }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
  tabela(slide, linhasD, { x: 0.5, y: yDemais + 0.31, w: 12.3 }, [3.6, 2.7, 2.5, 1.5, 2.0], [0.3, ...linhasD.slice(1).map(() => 0.27)], 'Tabela de demais bens');

  const faltam = pat.imoveisRurais.length - rurais.length + (pat.demais.length - demais.length);
  if (faltam > 0) {
    texto(slide, `Exibindo os maiores itens — ${faltam} bem(ns) adicional(is) no detalhamento a seguir.`, { x: 0.5, y: 7.08, w: 9, h: 0.22 }, {
      tamanho: 7.5,
      italico: true,
      cor: COR.cinzaTexto,
      margem: 0
    });
    slidesPatrimonioDetalhe(ctx, pat);
  }
}

/** Lista completa de bens quando não cabem no slide-resumo (nunca some um bem do deck). */
function slidesPatrimonioDetalhe(ctx: ContextoDeck, pat: ApresentacaoDTO['patrimonio']) {
  const todos = [
    ...pat.imoveisRurais.map((r) => ({ descricao: r.denominacao, tipo: 'Imóveis Rurais', detalhe: `${r.municipio} · ${numero(r.areaHa)} ha`, valor: r.valor })),
    ...pat.demais.map((d) => ({ descricao: d.descricao, tipo: d.tipo, detalhe: `${d.socio} · liquidez ${d.liquidez.toLowerCase()}`, valor: d.valor }))
  ];
  const al: ('left' | 'center' | 'right')[] = ['left', 'left', 'left', 'right'];
  for (const pagina of paginarLista(todos, 14)) {
    const slide = slideConteudo(ctx, SECAO, 'Informações cadastrais', 'Bens e direitos');
    const linhas = [cabecalho(['Descrição', 'Tipo', 'Detalhe', 'Valor de mercado'], al), ...pagina.map((b, i) => linhaSimples([b.descricao, b.tipo, b.detalhe, moeda(b.valor)], al, i, { negritoColunas: [0, 3] }))];
    card(ctx.pres, slide, { x: 0.5, y: 1.35, w: 12.3, h: 0.36 + 0.32 * pagina.length }, { fundo: COR.branco, borda: COR.cinzaCard, raio: 0.04 });
    tabela(slide, linhas, { x: 0.5, y: 1.35, w: 12.3 }, [4.2, 2.8, 3.3, 2.0], [0.36, ...pagina.map(() => 0.32)], 'Bens e direitos');
  }
}
