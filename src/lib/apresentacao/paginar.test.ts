import { describe, expect, it } from 'vitest';
import {
  TEXTO_NAO_INFORMADO,
  caracteresPorLinha,
  dividirTexto,
  linhasPorCaixa,
  paginarLista,
  paginarQuadrosTexto,
  quebrarEmLinhas
} from './paginar';

const normalizar = (t: string) => t.replace(/\s+/g, ' ').trim();
const palavras = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(' ');

describe('quebrarEmLinhas', () => {
  it('nenhuma linha passa do limite e nenhuma palavra se perde', () => {
    const texto = palavras(200);
    const linhas = quebrarEmLinhas(texto, 40);
    expect(linhas.every((l) => l.texto.length <= 40)).toBe(true);
    expect(normalizar(linhas.map((l) => l.texto).join(' '))).toBe(texto);
  });

  it('preserva parágrafos', () => {
    const linhas = quebrarEmLinhas('primeiro\nsegundo', 80);
    expect(linhas).toHaveLength(2);
    expect(linhas[0].fimParagrafo).toBe(true);
  });

  it('parte à força palavra maior que a linha', () => {
    const linhas = quebrarEmLinhas('x'.repeat(25), 10);
    expect(linhas.map((l) => l.texto)).toEqual(['x'.repeat(10), 'x'.repeat(10), 'x'.repeat(5)]);
  });
});

describe('dividirTexto', () => {
  it('cabe + resto reconstituem o texto original', () => {
    const texto = `${palavras(80)}\n${palavras(60)}`;
    const { cabe, resto } = dividirTexto(texto, 30, 5);
    expect(resto).not.toBe('');
    expect(quebrarEmLinhas(cabe, 30)).toHaveLength(5);
    expect(normalizar(`${cabe} ${resto}`)).toBe(normalizar(texto));
  });

  it('texto que cabe não gera resto', () => {
    expect(dividirTexto('curto', 30, 5)).toEqual({ cabe: 'curto', resto: '' });
  });
});

describe('capacidade da caixa', () => {
  it('caixa maior comporta mais caracteres e linhas', () => {
    expect(caracteresPorLinha({ larguraIn: 6, fontePt: 10 })).toBeGreaterThan(caracteresPorLinha({ larguraIn: 3, fontePt: 10 }));
    expect(linhasPorCaixa({ alturaIn: 2, fontePt: 10 })).toBe(12);
  });
});

describe('paginarQuadrosTexto', () => {
  const caixaPequena = { larguraIn: 2, alturaIn: 0.5, fontePt: 10 };
  const continuacao = { larguraIn: 10, alturaIn: 1.5, fontePt: 10 };

  it('resposta vazia vira "Não informado." e nunca texto inventado', () => {
    const r = paginarQuadrosTexto([{ titulo: 'A', texto: null }, { titulo: 'B', texto: '   ' }], [caixaPequena], continuacao);
    expect(r.principal.map((q) => q.texto)).toEqual([TEXTO_NAO_INFORMADO, TEXTO_NAO_INFORMADO]);
    expect(r.principal.every((q) => !q.informado && !q.continua)).toBe(true);
    expect(r.continuacoes).toHaveLength(0);
  });

  it('texto longo nunca é cortado: o que sobra continua em slides seguintes, na ordem', () => {
    const longo = palavras(400);
    const r = paginarQuadrosTexto([{ titulo: 'Histórico', texto: longo }, { titulo: 'Curto', texto: 'ok' }], [caixaPequena, caixaPequena], continuacao);
    expect(r.principal[0].continua).toBe(true);
    expect(r.principal[1].continua).toBe(false);
    expect(r.continuacoes.length).toBeGreaterThan(1);
    const blocos = r.continuacoes.flatMap((p) => p.blocos);
    expect(blocos.every((b) => b.titulo === 'Histórico')).toBe(true);
    expect(normalizar([r.principal[0].texto, ...blocos.map((b) => b.texto)].join(' '))).toBe(longo);
  });

  it('nenhuma página de continuação passa da altura disponível', () => {
    const r = paginarQuadrosTexto(
      [
        { titulo: 'A', texto: palavras(300) },
        { titulo: 'B', texto: palavras(300) }
      ],
      [caixaPequena, caixaPequena],
      continuacao
    );
    const cpl = caracteresPorLinha(continuacao);
    const max = linhasPorCaixa(continuacao);
    for (const p of r.continuacoes) {
      const usadas = p.blocos.reduce((s, b) => s + 2 + quebrarEmLinhas(b.texto, cpl).length, 0);
      expect(usadas).toBeLessThanOrEqual(max);
    }
  });
});

describe('paginarLista', () => {
  it('divide em páginas de tamanho máximo', () => {
    expect(paginarLista([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
    expect(paginarLista([], 2)).toEqual([]);
  });
});
