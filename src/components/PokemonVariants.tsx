import { useEffect, useState } from 'react';
import { Check, Dna, LoaderCircle, LockKeyhole, Sparkles } from 'lucide-react';
import type { Pokemon, TeamSlot } from '../domain/types';
import { canReplace } from '../domain/tm';
import { ELEMENTS } from '../domain/elements';
import {
  getAvailableForms,
  getDefaultPokemon,
  getEvolutionFamily,
  getPokemon,
  getPokemonForm,
} from '../services/pokeapi';
import { pokemonName } from '../utils/team';
import { Modal } from './Modal';
import { ElementBadge } from './ElementBadge';
import { PokemonImage } from './PokemonImage';

interface Choice {
  pokemon: Pokemon;
  label: string;
  detail?: string;
}
export function PokemonVariants({
  slot,
  onClose,
  onChoose,
}: {
  slot: TeamSlot;
  onClose: () => void;
  onChoose: (pokemon: Pokemon) => void;
}) {
  const pokemon = slot.pokemon!;
  const [tab, setTab] = useState<'forms' | 'evolutions'>('forms');
  const [choices, setChoices] = useState<Choice[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(12);
  const [total, setTotal] = useState(0);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let canceled = false;
    setBusy(true);
    setError('');
    const load = async () => {
      if (tab === 'forms') {
        const [forms, normal] = await Promise.all([
          getAvailableForms(pokemon),
          getDefaultPokemon(pokemon.species),
        ]);
        const sorted = [...forms].sort((a, b) => {
          const rank = (name: string) =>
            name === normal.name ? 0 : name.includes('-mega') ? 1 : 2;
          return rank(a.name) - rank(b.name);
        });
        const items = await Promise.all(
          sorted.slice(0, limit).map(async (form) => {
            const variant = await (form.kind === 'form'
              ? getPokemonForm(form.name)
              : getPokemon(form.name));
            const suffix = form.name.replace(`${pokemon.species}-`, '');
            return {
              pokemon: variant,
              label:
                form.name === normal.name
                  ? 'Forma normal'
                  : suffix.startsWith('mega')
                    ? pokemonName(suffix)
                    : suffix === 'gmax'
                      ? 'Gigantamax'
                      : pokemonName(suffix),
            };
          }),
        );
        if (!canceled) {
          setChoices(items);
          setTotal(forms.length);
        }
      } else {
        const family = await getEvolutionFamily(pokemon.species);
        if (!canceled) {
          setChoices(
            family.map((member) => ({
              pokemon: member.pokemon,
              label: member.depth === 0 ? 'Fase inicial' : `Evolução ${member.depth}`,
              detail: member.parent ? `Evolui de ${pokemonName(member.parent)}` : undefined,
            })),
          );
          setTotal(family.length);
        }
      }
    };
    load()
      .catch((err) => {
        if (!canceled) {
          setError(err instanceof Error ? err.message : 'Não foi possível carregar as opções.');
          setChoices([]);
        }
      })
      .finally(() => {
        if (!canceled) setBusy(false);
      });
    return () => {
      canceled = true;
    };
    // Same-species switches keep the open picker and its choices stable.
  }, [pokemon.species, tab, limit, retry]);
  return (
    <Modal title="Formas e evoluções" onClose={onClose} wide>
      <div className="variants-content">
        <div className="variant-current">
          <PokemonImage key={pokemon.name} pokemon={pokemon} />
          <div>
            <span className="eyebrow">NO SEU CICLO AGORA</span>
            <h3>{pokemonName(pokemon.name)}</h3>
            <div className="natural-types">
              {pokemon.types.map((type) => (
                <ElementBadge key={type} type={type} />
              ))}
            </div>
            <p>
              TM AOE:{' '}
              <strong style={{ color: slot.ability ? ELEMENTS[slot.ability].color : undefined }}>
                {slot.ability ? ELEMENTS[slot.ability].label : 'Não selecionada'}
              </strong>
              {slot.abilityLocked && <LockKeyhole size={12} />}
            </p>
          </div>
        </div>
        <div className="segmented variants-tabs">
          <button
            className={tab === 'forms' ? 'active' : ''}
            onClick={() => {
              setTab('forms');
              setLimit(12);
            }}
          >
            <Sparkles size={16} />
            Normal, Mega e formas
          </button>
          <button
            className={tab === 'evolutions' ? 'active' : ''}
            onClick={() => setTab('evolutions')}
          >
            <Dna size={16} />
            Evoluções
          </button>
        </div>
        <p className="variants-intro">
          {tab === 'forms'
            ? 'Clique em uma forma para alternar no mesmo espaço do ciclo.'
            : 'Escolha uma fase da família evolutiva, incluindo as ramificações disponíveis.'}
        </p>
        {slot.pokemonLocked && (
          <p className="amber-note">
            <LockKeyhole size={14} />
            Este Pokémon está bloqueado. Desbloqueie-o na equipe para mudar sua forma ou evolução.
          </p>
        )}
        {error ? (
          <div className="error-message" role="alert">
            {error}
            <button onClick={() => setRetry((n) => n + 1)}>Tentar novamente</button>
          </div>
        ) : busy ? (
          <div className="loading-state">
            <LoaderCircle className="spin" size={22} />
            Carregando {tab === 'forms' ? 'formas' : 'família evolutiva'}…
          </div>
        ) : (
          <div className="variant-grid">
            {choices.map((choice) => {
              const current =
                choice.pokemon.name === pokemon.name && choice.pokemon.form === pokemon.form;
              const allowed = canReplace(slot, choice.pokemon);
              return (
                <button
                  key={`${choice.pokemon.id}:${choice.pokemon.form ?? ''}`}
                  className={`variant-choice ${current ? 'active' : ''}`}
                  disabled={current || !allowed}
                  aria-label={`Selecionar ${choice.label}: ${pokemonName(choice.pokemon.name)}`}
                  aria-pressed={current}
                  onClick={() => onChoose(choice.pokemon)}
                >
                  <span className="variant-kind">
                    {choice.label}
                    {current ? <Check size={14} /> : !allowed ? <LockKeyhole size={13} /> : null}
                  </span>
                  <PokemonImage pokemon={choice.pokemon} />
                  <strong>{pokemonName(choice.pokemon.name)}</strong>
                  <span className="natural-types">
                    {choice.pokemon.types.map((type) => (
                      <ElementBadge key={type} type={type} small />
                    ))}
                  </span>
                  <small>
                    {current
                      ? 'Em uso'
                      : !allowed
                        ? slot.pokemonLocked
                          ? 'Pokémon bloqueado'
                          : 'TM AOE bloqueada incompatível'
                        : (choice.detail ?? 'Clique para usar')}
                  </small>
                </button>
              );
            })}
          </div>
        )}
        {!busy && !error && tab === 'forms' && choices.length < total && (
          <button
            className="button subtle full variants-more"
            onClick={() => setLimit((n) => n + 12)}
          >
            Mostrar mais formas ({choices.length}/{total})
          </button>
        )}
        <p className="variants-note">
          A TM AOE atual é mantida quando a nova forma possui esse tipo. Caso contrário, ela é
          ajustada ao primeiro tipo natural. TMs bloqueadas impedem mudanças incompatíveis.
        </p>
        <button className="button subtle full" onClick={onClose}>
          <Check size={16} />
          Concluir
        </button>
      </div>
    </Modal>
  );
}
