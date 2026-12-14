// Paginação da Apresentação do Grupo (.pptx) — funções puras, sem I/O.
//
// Duas responsabilidades:
// 1. Texto livre (respostas do questionário do Grupo Econômico) nunca é
//    cortado: o que não cabe no quadro do slide principal continua num slide
//    de continuação, com o mesmo título + "(cont.)". Decisão do usuário
//    (14/12/2026) — a alternativa de cortar com "…" foi descartada.
// 2. Listas de tamanho variável (culturas, bancos, fornecedores) viram N
//    páginas de no máximo K itens.
//
// A medição é uma ESTIMATIVA: o servidor não tem o motor de layout do
// PowerPoint. Usa a largura média de caractere da fonte do modelo (Century
// Gothic, mais larga que Arial) com folga de ~10%, e simula a quebra de linha
// palavra a palavra — erra para o lado de sobrar espaço, nunca de estourar.

/**
 * Largura média de um caractere da Century Gothic em texto corrido português,
 * em fração do tamanho da fonte (em). Medido no PowerPoint: ~0,50em; 0,53 dá
 * ~6% de folga (a quebra palavra a palavra já desperdiça mais um pouco).
 */
const LARGURA_MEDIA_EM = 0.53;
/** Altura de linha do PowerPoint para corpo de texto, em fração do tamanho da fonte. */
const ALTURA_LINHA_EM = 1.2;
const PONTOS_POR_POLEGADA = 72;

export interface CaixaTexto {
  /** Largura útil, em polegadas (já descontada a margem interna). */
  larguraIn: number;
  /** Altura útil, em polegadas. */
  alturaIn: number;
  fontePt: number;
}

/** Quantos caracteres cabem por linha numa caixa. */
export function caracteresPorLinha(caixa: Pick<CaixaTexto, 'larguraIn' | 'fontePt'>): number {
  return Math.max(1, Math.floor((caixa.larguraIn * PONTOS_POR_POLEGADA) / (caixa.fontePt * LARGURA_MEDIA_EM)));
}

/** Quantas linhas cabem numa caixa. */
export function linhasPorCaixa(caixa: Pick<CaixaTexto, 'alturaIn' | 'fontePt'>): number {
  return Math.max(1, Math.floor((caixa.alturaIn * PONTOS_POR_POLEGADA) / (caixa.fontePt * ALTURA_LINHA_EM)));
}

interface LinhaQuebrada {
  texto: string;
  /** true na última linha de um parágrafo — preserva a quebra ao remontar o texto. */
  fimParagrafo: boolean;
}

/**
 * Quebra um texto em linhas de no máximo `cpl` caracteres, palavra a palavra
 * (quebra gulosa, igual à do PowerPoint). Palavra maior que a linha é partida
 * à força. Parágrafos (`\n`) são preservados.
 */
export function quebrarEmLinhas(texto: string, cpl: number): LinhaQuebrada[] {
  const linhas: LinhaQuebrada[] = [];
  const paragrafos = texto.replace(/\r\n?/g, '\n').split('\n');
  for (const paragrafo of paragrafos) {
    const palavras = paragrafo.split(/\s+/).filter(Boolean);
    if (palavras.length === 0) {
      linhas.push({ texto: '', fimParagrafo: true });
      continue;
    }
    let atual = '';
    for (let palavra of palavras) {
      while (palavra.length > cpl) {
        if (atual) {
          linhas.push({ texto: atual, fimParagrafo: false });
          atual = '';
        }
        linhas.push({ texto: palavra.slice(0, cpl), fimParagrafo: false });
        palavra = palavra.slice(cpl);
      }
      const candidata = atual ? `${atual} ${palavra}` : palavra;
      if (candidata.length <= cpl) {
        atual = candidata;
      } else {
        linhas.push({ texto: atual, fimParagrafo: false });
        atual = palavra;
      }
    }
    linhas.push({ texto: atual, fimParagrafo: true });
  }
  return linhas;
}

/** Remonta linhas quebradas em texto: espaço dentro do parágrafo, `\n` entre parágrafos. */
function remontar(linhas: LinhaQuebrada[]): string {
  let saida = '';
  linhas.forEach((l, i) => {
    saida += l.texto;
    if (i < linhas.length - 1) saida += l.fimParagrafo ? '\n' : ' ';
  });
  return saida;
}

