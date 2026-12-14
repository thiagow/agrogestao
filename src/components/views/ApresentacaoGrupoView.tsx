'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BarChart3, Building2, FileDown, ImagePlus, Landmark, Loader2, Sparkles, Sprout, Wallet, X } from 'lucide-react';
import type { CulturaSafraAno, PecuariaBovinaAno, ProducaoAnimalAno } from '../../types';
import { safrasDisponiveisApresentacao } from '../../lib/apresentacao/safras';
import { safraAtualDaData, safraSeguinte } from '../../lib/safra-periodo';
import { Card, Select, Button } from '../ui';

// Geração real do .pptx (14/12/2026) no modelo "Terra Partners – Design v2"
// entregue pelo cliente — ver src/lib/apresentacao/ e /api/apresentacao.

type Estado =
  | { tipo: 'idle' }
  | { tipo: 'gerando' }
  | { tipo: 'pronta'; url: string; nome: string; avisos: string[] }
  | { tipo: 'erro'; mensagem: string };

const LOGO_MAX_BYTES = 1024 * 1024;

const SECOES = [
  { icon: Building2, titulo: 'Informações cadastrais', detalhe: 'Histórico, gestão e sucessão, grupo econômico, garantias, patrimônio, missão/visão/valores' },
  { icon: Sprout, titulo: 'Quadro de produção', detalhe: 'Agricultura, pecuária, aves e suínos, consolidado e modus operandi' },
  { icon: Landmark, titulo: 'Passivos', detalhe: 'Bancos, fornecedores, aquisição de fazendas, CAPEX e arrendamentos' },
  { icon: Wallet, titulo: 'Fluxo de safra e comercialização', detalhe: 'Safra selecionada e a seguinte, com índice de cobertura' },
  { icon: BarChart3, titulo: 'Análise financeira e fluxo mensal', detalhe: 'Balanço, DRE e 32 indicadores por safra; curva de caixa de 24 meses' }
];

interface ApresentacaoGrupoViewProps {
  /** Nome do grupo (Conta.nome). */
  contaNome?: string;
  culturaSafras: CulturaSafraAno[];
  pecuariaBovina: PecuariaBovinaAno[];
  producaoAnimal: ProducaoAnimalAno[];
}

function nomeDoHeader(disposition: string | null, fallback: string): string {
  const m = disposition?.match(/filename="([^"]+)"/);
  return m?.[1] ?? fallback;
}

