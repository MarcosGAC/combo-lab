import { useEffect, useRef, useState } from 'react';
import { Search, LoaderCircle, AlertCircle, ChevronLeft } from 'lucide-react';
import {
  getIndex,
  getPokemon,
  getAvailableForms,
  getPokemonForm,
  type FormChoice,
} from '../services/pokeapi';
import type { Pokemon } from '../domain/types';
import { pokemonName } from '../utils/team';
import { ElementBadge } from './ElementBadge';
import { PokemonImage } from './PokemonImage';
import { Modal } from './Modal';
const popular = [25, 6, 9, 3, 94, 149, 448, 658, 143, 445, 282, 376];
export function PokemonSearch({
  slot,
  onClose,
  onPick,
}: {
  slot: number;
  onClose: () => void;
  onPick: (pokemon: Pokemon) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Pokemon[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [forms, setForms] = useState<FormChoice[] | null>(null);
  const [base, setBase] = useState<Pokemon | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    let canceled = false;
    setBusy(true);
    setError('');
    const timer = setTimeout(
      async () => {
        try {
          let ids: (number | string)[] = popular;
          const cleaned = query
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/^#/, '')
            .replace(/\s+/g, '-');
          if (cleaned) {
            if (/^\d+$/.test(cleaned)) ids = [Number(cleaned)];
            else {
              const index = await getIndex();
              ids = index
                .filter((p) => p.name.includes(cleaned))
                .sort(
                  (a, b) =>
                    Number(b.name.startsWith(cleaned)) - Number(a.name.startsWith(cleaned)) ||
                    a.id - b.id,
                )
                .slice(0, 24)
                .map((p) => p.name);
            }
          }
          const data = await Promise.all(ids.map(getPokemon));
          if (!canceled) setResults(data);
        } catch (e) {
          if (!canceled) {
            setResults([]);
            setError(e instanceof Error ? e.message : 'Falha ao buscar Pokémon.');
          }
        } finally {
          if (!canceled) setBusy(false);
        }
      },
      query ? 300 : 0,
    );
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [query, retry]);
  async function showForms(p: Pokemon) {
    setFormBusy(true);
    setError('');
    try {
      const choices = await getAvailableForms(p);
      if (active.current) {
        setBase(p);
        setForms(choices);
      }
    } catch {
      if (active.current) setError('Não foi possível carregar as formas. Tente novamente.');
    } finally {
      if (active.current) setFormBusy(false);
    }
  }
  return (
    <Modal
      title={`Adicionar Pokémon · posição ${String(slot + 1).padStart(2, '0')}`}
      onClose={onClose}
      wide
    >
      <div className="search-modal-content">
        <label className="search-field">
          <Search size={19} />
          <input
            autoFocus
            placeholder="Nome ou número da Pokédex…"
            aria-label="Pesquisar Pokémon por nome ou número"
            value={query}
            onKeyDown={(e) => {
              if (busy || forms) return;
              if (e.key === 'Enter' && results.length === 1) onPick(results[0]);
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                document.querySelector<HTMLButtonElement>('.pokemon-pick')?.focus();
              }
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setForms(null);
            }}
          />
          <kbd>⌕</kbd>
        </label>
        <div className="search-description">
          <span>
            {forms ? 'Formas e variações' : query ? 'Resultados da PokéAPI' : 'Pokémon populares'}
          </span>
          <span>Habilidades independentes da tipagem natural</span>
        </div>
        {error && (
          <div role="alert" className="error-message">
            <AlertCircle size={18} />
            {error}
            <button onClick={() => setRetry((v) => v + 1)}>Tentar novamente</button>
          </div>
        )}
        {busy ? (
          <div className="loading-state">
            <LoaderCircle className="spin" />
            Consultando a Pokédex…
          </div>
        ) : forms ? (
          <div>
            <button className="text-button back-button" onClick={() => setForms(null)}>
              <ChevronLeft size={16} />
              Voltar aos resultados
            </button>
            <div className="forms-list">
              {forms.map(({ name, kind }) => (
                <button
                  className="form-choice"
                  key={name}
                  onClick={async () => {
                    setFormBusy(true);
                    try {
                      const p = await (kind === 'form' ? getPokemonForm(name) : getPokemon(name));
                      if (active.current) onPick(p);
                    } catch {
                      if (active.current) setError('Falha ao carregar a forma. Tente novamente.');
                    } finally {
                      if (active.current) setFormBusy(false);
                    }
                  }}
                  disabled={formBusy}
                >
                  {pokemonName(name)}
                  {name === base?.name && <span>Selecionado</span>}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="pokemon-search-grid">
            {results.map((p) => (
              <div className="pokemon-result" key={p.id}>
                <button className="pokemon-pick" onClick={() => onPick(p)}>
                  <span className="dex-number">#{String(p.id).padStart(3, '0')}</span>
                  <PokemonImage pokemon={p} />
                  <strong>{pokemonName(p.name)}</strong>
                  <span className="natural-types">
                    {p.types.map((t) => (
                      <ElementBadge key={t} type={t} small />
                    ))}
                  </span>
                </button>
                <button className="forms-button" disabled={formBusy} onClick={() => showForms(p)}>
                  Ver formas
                </button>
              </div>
            ))}
            {!results.length && !error && (
              <p className="empty-results">
                Nenhum Pokémon encontrado. Tente outro nome ou número.
              </p>
            )}
          </div>
        )}
        <p className="api-notice">
          Dados e formas da PokéAPI. Ela não confirma quais habilidades personalizadas cada Pokémon
          pode equipar.
        </p>
      </div>
    </Modal>
  );
}
