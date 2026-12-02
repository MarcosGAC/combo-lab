import {
  GripVertical,
  Plus,
  LockKeyhole,
  LockKeyholeOpen,
  RefreshCw,
  Trash2,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { useState } from 'react';
import type { Team, TeamSlot } from '../domain/types';
import { ELEMENTS, TYPES } from '../domain/elements';
import { analyze } from '../domain/solver';
import { pokemonName } from '../utils/team';
import { ElementBadge } from './ElementBadge';
import { PokemonImage } from './PokemonImage';
export function TeamEditor({
  team,
  selected,
  onSelect,
  onChange,
  onSearch,
  onMove,
}: {
  team: Team;
  selected: number;
  onSelect: (i: number) => void;
  onChange: (i: number, patch: Partial<TeamSlot>) => void;
  onSearch: (i: number) => void;
  onMove: (from: number, to: number) => void;
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  const analysis = analyze(team);
  return (
    <section className="panel team-panel" aria-label="Montador de equipe">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">SUA COMPOSIÇÃO</span>
          <h2>
            Equipe Pokémon <span className="count">{team.filter((s) => s.pokemon).length}/6</span>
          </h2>
        </div>
        <span className="keycap">6 SLOTS</span>
      </div>
      <div className="team-list">
        {team.map((slot, i) => (
          <article
            key={slot.key}
            className={`team-card ${selected === i ? 'selected' : ''} ${!slot.pokemon ? 'empty' : ''}`}
            draggable
            onDragStart={(e) => {
              setDragging(i);
              e.dataTransfer.setData('text/plain', String(i));
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragEnd={() => setDragging(null)}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(e) => {
              e.preventDefault();
              const from = Number(e.dataTransfer.getData('text/plain'));
              if (Number.isInteger(from) && from >= 0 && from < 6 && from !== i) onMove(from, i);
              setDragging(null);
            }}
            style={{ opacity: dragging === i ? 0.45 : 1 }}
            onClick={() => onSelect(i)}
          >
            <div className="slot-rail">
              <span className="slot-number">{String(i + 1).padStart(2, '0')}</span>
              <GripVertical size={15} />
            </div>
            {slot.pokemon ? (
              <>
                <PokemonImage pokemon={slot.pokemon} className="team-art" />
                <div className="team-details">
                  <div className="pokemon-title">
                    <strong>{pokemonName(slot.pokemon.name)}</strong>
                    <span>#{String(slot.pokemon.id).padStart(3, '0')}</span>
                  </div>
                  <div className="natural-types">
                    {slot.pokemon.types.map((type) => (
                      <ElementBadge key={type} type={type} small />
                    ))}
                  </div>
                  <div className="ability-row">
                    <span
                      className={`compat-dot ${analysis.edges[i].status}`}
                      title={`Próximo combo: ${analysis.edges[i].reaction ?? (analysis.edges[i].status === 'empty' ? 'incompleto' : 'incompatível')}`}
                    />
                    <select
                      aria-label={`Habilidade de ${pokemonName(slot.pokemon.name)}`}
                      value={slot.ability ?? ''}
                      disabled={slot.abilityLocked}
                      onChange={(e) =>
                        onChange(i, { ability: e.target.value as TeamSlot['ability'] })
                      }
                      style={{ color: slot.ability ? ELEMENTS[slot.ability].color : undefined }}
                    >
                      <option value="" disabled>
                        Escolher habilidade
                      </option>
                      {TYPES.map((t) => (
                        <option key={t} value={t}>
                          {ELEMENTS[t].icon} {ELEMENTS[t].label}
                        </option>
                      ))}
                    </select>
                    <button
                      className={`tiny-button ${slot.abilityLocked ? 'is-locked' : ''}`}
                      title={slot.abilityLocked ? 'Desbloquear habilidade' : 'Bloquear habilidade'}
                      aria-label={`${slot.abilityLocked ? 'Desbloquear' : 'Bloquear'} habilidade ${i + 1}`}
                      disabled={!slot.ability}
                      onClick={(e) => {
                        e.stopPropagation();
                        onChange(i, { abilityLocked: !slot.abilityLocked });
                      }}
                    >
                      {slot.abilityLocked ? (
                        <LockKeyhole size={12} />
                      ) : (
                        <LockKeyholeOpen size={12} />
                      )}
                    </button>
                  </div>
                </div>
                <div className="card-tools">
                  <button
                    className={`tiny-button ${slot.pokemonLocked ? 'is-locked' : ''}`}
                    title={slot.pokemonLocked ? 'Desbloquear Pokémon' : 'Bloquear Pokémon'}
                    aria-label={`${slot.pokemonLocked ? 'Desbloquear' : 'Bloquear'} Pokémon ${i + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(i, { pokemonLocked: !slot.pokemonLocked });
                    }}
                  >
                    {slot.pokemonLocked ? <LockKeyhole size={13} /> : <LockKeyholeOpen size={13} />}
                  </button>
                  <button
                    className="tiny-button"
                    disabled={slot.pokemonLocked}
                    aria-label={`Substituir Pokémon ${i + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSearch(i);
                    }}
                  >
                    <RefreshCw size={12} />
                  </button>
                  <button
                    className="tiny-button danger-hover"
                    disabled={slot.pokemonLocked || slot.abilityLocked}
                    aria-label={`Remover Pokémon ${i + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(i, {
                        pokemon: null,
                        ability: null,
                        pokemonLocked: false,
                        abilityLocked: false,
                      });
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </>
            ) : (
              <button className="empty-slot-button" onClick={() => onSearch(i)}>
                <span className="empty-plus">
                  <Plus size={19} />
                </span>
                <span>
                  Adicionar Pokémon
                  <small>
                    {slot.ability
                      ? `Habilidade: ${ELEMENTS[slot.ability].label}`
                      : 'Escolha o próximo da equipe'}
                  </small>
                </span>
              </button>
            )}
            <div className="reorder-tools">
              <button
                aria-label={`Mover posição ${i + 1} para cima`}
                disabled={i === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  onMove(i, i - 1);
                }}
              >
                <ChevronUp size={12} />
              </button>
              <button
                aria-label={`Mover posição ${i + 1} para baixo`}
                disabled={i === 5}
                onClick={(e) => {
                  e.stopPropagation();
                  onMove(i, i + 1);
                }}
              >
                <ChevronDown size={12} />
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="team-footnote">
        <GripVertical size={15} />
        <span>
          Arraste para mudar a ordem. Use os cadeados para preservar Pokémon ou habilidades.
        </span>
      </div>
    </section>
  );
}
