import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { montarApresentacaoDTO } from './dto';
import { gerarPptx } from './render';
import { entradaExemplo } from './__testes__/entrada-exemplo';

// Fumaça do arquivo gerado (em memória, sem I/O): é um .pptx válido, o texto
// sai em pt-BR e nenhuma marca/nome do modelo de referência vaza para o deck.
describe('gerarPptx', () => {
  it('gera um .pptx com os slides esperados, em pt-BR e sem marca de terceiros', async () => {
    const dto = montarApresentacaoDTO(entradaExemplo(), '2026/2027');
    const bytes = await gerarPptx(dto, null);
    const zip = await JSZip.loadAsync(bytes);

    const slides = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    expect(slides.length).toBeGreaterThan(25);

    const xml = (await Promise.all(slides.map((n) => zip.file(n)!.async('string')))).join('\n');
    expect(xml).toContain('lang="pt-BR"');
    // Todo trecho com texto de verdade sai em pt-BR. (O pptxgenjs grava en-US fixo só em
    // partes sem palavras: número de página, parágrafo vazio de fim de linha.)
    const trechosEmIngles = Array.from(xml.matchAll(/<a:rPr lang="en-US"[^>]*>(?:(?!<\/a:r>)[\s\S])*?<a:t>([^<]*)<\/a:t>/g))
      .map((m) => m[1])
      .filter((t) => /[A-Za-zÀ-ú]/.test(t));
    expect(trechosEmIngles).toEqual([]);
    for (const proibido of ['Bom Futuro', 'Terra Partners', 'Grupo Pereira', 'teste1']) expect(xml).not.toContain(proibido);
    expect(xml).toContain('Grupo Exemplo Agro');
  });
});
