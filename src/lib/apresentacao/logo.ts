// Validação do logo enviado na geração da Apresentação do Grupo — pura, sem I/O.
//
// O logo nunca é gravado (decisão de 14/12/2026: vem a cada geração). Mesmo
// assim ele entra num arquivo que vai para instituição financeira, então:
// - o tipo é decidido pelos *magic bytes*, nunca pelo MIME/extensão declarados;
// - só PNG e JPEG (nada de SVG, que carrega script, nem formatos exóticos);
// - tamanho e dimensões têm teto, e as dimensões saem do próprio cabeçalho da
//   imagem (servem para encaixar o logo sem distorcer).

import type { LogoApresentacao } from './render/deck';

export const LOGO_MAX_BYTES = 1024 * 1024;
const LOGO_MAX_LADO_PX = 6000;

const ehPng = (b: Uint8Array) => b.length > 24 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v);
const ehJpeg = (b: Uint8Array) => b.length > 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

const u16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];

function dimensoesPng(b: Uint8Array): { largura: number; altura: number } | null {
  // IHDR é sempre o 1º chunk: bytes 12-15 = "IHDR", 16-19 largura, 20-23 altura.
  if (String.fromCharCode(b[12], b[13], b[14], b[15]) !== 'IHDR') return null;
  return { largura: u32(b, 16), altura: u32(b, 20) };
}

function dimensoesJpeg(b: Uint8Array): { largura: number; altura: number } | null {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marcador = b[i + 1];
    if (marcador === 0xd8 || (marcador >= 0xd0 && marcador <= 0xd7) || marcador === 0x01) {
      i += 2;
      continue;
    }
    const tamanho = u16(b, i + 2);
    // SOF0–SOF15, exceto DHT (C4), JPG (C8) e DAC (CC).
    if (marcador >= 0xc0 && marcador <= 0xcf && marcador !== 0xc4 && marcador !== 0xc8 && marcador !== 0xcc) {
      return { altura: u16(b, i + 5), largura: u16(b, i + 7) };
    }
    if (tamanho < 2) return null;
    i += 2 + tamanho;
  }
  return null;
}

export function validarLogo(bytes: Uint8Array): LogoApresentacao | { erro: string } {
  if (bytes.length === 0) return { erro: 'O arquivo do logo está vazio.' };
  if (bytes.length > LOGO_MAX_BYTES) return { erro: 'O logo deve ter no máximo 1 MB.' };

  const png = ehPng(bytes);
  const jpeg = !png && ehJpeg(bytes);
  if (!png && !jpeg) return { erro: 'O logo deve ser uma imagem PNG ou JPEG.' };

  const dim = png ? dimensoesPng(bytes) : dimensoesJpeg(bytes);
  if (!dim || dim.largura < 1 || dim.altura < 1) return { erro: 'Não foi possível ler as dimensões do logo — o arquivo parece corrompido.' };
  if (dim.largura > LOGO_MAX_LADO_PX || dim.altura > LOGO_MAX_LADO_PX) return { erro: `O logo deve ter no máximo ${LOGO_MAX_LADO_PX} px de lado.` };

  return {
    mime: png ? 'image/png' : 'image/jpeg',
    base64: Buffer.from(bytes).toString('base64'),
    largura: dim.largura,
    altura: dim.altura
  };
}
