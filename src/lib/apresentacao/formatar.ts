// Formatação pt-BR da Apresentação do Grupo — funções puras.

import { formatCurrency, formatDateBR } from '@/lib/format';

export const moeda = (v: number): string => formatCurrency(v);

export const moedaCentavos = (v: number): string =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .format(v)
    .replace(/\s/g, ' ');

export const numero = (v: number, casas = 0): string =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

export const percentual = (v: number, casas = 1): string => `${numero(v, casas)}%`;

/** "R$ 303,8 milhões" (curto=false) ou "R$ 65,1 mi" (curto=true). Abaixo de 1 milhão, valor cheio. */
export function milhoes(v: number, curto = false): string {
  if (Math.abs(v) < 1_000_000) return moeda(v);
  const sinal = v < 0 ? '−' : '';
  return `${sinal}R$ ${numero(Math.abs(v) / 1_000_000, 1)} ${curto ? 'mi' : 'milhões'}`;
}

/** Valor em milhões com 1 casa, para rótulo de gráfico ("51,8"). */
export const emMilhoes = (v: number): number => Math.round((v / 1_000_000) * 10) / 10;

export const dataBR = (iso: string | undefined | null): string => (iso ? formatDateBR(iso.slice(0, 10)) : '—');

/** "2026/2027" → "26/27". */
export function safraCurta(safra: string): string {
  const [a, b] = safra.split('/');
  return b ? `${a.slice(-2)}/${b.slice(-2)}` : safra;
}

/** Valor de indicador financeiro com a unidade da tela de Análise Financeira, em pt-BR. */
export function valorIndicador(valor: number | null, unidade: string): string {
  if (valor === null || !Number.isFinite(valor)) return '—';
  if (unidade === 'R$') return moedaCentavos(valor);
  return `${numero(valor, 2)}${unidade}`;
}