/** Divide um texto no que cabe em `maxLinhas` linhas e no resto (string vazia se coube tudo). */
export function dividirTexto(texto: string, cpl: number, maxLinhas: number): { cabe: string; resto: string } {
  const linhas = quebrarEmLinhas(texto.trim(), cpl);
  if (linhas.length <= maxLinhas) return { cabe: remontar(linhas), resto: '' };
  return { cabe: remontar(linhas.slice(0, maxLinhas)), resto: remontar(linhas.slice(maxLinhas)) };
}

export interface QuadroTexto {
  titulo: string;
  /** Texto livre; null/vazio = "Não informado" (nunca texto inventado). */
  texto: string | null;
}

export interface QuadroPaginado {
  titulo: string;
  texto: string;
  informado: boolean;
  /** true quando o texto continua num slide de continuação. */
  continua: boolean;
}

export interface BlocoContinuacao {
  titulo: string;
  texto: string;
}

export interface PaginaContinuacao {
  blocos: BlocoContinuacao[];
}

export interface ResultadoPaginacaoTexto {
  principal: QuadroPaginado[];
  continuacoes: PaginaContinuacao[];
}

export const TEXTO_NAO_INFORMADO = 'Não informado.';

/** Linhas que o título de um bloco ocupa num slide de continuação (título + respiro). */
const LINHAS_TITULO_BLOCO = 2;

/**
 * Distribui os quadros de texto de uma seção: cada quadro do slide principal
 * tem sua própria caixa (`caixasPrincipais[i]`); o que não couber vai, na
 * mesma ordem, para slides de continuação de área `caixaContinuacao`, onde os
 * blocos são empilhados e podem atravessar páginas.
 */
export function paginarQuadrosTexto(
  quadros: QuadroTexto[],
  caixasPrincipais: CaixaTexto[],
  caixaContinuacao: CaixaTexto
): ResultadoPaginacaoTexto {
  const sobras: BlocoContinuacao[] = [];
  const principal: QuadroPaginado[] = quadros.map((q, i) => {
    const caixa = caixasPrincipais[i] ?? caixasPrincipais[caixasPrincipais.length - 1];
    const texto = (q.texto ?? '').trim();
    if (!texto) return { titulo: q.titulo, texto: TEXTO_NAO_INFORMADO, informado: false, continua: false };
    const { cabe, resto } = dividirTexto(texto, caracteresPorLinha(caixa), linhasPorCaixa(caixa));
    if (resto) sobras.push({ titulo: q.titulo, texto: resto });
    return { titulo: q.titulo, texto: cabe, informado: true, continua: resto !== '' };
  });

  const cpl = caracteresPorLinha(caixaContinuacao);
  const linhasPagina = linhasPorCaixa(caixaContinuacao);
  const continuacoes: PaginaContinuacao[] = [];
  let pagina: BlocoContinuacao[] = [];
  let livres = linhasPagina;

  const fecharPagina = () => {
    if (pagina.length > 0) continuacoes.push({ blocos: pagina });
    pagina = [];
    livres = linhasPagina;
  };

  for (const sobra of sobras) {
    let restante = sobra.texto;
    while (restante) {
      // Sem espaço nem para o título + 1 linha de texto: página nova.
      if (livres < LINHAS_TITULO_BLOCO + 1) fecharPagina();
      const { cabe, resto } = dividirTexto(restante, cpl, livres - LINHAS_TITULO_BLOCO);
      pagina.push({ titulo: sobra.titulo, texto: cabe });
      livres -= LINHAS_TITULO_BLOCO + quebrarEmLinhas(cabe, cpl).length;
      restante = resto;
      if (restante) fecharPagina();
    }
  }
  fecharPagina();

  return { principal, continuacoes };
}

/** Divide uma lista em páginas de no máximo `porPagina` itens. Lista vazia = nenhuma página. */
export function paginarLista<T>(itens: T[], porPagina: number): T[][] {
  if (porPagina < 1) throw new Error('porPagina deve ser >= 1');
  const paginas: T[][] = [];
  for (let i = 0; i < itens.length; i += porPagina) paginas.push(itens.slice(i, i + porPagina));
  return paginas;
}
