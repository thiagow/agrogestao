// Gera src/lib/apresentacao/icones.ts — os ícones da Apresentação do Grupo
// (.pptx) como PNG base64, a partir dos mesmos ícones lucide-react usados no app.
//
// Por que pré-gerar em vez de rasterizar na hora: a rota roda como função da
// Netlify, e o `sharp` (nativo) não é garantido no bundle da função. Os ícones
// são estáticos, então o PNG é gerado uma vez aqui e versionado.
//
// Uso (após trocar/adicionar ícone): npx tsx scripts/gerar-icones-apresentacao.tsx

import { writeFileSync } from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import * as Lucide from 'lucide-react';

/** Nome do ícone na apresentação → componente lucide. */
const ICONES: Record<string, keyof typeof Lucide> = {
  socios: 'Users',
  holding: 'Building2',
  operacional: 'Tractor',
  parceria: 'Handshake',
  responsabilidades: 'Users',
  faturamento: 'TrendingUp',
  sucessao: 'UsersRound',
  gestao: 'ClipboardList',
  missao: 'Target',
  visao: 'Eye',
  valores: 'Gem',
  coligadas: 'Network',
  sprout: 'Sprout',
  wheat: 'Wheat',
  bean: 'Bean',
  coffee: 'Coffee',
  cherry: 'Cherry',
  citrus: 'Citrus',
  leaf: 'Leaf',
  beef: 'Beef',
  egg: 'Egg',
  porco: 'PiggyBank',
  mapPin: 'MapPin',
  pacote: 'Package',
  moedas: 'Coins',
  contrato: 'FileText',
  assinatura: 'Signature',
  regua: 'Ruler',
  caixas: 'Boxes',
  prancheta: 'ClipboardList',
  check: 'CircleCheck',
  banco: 'Landmark',
  carteira: 'Wallet',
  escudo: 'Shield',
  ave: 'Bird',
  trofeu: 'Trophy',
  grafico: 'ChartLine',
  percentual: 'Percent',
  cifrao: 'DollarSign',
  pizza: 'ChartPie',
  calendario: 'CalendarDays',
  globo: 'Globe',
  balanca: 'Scale'
};

const CORES = { preto: '#000000', branco: '#FFFFFF' } as const;
const TAMANHO_PX = 128;

async function rasterizar(nome: keyof typeof Lucide, cor: string): Promise<string> {
  const Componente = Lucide[nome] as React.ComponentType<{ size: number; color: string; strokeWidth: number }>;
  const svg = renderToStaticMarkup(React.createElement(Componente, { size: TAMANHO_PX, color: cor, strokeWidth: 1.75 }));
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  return png.toString('base64');
}

async function main() {
  const linhas: string[] = [];
  for (const [chave, nome] of Object.entries(ICONES)) {
    for (const [corNome, cor] of Object.entries(CORES)) {
      linhas.push(`  '${chave}-${corNome}': '${await rasterizar(nome, cor)}',`);
    }
  }

  const conteudo = `// GERADO por scripts/gerar-icones-apresentacao.tsx — não editar à mão.
// Ícones lucide-react (ISC) rasterizados em PNG ${TAMANHO_PX}px, preto e branco.

export const ICONES_PNG_BASE64 = {
${linhas.join('\n')}
} as const;

export type IconeApresentacao = keyof typeof ICONES_PNG_BASE64;
`;
  const destino = path.resolve(process.cwd(), 'src/lib/apresentacao/icones.ts');
  writeFileSync(destino, conteudo, 'utf8');
  console.log(`OK — ${Object.keys(ICONES).length * 2} ícones em ${destino}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
