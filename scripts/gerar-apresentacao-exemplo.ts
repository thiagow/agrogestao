// Gera um .pptx de exemplo da Apresentação do Grupo a partir da entrada
// sintética (src/lib/apresentacao/__testes__/entrada-exemplo.ts) — sem banco,
// sem rede. Apoio de desenvolvimento para inspeção visual, não gate.
//
// Uso: npx tsx scripts/gerar-apresentacao-exemplo.ts <arquivo-saida.pptx> [logo.png]

import { readFileSync, writeFileSync } from 'node:fs';
import { entradaExemplo } from '../src/lib/apresentacao/__testes__/entrada-exemplo';
import { montarApresentacaoDTO } from '../src/lib/apresentacao/dto';
import { gerarPptx } from '../src/lib/apresentacao/render';
import { validarLogo } from '../src/lib/apresentacao/logo';

async function main() {
  const [saida, caminhoLogo] = process.argv.slice(2);
  if (!saida) throw new Error('Informe o arquivo de saída (.pptx).');
  const dto = montarApresentacaoDTO(entradaExemplo(), '2026/2027');
  const logo = caminhoLogo ? validarLogo(new Uint8Array(readFileSync(caminhoLogo))) : null;
  if (logo && 'erro' in logo) throw new Error(logo.erro);
  const bytes = await gerarPptx(dto, logo);
  writeFileSync(saida, bytes);
  console.log(`OK — ${saida} (${bytes.length} bytes)`);
  if (dto.avisos.length) console.log('Avisos:\n- ' + dto.avisos.join('\n- '));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
