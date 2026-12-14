import { describe, expect, it } from 'vitest';
import { LOGO_MAX_BYTES, validarLogo } from './logo';

function png(largura: number, altura: number): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  b.set([0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52], 8); // tamanho + "IHDR"
  new DataView(b.buffer).setUint32(16, largura);
  new DataView(b.buffer).setUint32(20, altura);
  return b;
}

function jpeg(largura: number, altura: number): Uint8Array {
  // SOI, APP0 (tamanho 16), SOF0 com altura/largura.
  const app0 = [0xff, 0xe0, 0x00, 0x10, ...new Array(14).fill(0)];
  const sof0 = [0xff, 0xc0, 0x00, 0x11, 0x08, altura >> 8, altura & 0xff, largura >> 8, largura & 0xff, 0x03, ...new Array(9).fill(0)];
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof0, 0xff, 0xd9]);
}

describe('validarLogo', () => {
  it('aceita PNG e lê as dimensões do IHDR', () => {
    const r = validarLogo(png(480, 160));
    expect(r).toMatchObject({ mime: 'image/png', largura: 480, altura: 160 });
  });

  it('aceita JPEG e lê as dimensões do SOF', () => {
    const r = validarLogo(jpeg(300, 120));
    expect(r).toMatchObject({ mime: 'image/jpeg', largura: 300, altura: 120 });
  });

  it('decide pelo conteúdo, não pela extensão: SVG e GIF são recusados', () => {
    expect(validarLogo(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toHaveProperty('erro');
    expect(validarLogo(new TextEncoder().encode('GIF89a......'))).toHaveProperty('erro');
  });

  it('recusa arquivo vazio, acima de 1 MB e dimensões absurdas', () => {
    expect(validarLogo(new Uint8Array())).toHaveProperty('erro');
    const grande = new Uint8Array(LOGO_MAX_BYTES + 1);
    grande.set(png(10, 10));
    expect(validarLogo(grande)).toHaveProperty('erro');
    expect(validarLogo(png(0, 10))).toHaveProperty('erro');
    expect(validarLogo(png(9000, 10))).toHaveProperty('erro');
  });
});
