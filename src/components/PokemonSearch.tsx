import { useEffect, useId, useRef, useState } from 'react';
import { Search, LoaderCircle, AlertCircle, ChevronLeft, X } from 'lucide-react';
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
  slot = 0,
  onClose = () => {},
  onPick,
  inline = false,
}: {
  slot?: number;
  onClose?: () => void;
  onPick: (pokemon: Pokemon) => void;
  inline?: boolean;
}) {
  const [expanded, setExpanded] = useState(!inline);
  const root = useRef<HTMLElement>(null);
  const resultsId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Pokemon[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [forms, setForms] = useState<FormChoice[] | null>(null);
  const [base, setBase] = useState<Pokemon | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const active = useRef(true);
  const visibility = useRef(expanded);
  const currentQuery = useRef(query);
  visibility.current = expanded;
  currentQuery.current = query;
  const canFinish = (requestedQuery: string) =>
    active.current && currentQuery.current === requestedQuery && (!inline || visibility.current);
  function choose(pokemon: Pokemon) {
    if (inline) setExpanded(false);
    onPick(pokemon);
  }
  useEffect(() => {
    if (!inline || !expanded) return;
    const close = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setExpanded(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [inline, expanded]);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (inline && !expanded) return;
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
  }, [query, retry, inline, expanded]);
  async function showForms(p: Pokemon) {
    const requestedQuery = query;
    setFormBusy(true);
    setError('');
    try {
      const choices = await getAvailableForms(p);
      if (canFinish(requestedQuery)) {
        setBase(p);
        setForms(choices);
      }
    } catch {
      if (active.current) setError('Não foi possível carregar as formas. Tente novamente.');
    } finally {
      if (active.current) setFormBusy(false);
    }
  }
  const content = (
    <>
      <label className={`search-field ${inline ? 'global-search-field' : ''}`}>
        <Search size={19} />
        <input
          autoFocus={!inline}
          placeholder={
            inline
              ? 'Pesquisar Pokémon para adicionar ou substituir…'
              : 'Nome ou número da Pokédex…'
          }
          aria-label={
            inline
              ? 'Busca fixa de Pokémon por nome ou número'
              : 'Pesquisar Pokémon por nome ou número'
          }
          aria-expanded={expanded}
          aria-controls={resultsId}
          value={query}
          onFocus={() => setExpanded(true)}
          onKeyDown={(e) => {
            if (inline && e.key === 'Escape') {
              setExpanded(false);
              return;
            }
            if (busy || forms) return;
            if (e.key === 'Enter' && results.length === 1) choose(results[0]);
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              document
                .getElementById(resultsId)
                ?.querySelector<HTMLButtonElement>('.pokemon-pick')
                ?.focus();
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setForms(null);
            setExpanded(true);
            setBusy(true);
          }}
        />
        {inline ? (
          <span className="global-search-caption">Escolha depois qual substituir</span>
        ) : (
          <kbd>⌕</kbd>
        )}
      </label>
      <div
        id={resultsId}
        className={inline ? 'search-results-popover' : 'search-results-content'}
        hidden={!expanded}
      >
        {inline && (
          <button
            className="close-search-results icon-button"
            aria-label="Fechar resultados da busca"
            onClick={() => setExpanded(false)}
          >
            <X size={18} />
          </button>
        )}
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
                    const requestedQuery = query;
                    setFormBusy(true);
                    try {
                      const p = await (kind === 'form' ? getPokemonForm(name) : getPokemon(name));
                      if (canFinish(requestedQuery)) choose(p);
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
                <button className="pokemon-pick" onClick={() => choose(p)}>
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
    </>
  );
  return inline ? (
    <section
      ref={root}
      className="search-dock"
      aria-label="Pesquisa fixa de Pokémon"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          setExpanded(false);
        }
      }}
    >
      {content}
    </section>
  ) : (
    <Modal
      title={`Adicionar Pokémon · posição ${String(slot + 1).padStart(2, '0')}`}
      onClose={onClose}
      wide
    >
      <div className="search-modal-content">{content}</div>
    </Modal>
  );
}
