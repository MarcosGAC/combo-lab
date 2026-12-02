import { useState } from 'react';
import { Check, LockKeyhole, Plus, RefreshCw } from 'lucide-react';
import type { Element, Pokemon, Team } from '../domain/types';
import { pokemonName } from '../utils/team';
import { Modal } from './Modal';
import { PokemonImage } from './PokemonImage';
import { ElementBadge } from './ElementBadge';
import { TMSelect } from './TMSelect';

export function PokemonPlacement({
  pokemon,
  team,
  preferred,
  onClose,
  onConfirm,
}: {
  pokemon: Pokemon;
  team: Team;
  preferred: number;
  onClose: () => void;
  onConfirm: (target: number, type: Element) => void;
}) {
  const firstAvailable = team.findIndex((slot) => !slot.pokemonLocked && !slot.pokemon);
  const [target, setTarget] = useState(
    firstAvailable >= 0
      ? firstAvailable
      : !team[preferred].pokemonLocked
        ? preferred
        : team.findIndex((slot) => !slot.pokemonLocked),
  );
  const [type, setType] = useState<Element>(pokemon.types[0] ?? 'normal');
  const slot = target >= 0 ? team[target] : null;
  const effectiveType = slot?.abilityLocked && slot.ability ? slot.ability : type;
  return (
    <Modal title="Onde colocar este Pokémon?" onClose={onClose} wide>
      <div className="placement-content">
        <div className="placement-pokemon">
          <PokemonImage pokemon={pokemon} />
          <div>
            <span className="eyebrow">POKÉMON ESCOLHIDO</span>
            <h3>{pokemonName(pokemon.name)}</h3>
            <div className="natural-types">
              {pokemon.types.map((t) => (
                <ElementBadge key={t} type={t} />
              ))}
            </div>
          </div>
        </div>
        <p className="placement-intro">
          Escolha um dos seis espaços para adicionar ou substituir. A troca só acontece ao
          confirmar.
        </p>
        <div className="placement-grid" role="group" aria-label="Escolher posição para o Pokémon">
          {team.map((current, i) => (
            <button
              key={current.key}
              className={`placement-target ${target === i ? 'active' : ''}`}
              disabled={current.pokemonLocked}
              aria-label={`Escolher posição ${i + 1}${current.pokemon ? `: substituir ${pokemonName(current.pokemon.name)}` : ': espaço vazio'}`}
              aria-pressed={target === i}
              onClick={() => setTarget(i)}
            >
              <span className="placement-position">
                POSIÇÃO {String(i + 1).padStart(2, '0')}
                {current.pokemonLocked ? (
                  <LockKeyhole size={14} />
                ) : target === i ? (
                  <Check size={15} />
                ) : null}
              </span>
              {current.pokemon ? (
                <PokemonImage pokemon={current.pokemon} />
              ) : (
                <span className="placement-empty">
                  <Plus size={28} />
                </span>
              )}
              <strong>
                {current.pokemon ? pokemonName(current.pokemon.name) : 'Espaço livre'}
              </strong>
              <small>
                {current.pokemonLocked
                  ? 'Pokémon bloqueado'
                  : current.pokemon
                    ? 'Substituir este Pokémon'
                    : 'Adicionar neste espaço'}
              </small>
            </button>
          ))}
        </div>
        <div className="placement-tm">
          <TMSelect
            pokemon={pokemon}
            value={effectiveType}
            locked={!!slot?.abilityLocked}
            onChange={setType}
            context="na nova composição"
          />
          <p>
            {slot?.abilityLocked
              ? 'A TM AOE deste espaço está bloqueada e será preservada.'
              : 'O primeiro tipo natural vem selecionado. Você pode equipar uma TM AOE de qualquer tipo.'}
          </p>
        </div>
        {target < 0 && (
          <p className="amber-note">
            Todos os Pokémon estão bloqueados. Desbloqueie um espaço para fazer a troca.
          </p>
        )}
        <div className="modal-actions">
          <button className="button subtle" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="button primary"
            disabled={!slot || slot.pokemonLocked}
            onClick={() => {
              if (slot) onConfirm(target, effectiveType);
            }}
          >
            {slot?.pokemon ? <RefreshCw size={16} /> : <Plus size={16} />}{' '}
            {slot?.pokemon
              ? `Substituir posição ${target + 1}`
              : target >= 0
                ? `Adicionar à posição ${target + 1}`
                : 'Escolha um espaço'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
