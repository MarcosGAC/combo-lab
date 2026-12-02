import { useState } from 'react';
import {
  CircleDashed,
  ListOrdered,
  Check,
  Plus,
  ArrowDown,
  Repeat2,
  RefreshCw,
  Trash2,
  Shuffle,
} from 'lucide-react';
import type { Team, TeamSlot } from '../domain/types';
import { analyze } from '../domain/solver';
import { ELEMENTS } from '../domain/elements';
import { pokemonName } from '../utils/team';
import { PokemonImage } from './PokemonImage';
import { TMSelect } from './TMSelect';
import { VariantButton } from './VariantButton';
const points = Array.from({ length: 6 }, (_, i) => {
  const angle = ((-90 + i * 60) * Math.PI) / 180;
  return { x: 300 + 216 * Math.cos(angle), y: 300 + 190 * Math.sin(angle) };
});
export function CycleView({
  team,
  selected,
  onSelect,
  onSearch,
  onChange,
  onRemove,
  onVariants,
  onOrganize,
}: {
  team: Team;
  selected: number;
  onSelect: (i: number) => void;
  onSearch: (i: number) => void;
  onChange: (i: number, patch: Partial<TeamSlot>) => void;
  onRemove: (i: number) => void;
  onVariants: (i: number) => void;
  onOrganize: () => void;
}) {
  const [view, setView] = useState<'circle' | 'linear'>('circle');
  const info = analyze(team);
  return (
    <section className="panel cycle-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">VISUALIZAÇÃO EM TEMPO REAL</span>
          <h2>O ciclo da sua equipe</h2>
        </div>
        <div className="segmented compact">
          <button
            className={view === 'circle' ? 'active' : ''}
            aria-label="Visualização circular"
            onClick={() => setView('circle')}
          >
            <CircleDashed size={17} />
          </button>
          <button
            className={view === 'linear' ? 'active' : ''}
            aria-label="Visualização linear"
            onClick={() => setView('linear')}
          >
            <ListOrdered size={17} />
          </button>
        </div>
      </div>
      <div className="cycle-organize-bar">
        <button
          className="button organize-button"
          onClick={onOrganize}
          disabled={team.filter((slot) => slot.pokemon).length < 2}
        >
          <Shuffle size={16} />
          Organizar por sinergia
        </button>
        <span>Melhor ordem com seus Pokémon e TMs AOE atuais.</span>
      </div>
      {view === 'circle' ? (
        <div className="cycle-canvas">
          <svg
            className="cycle-svg"
            viewBox="0 0 600 600"
            preserveAspectRatio="none"
            aria-label="Conexões direcionais do ciclo"
          >
            <defs>
              {['valid', 'invalid', 'empty'].map((s) => (
                <marker
                  key={s}
                  id={`arrow-${s}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="3"
                  orient="auto"
                >
                  <path
                    d="M0,0 L6,3 L0,6"
                    fill="none"
                    stroke={s === 'valid' ? '#71c9a3' : s === 'invalid' ? '#e77b7b' : '#46505b'}
                    strokeWidth="1.5"
                  />
                </marker>
              ))}
            </defs>
            <circle cx="300" cy="300" r="200" fill="none" stroke="#262d34" strokeDasharray="3 9" />
            <circle
              cx="300"
              cy="300"
              r="106"
              fill="#141a1d"
              stroke={info.closed ? '#325b4b' : '#31373d'}
              strokeWidth="1"
            />
            <circle cx="300" cy="300" r="116" fill="none" stroke="#252e31" strokeDasharray="2 8" />
            {info.edges.map((edge, i) => {
              const p = points[i],
                q = points[(i + 1) % 6],
                dx = q.x - p.x,
                dy = q.y - p.y,
                dist = Math.hypot(dx, dy);
              return (
                <line
                  key={i}
                  className={`cycle-edge ${edge.status}`}
                  x1={p.x + (dx / dist) * 65}
                  y1={p.y + (dy / dist) * 65}
                  x2={q.x - (dx / dist) * 67}
                  y2={q.y - (dy / dist) * 67}
                  markerEnd={`url(#arrow-${edge.status})`}
                />
              );
            })}
          </svg>
          <div className={`cycle-center ${info.closed ? 'closed' : ''}`}>
            <span className="center-label">COMBOS ATIVOS</span>
            <div className="combo-count">
              {info.active}
              <span>/6</span>
            </div>
            <span className="cycle-state">
              {info.closed ? <Check size={13} /> : <Repeat2 size={13} />}{' '}
              {info.closed
                ? 'Ciclo fechado'
                : info.invalid
                  ? 'Ciclo incompatível'
                  : 'Ciclo incompleto'}
            </span>
            <span className="center-percent">{info.percent}% de compatibilidade</span>
          </div>
          {team.map((slot, i) => (
            <div
              key={slot.key}
              className={`cycle-node ${selected === i ? 'selected' : ''} ${!slot.pokemon ? 'vacant' : ''}`}
              style={{ left: `${points[i].x / 6}%`, top: `${points[i].y / 6}%` }}
            >
              <button
                className="cycle-node-main"
                onClick={() => {
                  onSelect(i);
                  if (slot.pokemon) onVariants(i);
                  else onSearch(i);
                }}
                aria-label={
                  slot.pokemon
                    ? `Abrir formas e evoluções de ${pokemonName(slot.pokemon.name)} na posição ${i + 1}`
                    : `Adicionar Pokémon à posição ${i + 1}`
                }
                title={
                  slot.pokemon
                    ? 'Clique para escolher forma normal, Mega ou evolução'
                    : 'Adicionar Pokémon'
                }
              >
                <span className="node-number">{String(i + 1).padStart(2, '0')}</span>
                {slot.pokemon ? (
                  <PokemonImage pokemon={slot.pokemon} />
                ) : (
                  <span className="node-empty">
                    <Plus size={26} />
                  </span>
                )}
                <strong>{slot.pokemon ? pokemonName(slot.pokemon.name) : 'Espaço livre'}</strong>
              </button>
              {slot.pokemon ? (
                <>
                  <TMSelect
                    pokemon={slot.pokemon}
                    value={slot.ability}
                    locked={slot.abilityLocked}
                    context="no ciclo"
                    onChange={(ability) => {
                      onSelect(i);
                      onChange(i, { ability });
                    }}
                  />
                  <div className="cycle-node-actions">
                    <button
                      disabled={slot.pokemonLocked}
                      onClick={() => {
                        onSelect(i);
                        onSearch(i);
                      }}
                      aria-label={`Trocar Pokémon da posição ${i + 1} no ciclo`}
                      title={slot.pokemonLocked ? 'Pokémon bloqueado' : 'Escolher outro Pokémon'}
                    >
                      <RefreshCw size={12} />
                      Trocar
                    </button>
                    <button
                      disabled={slot.pokemonLocked || slot.abilityLocked}
                      className="danger-hover"
                      onClick={() => onRemove(i)}
                      aria-label={`Remover Pokémon da posição ${i + 1} no ciclo`}
                      title={
                        slot.pokemonLocked || slot.abilityLocked
                          ? 'Desbloqueie este espaço para remover'
                          : 'Remover do ciclo'
                      }
                    >
                      <Trash2 size={12} />
                      Remover
                    </button>
                  </div>
                  <VariantButton
                    onClick={() => onVariants(i)}
                    label={`Formas e evoluções da posição ${i + 1} no ciclo`}
                  />
                </>
              ) : (
                <span className="node-pending">Adicionar ao ciclo</span>
              )}
            </div>
          ))}
          {info.edges.map((edge, i) => {
            const p = points[i],
              q = points[(i + 1) % 6];
            let x = (p.x + q.x) / 2,
              y = (p.y + q.y) / 2;
            const dx = x - 300,
              dy = y - 300,
              dist = Math.hypot(dx, dy);
            x += (dx / dist) * 17;
            y += (dy / dist) * 17;
            return (
              <span
                key={i}
                className={`reaction-label ${edge.status}`}
                style={{ left: `${x / 6}%`, top: `${y / 6}%` }}
                title={`${i + 1} → ${((i + 1) % 6) + 1}: ${edge.reaction ?? edge.status}`}
              >
                {edge.reaction ?? (edge.status === 'invalid' ? 'Sem reação' : '···')}
              </span>
            );
          })}
        </div>
      ) : (
        <div className="linear-cycle">
          {team.map((slot, i) => (
            <div key={slot.key}>
              <div className={`linear-node ${selected === i ? 'selected' : ''}`}>
                <button
                  className="linear-node-main"
                  onClick={() => {
                    onSelect(i);
                    if (slot.pokemon) onVariants(i);
                    else onSearch(i);
                  }}
                  aria-label={
                    slot.pokemon
                      ? `Abrir formas e evoluções de ${pokemonName(slot.pokemon.name)} na posição ${i + 1} no modo linear`
                      : `Adicionar Pokémon à posição ${i + 1} no modo linear`
                  }
                >
                  <span className="slot-number">{i + 1}</span>
                  {slot.pokemon ? <PokemonImage pokemon={slot.pokemon} /> : <Plus size={25} />}
                  <strong>
                    {slot.pokemon ? pokemonName(slot.pokemon.name) : 'Adicionar Pokémon'}
                  </strong>
                </button>
                {slot.pokemon && (
                  <div className="linear-node-controls">
                    <TMSelect
                      pokemon={slot.pokemon}
                      value={slot.ability}
                      locked={slot.abilityLocked}
                      context="no ciclo linear"
                      onChange={(ability) => {
                        onSelect(i);
                        onChange(i, { ability });
                      }}
                    />
                    <div className="cycle-node-actions">
                      <button
                        disabled={slot.pokemonLocked}
                        aria-label={`Trocar Pokémon da posição ${i + 1} no ciclo linear`}
                        onClick={() => {
                          onSelect(i);
                          onSearch(i);
                        }}
                      >
                        <RefreshCw size={13} />
                        Trocar
                      </button>
                      <button
                        disabled={slot.pokemonLocked || slot.abilityLocked}
                        className="danger-hover"
                        aria-label={`Remover Pokémon da posição ${i + 1} no ciclo linear`}
                        onClick={() => onRemove(i)}
                      >
                        <Trash2 size={13} />
                        Remover
                      </button>
                    </div>
                    <VariantButton
                      onClick={() => onVariants(i)}
                      label={`Formas e evoluções da posição ${i + 1} no ciclo linear`}
                    />
                  </div>
                )}
              </div>
              <div className={`linear-reaction ${info.edges[i].status}`}>
                <ArrowDown size={15} />
                {info.edges[i].reaction ??
                  (info.edges[i].status === 'empty' ? 'Aguardando seleção' : 'Incompatível')}
                {i === 5 && <span>· volta à posição 1</span>}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="cycle-legend">
        <span>
          <i className="compat-dot valid" />
          Compatível
        </span>
        <span>
          <i className="compat-dot invalid" />
          Incompatíveis: {info.invalid}
        </span>
        <span>
          <i className="compat-dot empty" />
          Não preenchido
        </span>
      </div>
      <div className="cycle-explainer">
        <Repeat2 size={16} />
        <p>
          Cada habilidade detona a marca anterior e aplica a próxima.
          <br />
          <span>O último Pokémon precisa conectar com o primeiro.</span>
        </p>
      </div>
      <div className="reaction-summary">
        {info.edges.map((e, i) => (
          <div key={i} className={e.status}>
            <span>
              {String(i + 1).padStart(2, '0')} <span aria-hidden="true">→</span>{' '}
              {String(((i + 1) % 6) + 1).padStart(2, '0')}
            </span>
            <strong>{e.reaction ?? 'Sem combo'}</strong>
            <small>
              {team[i].ability ? ELEMENTS[team[i].ability!].label : '—'} /{' '}
              {team[(i + 1) % 6].ability ? ELEMENTS[team[(i + 1) % 6].ability!].label : '—'}
            </small>
          </div>
        ))}
      </div>
    </section>
  );
}
