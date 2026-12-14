// Contexto do deck: layouts (slide masters), logo e criação de slide com a
// aba de título. Rodapé, número de página e logo moram no layout, nunca no
// slide — o cliente edita uma vez no PowerPoint e vale para o deck inteiro.

import PptxGenJS from 'pptxgenjs';
import { COR, FONTE, IDIOMA, abaTitulo, type Pres, type Slide } from './base';

export interface LogoApresentacao {
  /** "image/png" ou "image/jpeg". */
  mime: string;
  base64: string;
  largura: number;
  altura: number;
}

export interface ContextoDeck {
  pres: Pres;
  logo: LogoApresentacao | null;
  secaoAtual: string;
}

export const LAYOUT_CAPA = 'Capa';
export const LAYOUT_ABERTURA = 'Abertura';
export const LAYOUT_CONTEUDO = 'Conteúdo';

/** Encaixa o logo numa caixa preservando a proporção. */
export function encaixarLogo(logo: LogoApresentacao, caixa: { x: number; y: number; w: number; h: number }, alinhar: 'left' | 'right' = 'right') {
  const escala = Math.min(caixa.w / logo.largura, caixa.h / logo.altura);
  const w = logo.largura * escala;
  const h = logo.altura * escala;
  return { x: alinhar === 'right' ? caixa.x + caixa.w - w : caixa.x, y: caixa.y + (caixa.h - h) / 2, w, h };
}

const dataUri = (logo: LogoApresentacao) => `${logo.mime};base64,${logo.base64}`;

export function criarDeck(titulo: string, grupo: string, logo: LogoApresentacao | null): ContextoDeck {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = titulo;
  pres.subject = 'Apresentação do Grupo — indicadores financeiros e operacionais';
  pres.author = grupo;
  pres.company = grupo.replace(/&/g, '&amp;');
  pres.theme = { headFontFace: FONTE, bodyFontFace: FONTE };

  pres.defineSlideMaster({ title: LAYOUT_CAPA, background: { color: '0F1410' } });

  pres.defineSlideMaster({ title: LAYOUT_ABERTURA, background: { color: COR.branco } });

  pres.defineSlideMaster({
    title: LAYOUT_CONTEUDO,
    background: { color: COR.fundo },
    objects: [
      {
        placeholder: {
          options: {
            name: 'title',
            type: 'title',
            x: 0.5,
            y: 0.33,
            w: 4.05,
            h: 0.74,
            fontFace: FONTE,
            // Sem fontSize aqui: no pptxgenjs a opção do placeholder vence a do slide, e o
            // tamanho do título é escolhido por slide (tamanhoTitulo) para nunca quebrar em 3 linhas.
            bold: true,
            color: COR.branco,
            valign: 'middle',
            align: 'left',
            margin: 0
          },
          text: ''
        }
      },
      ...(logo ? [{ image: { data: dataUri(logo), ...encaixarLogo(logo, { x: 10.9, y: 0.36, w: 2.0, h: 0.62 }), altText: `Logo — ${grupo}` } }] : [])
    ],
    slideNumber: { x: 12.45, y: 7.05, w: 0.6, h: 0.3, fontFace: FONTE, fontSize: 10, bold: true, color: COR.grafite, align: 'right' }
  });

  return { pres, logo, secaoAtual: '' };
}

/**
 * A aba de título comporta ~23 caracteres por linha a 18pt (Century Gothic,
 * caixa alta, negrito). Linha mais longa → fonte menor, nunca quebra em 3 linhas.
 */
export function tamanhoTitulo(linhas: string[]): number {
  const maior = Math.max(...linhas.map((l) => l.length));
  if (maior <= 23) return 18;
  if (maior <= 26) return 16;
  if (maior <= 30) return 14;
  return 12;
}

/** Novo slide de conteúdo: aba preta + título (placeholder editável) na seção indicada. */
export function slideConteudo(ctx: ContextoDeck, secao: string, titulo: string, subtitulo?: string): Slide {
  if (secao !== ctx.secaoAtual) {
    ctx.pres.addSection({ title: secao });
    ctx.secaoAtual = secao;
  }
  const slide = ctx.pres.addSlide({ masterName: LAYOUT_CONTEUDO, sectionTitle: secao });
  abaTitulo(ctx.pres, slide);
  const linhas = subtitulo ? [titulo.toUpperCase(), subtitulo.toUpperCase()] : [titulo.toUpperCase()];
  slide.addText(linhas.join('\n'), { placeholder: 'title', fontSize: tamanhoTitulo(linhas), lang: IDIOMA });
  return slide;
}

export function slideLayout(ctx: ContextoDeck, secao: string, layout: string): Slide {
  if (secao !== ctx.secaoAtual) {
    ctx.pres.addSection({ title: secao });
    ctx.secaoAtual = secao;
  }
  return ctx.pres.addSlide({ masterName: layout, sectionTitle: secao });
}
