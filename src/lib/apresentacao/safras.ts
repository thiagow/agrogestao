// Safras oferecidas no seletor da Apresentação do Grupo — módulo mínimo e puro,
// importável pelo client (ApresentacaoGrupoView) sem arrastar o resto do DTO.

import { safrasDoAnoCivilBlend } from '@/lib/safra-periodo';
import type { CulturaSafraAno, PecuariaBovinaAno, ProducaoAnimalAno } from '@/types';

/** Mesma união de Análise Financeira/Fluxo de Safra: safras da lavoura + safras do blend 50/50 da pecuária. */
export function safrasDisponiveisApresentacao(entrada: {
  quadroSafra: Pick<CulturaSafraAno, 'anoSafra'>[];
  pecuariaBovina: Pick<PecuariaBovinaAno, 'anoCivil'>[];
  producaoAnimal: Pick<ProducaoAnimalAno, 'anoCivil'>[];
}): string[] {
  return Array.from(
    new Set([
      ...entrada.quadroSafra.map((r) => r.anoSafra),
      ...entrada.pecuariaBovina.flatMap((r) => safrasDoAnoCivilBlend(r.anoCivil)),
      ...entrada.producaoAnimal.flatMap((r) => safrasDoAnoCivilBlend(r.anoCivil))
    ])
  ).sort();
}
