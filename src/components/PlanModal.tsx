import { useState } from 'react';
import { Check, LoaderCircle, LockKeyhole, WandSparkles } from 'lucide-react';
import type { Plan, Team, TeamSlot } from '../domain/types';
import type { AnalysisData } from '../hooks/useAnalysis';
import { ELEMENTS } from '../domain/elements';
import { pokemonName } from '../utils/team';
import { Modal } from './Modal';
import { ElementBadge } from './ElementBadge';
export function PlanModal({
  data,
  busy,
  team,
  onClose,
  onApply,
  onIndividual,
}: {
  data: AnalysisData | null;
  busy: boolean;
  team: Team;
  onClose: () => void;
  onApply: (plan: Plan) => Promise<void>;
  onIndividual: (key: string, type: TeamSlot['ability']) => void;
}) {
  const [mode, setMode] = useState<'withNormal' | 'withoutNormal'>('withNormal');
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const result = data?.[mode];
  const plan = result?.plans[selected];
  return (
    <Modal
      title="Encontre a melhor composição"
      onClose={() => {
        if (!applying) onClose();
      }}
      wide
    >
      <div className="plan-modal-content">
        <p className="modal-intro">
          Todas as rotas abaixo fecham os seis combos. Seus Pokémon são mantidos; habilidades
          bloqueadas são respeitadas.
        </p>
        <div className="segmented plan-tabs">
          <button
            className={mode === 'withNormal' ? 'active' : ''}
            onClick={() => {
              setMode('withNormal');
              setSelected(0);
              setConfirming(false);
            }}
          >
            Com Normal <span>Coringa</span>
          </button>
          <button
            className={mode === 'withoutNormal' ? 'active' : ''}
            onClick={() => {
              setMode('withoutNormal');
              setSelected(0);
              setConfirming(false);
            }}
          >
            Sem Normal
          </button>
        </div>
        {busy ? (
          <div className="loading-state">
            <LoaderCircle className="spin" />
            Buscando a solução ótima…
          </div>
        ) : !result?.plans.length ? (
          <div className="no-plan">
            <LockKeyhole size={30} />
            <h3>Nenhum ciclo com estes Pokémon e tipos</h3>
            <p>
              Troque um Pokémon, revise os bloqueios ou experimente a outra opção de Normal. As TMs
              AOE respeitam os tipos naturais.
            </p>
          </div>
        ) : (
          <>
            <div className="plan-result-banner">
              <Check size={20} />
              <div>
                <strong>
                  {result.minimumChanges === 0
                    ? 'Nenhuma habilidade precisa mudar'
                    : `Mínimo de ${result.minimumChanges} ${result.minimumChanges === 1 ? 'alteração' : 'alterações'} de habilidade`}
                </strong>
                <p>
                  {team.filter((s) => !s.pokemon).length} espaço(s) para preencher · 6/6 combos
                  validados · ordem otimizada
                </p>
              </div>
            </div>
            <div className="plan-options">
              {result.plans.map((p, i) => (
                <button
                  key={p.signature}
                  className={i === selected ? 'active' : ''}
                  onClick={() => {
                    setSelected(i);
                    setConfirming(false);
                  }}
                >
                  Opção {i + 1}
                </button>
              ))}
            </div>
            {plan && (
              <>
                <div className="plan-route">
                  {plan.slots.map((slot, i) => {
                    const original = team.find((s) => s.key === slot.key)!;
                    const changed = original.ability && original.ability !== slot.ability;
                    return (
                      <div className="plan-step" key={slot.key}>
                        <span className="slot-number">{String(i + 1).padStart(2, '0')}</span>
                        <div>
                          <strong>
                            {slot.pokemon ? pokemonName(slot.pokemon.name) : 'Novo Pokémon'}
                          </strong>
                          <span className="plan-step-detail">
                            {slot.pokemon
                              ? `Posição atual: ${team.indexOf(original) + 1}`
                              : `Sugeriremos um Pokémon de ${ELEMENTS[slot.ability!].label}`}
                            {slot.abilityLocked ? ' · habilidade bloqueada' : ''}
                          </span>
                        </div>
                        <ElementBadge type={slot.ability!} />
                        {changed && (
                          <button
                            className="text-button"
                            disabled={applying}
                            title="Altera apenas esta habilidade; a ordem ainda precisará ser aplicada"
                            onClick={() => onIndividual(slot.key, slot.ability)}
                          >
                            Aplicar só esta
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="plan-explanation">
                  {plan.changes === 0
                    ? 'A busca encontrou uma rotação que preserva todas as habilidades escolhidas.'
                    : 'Nenhum ciclo com menos alterações existe neste modo, considerando os bloqueios atuais.'}{' '}
                  A última etapa conecta à primeira. São exibidas até cinco rotas mínimas, sem
                  repetir rotações equivalentes.
                </p>
                {error && (
                  <p role="alert" className="error-message">
                    {error}
                  </p>
                )}
                {confirming ? (
                  <div className="plan-confirm">
                    <p>
                      Aplicar esta ordem, ajustar as habilidades indicadas e preencher os espaços
                      livres com os Pokémon sugeridos?
                    </p>
                    <div>
                      <button
                        className="button subtle"
                        disabled={applying}
                        onClick={() => setConfirming(false)}
                      >
                        Cancelar
                      </button>
                      <button
                        className="button primary"
                        disabled={applying}
                        onClick={async () => {
                          setApplying(true);
                          setError('');
                          try {
                            await onApply(plan);
                          } catch (e) {
                            setError(
                              e instanceof Error ? e.message : 'Falha ao aplicar composição.',
                            );
                          } finally {
                            setApplying(false);
                          }
                        }}
                      >
                        {applying ? (
                          <LoaderCircle size={16} className="spin" />
                        ) : (
                          <Check size={16} />
                        )}
                        Confirmar composição
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="button primary full" onClick={() => setConfirming(true)}>
                    <WandSparkles size={16} />
                    Aplicar composição sugerida
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
