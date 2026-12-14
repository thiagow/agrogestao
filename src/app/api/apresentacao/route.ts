// POST /api/apresentacao — gera o .pptx da Apresentação do Grupo.
//
// Corpo: multipart/form-data com `safra` ("2026/2027") e `logo` (PNG/JPEG,
// opcional, ≤ 1 MB). O logo é usado só nesta geração e descartado.
// Conta e propriedade vêm exclusivamente da sessão (requireContext) — o
// client não escolhe de quem são os dados.

import { NextResponse, type NextRequest } from 'next/server';
import { requireContext } from '@/lib/session';
import { carregarEntradaApresentacao } from '@/server/apresentacao-dados';
import { montarApresentacaoDTO, safrasDisponiveisApresentacao } from '@/lib/apresentacao/dto';
import { gerarPptx } from '@/lib/apresentacao/render';
import { LOGO_MAX_BYTES, validarLogo } from '@/lib/apresentacao/logo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MIME_PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
/** Teto do corpo: logo (1 MB) + campos + overhead do multipart. */
const CORPO_MAX_BYTES = LOGO_MAX_BYTES + 64 * 1024;
const FORMATO_SAFRA = /^\d{4}\/\d{4}$/;

const erro = (status: number, mensagem: string) => NextResponse.json({ erro: mensagem }, { status });

/** "Grupo Exemplo Agro" + "2026/2027" → "Apresentacao-Grupo-Exemplo-Agro-2026-2027.pptx" (ASCII, seguro em qualquer SO). */
function nomeArquivo(grupo: string, safra: string): string {
  const base = `Apresentacao-${grupo}-${safra}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return `${base || 'Apresentacao'}.pptx`;
}

export async function POST(request: NextRequest) {
  const ctx = await requireContext();
  if (!ctx.propriedade) return erro(409, 'Cadastre uma propriedade antes de gerar a apresentação.');

  const tamanho = Number(request.headers.get('content-length') ?? '0');
  if (tamanho > CORPO_MAX_BYTES) return erro(413, 'O logo deve ter no máximo 1 MB.');

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return erro(400, 'Requisição inválida.');
  }

  const safra = String(form.get('safra') ?? '');
  if (!FORMATO_SAFRA.test(safra)) return erro(400, 'Safra inválida.');

  let logo = null;
  const arquivo = form.get('logo');
  if (arquivo instanceof File && arquivo.size > 0) {
    if (arquivo.size > LOGO_MAX_BYTES) return erro(413, 'O logo deve ter no máximo 1 MB.');
    const validado = validarLogo(new Uint8Array(await arquivo.arrayBuffer()));
    if ('erro' in validado) return erro(400, validado.erro);
    logo = validado;
  }

  try {
    const hojeISO = new Date().toISOString().slice(0, 10);
    const entrada = await carregarEntradaApresentacao(ctx, hojeISO);
    if (!safrasDisponiveisApresentacao(entrada).includes(safra)) return erro(400, `Não há dados cadastrados para a safra ${safra}.`);

    const dto = montarApresentacaoDTO(entrada, safra);
    const bytes = await gerarPptx(dto, logo);
    const nome = nomeArquivo(ctx.conta.nome, safra);

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'Content-Type': MIME_PPTX,
        'Content-Disposition': `attachment; filename="${nome}"`,
        'Content-Length': String(bytes.length),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        // Dados ausentes que o usuário deve saber antes de enviar o deck (JSON URL-encoded: header só aceita ASCII).
        'X-Apresentacao-Avisos': encodeURIComponent(JSON.stringify(dto.avisos))
      }
    });
  } catch (e) {
    // Log com contexto para diagnóstico; o client recebe só uma mensagem genérica.
    console.error('[apresentacao] falha ao gerar', { contaId: ctx.conta.id, safra, erro: e instanceof Error ? e.message : String(e) });
    return erro(500, 'Não foi possível gerar a apresentação. Tente novamente; se persistir, avise o suporte.');
  }
}