export const ApresentacaoGrupoView: React.FC<ApresentacaoGrupoViewProps> = ({ contaNome, culturaSafras, pecuariaBovina, producaoAnimal }) => {
  const nomeGrupo = contaNome || 'Grupo';
  const safras = useMemo(
    () => safrasDisponiveisApresentacao({ quadroSafra: culturaSafras, pecuariaBovina, producaoAnimal }),
    [culturaSafras, pecuariaBovina, producaoAnimal]
  );
  const [safraSelecionada, setSafraSelecionada] = useState('');
  const safra = safraSelecionada || safraAtualDaData(safras);

  const [logo, setLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [erroLogo, setErroLogo] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: 'idle' });
  const inputLogo = useRef<HTMLInputElement>(null);

  // Libera os object URLs (preview do logo e arquivo gerado) quando trocam ou a tela sai.
  useEffect(() => () => {
    if (logoPreview) URL.revokeObjectURL(logoPreview);
  }, [logoPreview]);
  const urlGerada = estado.tipo === 'pronta' ? estado.url : null;
  useEffect(() => () => {
    if (urlGerada) URL.revokeObjectURL(urlGerada);
  }, [urlGerada]);

  const escolherLogo = (arquivo: File | undefined) => {
    setErroLogo(null);
    if (!arquivo) return;
    if (!['image/png', 'image/jpeg'].includes(arquivo.type)) {
      setErroLogo('Use uma imagem PNG ou JPEG.');
      return;
    }
    if (arquivo.size > LOGO_MAX_BYTES) {
      setErroLogo('O logo deve ter no máximo 1 MB.');
      return;
    }
    setLogo(arquivo);
    setLogoPreview(URL.createObjectURL(arquivo));
  };

  const removerLogo = () => {
    setLogo(null);
    setLogoPreview(null);
    setErroLogo(null);
    if (inputLogo.current) inputLogo.current.value = '';
  };

  const baixar = (url: string, nome: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const gerar = async () => {
    if (!safra) return;
    setEstado({ tipo: 'gerando' });
    const corpo = new FormData();
    corpo.set('safra', safra);
    if (logo) corpo.set('logo', logo);
    try {
      const resposta = await fetch('/api/apresentacao', { method: 'POST', body: corpo });
      if (!resposta.ok) {
        const json = await resposta.json().catch(() => null);
        setEstado({ tipo: 'erro', mensagem: json?.erro ?? 'Não foi possível gerar a apresentação.' });
        return;
      }
      const blob = await resposta.blob();
      const nome = nomeDoHeader(resposta.headers.get('Content-Disposition'), 'Apresentacao.pptx');
      let avisos: string[] = [];
      try {
        avisos = JSON.parse(decodeURIComponent(resposta.headers.get('X-Apresentacao-Avisos') ?? '%5B%5D'));
      } catch {
        avisos = [];
      }
      const url = URL.createObjectURL(blob);
      setEstado({ tipo: 'pronta', url, nome, avisos });
      baixar(url, nome);
    } catch {
      setEstado({ tipo: 'erro', mensagem: 'Falha de conexão ao gerar a apresentação. Tente novamente.' });
    }
  };

  const gerando = estado.tipo === 'gerando';
  const seguinte = safra ? safraSeguinte(safra) : '';

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-lg font-bold text-slate-900">Apresentação do Grupo</h2>
            <p className="text-xs text-slate-500 mt-1">
              Gera um PowerPoint (.pptx) editável no modelo de apresentação para bancos e investidores, com os dados reais de{' '}
              <span className="font-semibold text-slate-700">{nomeGrupo}</span>. Abre no PowerPoint e pode ser importado no Google Slides.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {logoPreview ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <img src={logoPreview} alt="Prévia do logo" className="h-9 max-w-[140px] object-contain" />
                <button type="button" onClick={removerLogo} className="text-slate-400 hover:text-rose-600 transition" aria-label="Remover logo">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => inputLogo.current?.click()} className="w-auto flex items-center gap-2 px-3.5 py-2 text-xs">
                <ImagePlus className="w-3.5 h-3.5" /> Logo do grupo (opcional)
              </Button>
            )}
            <input ref={inputLogo} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => escolherLogo(e.target.files?.[0])} />
          </div>
        </div>
        {erroLogo && <p className="text-xs text-rose-700 mt-2">{erroLogo}</p>}
        <p className="text-[11px] text-slate-400 mt-2">O logo entra na capa, no encerramento e no canto de cada slide. É usado só nesta geração e não fica salvo.</p>

        <div className="flex flex-wrap items-end gap-3 mt-5">
          <div className="w-full sm:w-56">
            <Select label="Safra de referência" value={safra} onChange={(e) => setSafraSelecionada(e.target.value)} disabled={gerando}>
              {safras.length === 0 && <option value="">Nenhuma safra cadastrada</option>}
              {safras.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <Button variant="primary" onClick={gerar} disabled={gerando || !safra} className="w-auto flex items-center gap-2 px-4 py-2.5 text-xs md:text-sm">
            {gerando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {gerando ? 'Gerando…' : 'Gerar apresentação'}
          </Button>
        </div>
        {safra && (
          <p className="text-[11px] text-slate-500 mt-2">
            Fluxo de safra, comercialização e análise financeira saem para {safra}
            {safras.includes(seguinte) ? ` e ${seguinte}` : ` (${seguinte} ainda sem dados)`}.
          </p>
        )}
      </Card>

      {estado.tipo !== 'idle' && (
        <Card className="p-6">
          {estado.tipo === 'gerando' && (
            <div className="flex items-center gap-3 text-sm text-slate-700">
              <Loader2 className="w-5 h-5 text-emerald-600 animate-spin" />
              Reunindo os dados de {nomeGrupo} e montando os slides da safra {safra}…
            </div>
          )}
          {estado.tipo === 'erro' && (
            <div className="flex items-start gap-3 text-sm text-rose-800">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p>{estado.mensagem}</p>
            </div>
          )}
          {estado.tipo === 'pronta' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-emerald-700">Apresentação gerada</p>
                  <p className="text-xs text-slate-500 mt-0.5">{estado.nome}</p>
                </div>
                <Button variant="primary" onClick={() => baixar(estado.url, estado.nome)} className="w-auto flex items-center gap-2 px-4 py-2 text-xs">
                  <FileDown className="w-4 h-4" /> Baixar novamente
                </Button>
              </div>
              {estado.avisos.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <AlertTriangle className="w-4 h-4" /> Confira antes de enviar
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-amber-900/90 list-disc pl-5">
                    {estado.avisos.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {SECOES.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.titulo} className="p-5">
              <div className="p-2.5 bg-[#a3e635]/20 text-emerald-800 rounded-xl w-fit mb-3">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{s.titulo}</h3>
              <p className="text-xs text-slate-500 mt-1">{s.detalhe}</p>
            </Card>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-400">
        Os quadros de texto vêm do questionário do Grupo Econômico (Cadastro); resposta longa continua num slide seguinte, nunca é cortada.
        Seções sem dados cadastrados ficam de fora do arquivo.
      </p>
    </div>
  );
};
