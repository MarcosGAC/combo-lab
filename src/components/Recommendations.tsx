import { useEffect, useState } from 'react';
import {
  Sparkles,
  CircleCheck,
  Plus,
  RefreshCw,
  LoaderCircle,
  ShieldCheck,
  Search,
  LockKeyhole,
} from 'lucide-react';
import type { Element, Pokemon, Team } from '../domain/types';
import type { AnalysisData } from '../hooks/useAnalysis';
import { ELEMENTS } from '../domain/elements';
import { getCachedRecommendations, recommend } from '../services/pokeapi';
import { pokemonName } from '../utils/team';
import { PokemonImage } from './PokemonImage';
import { canEquip } from '../domain/tm';
export function Recommendations({
  team,
  target,
  data,
  busy,
  onSearch,
  onPick,
  onAbility,
  onOptimize,
}: {
  team: Team;
  target: number;
  data: AnalysisData | null;
  busy: boolean;
  onSearch: () => void;
  onPick: (p: Pokemon, type: Element) => void;
  onAbility: (type: Element) => void;
  onOptimize: () => void;
}) {
  const [type, setType] = useState<Element>('electric');
  const [pokemon, setPokemon] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [retry, setRetry] = useState(0);
  const suggestions = data?.suggestions ?? [];
  useEffect(() => {
    if (suggestions.length) {
      setType(
        (
          suggestions.find((s) => s.type === team[target].ability && !s.locked) ??
          suggestions.find((s) => s.closes && !s.locked) ??
          suggestions[0]
        ).type,
      );
      setOffset(0);
    }
  }, [data, team, target]);
  useEffect(() => {
    const cached = getCachedRecommendations(type, offset);
    if (cached) {
      setPokemon(cached.pokemon);
      setMore(cached.hasMore);
      setError('');
      setLoading(false);
      return;
    }
    let canceled = false;
    setLoading(true);
    setError('');
    recommend(type, offset)
      .then((d) => {
        if (!canceled) {
          setPokemon(d.pokemon);
          setMore(d.hasMore);
        }
      })
      .catch(() => {
        if (!canceled) {
          setError('Não foi possível consultar a PokéAPI.');
          setPokemon([]);
        }
      })
      .finally(() => {
        if (!canceled) setLoading(false);
      });
    return () => {
      canceled = true;
    };
  }, [type, offset, retry]);
  const minimum = data
    ? Math.min(
        data.withNormal.minimumChanges ?? Infinity,
        data.withoutNormal.minimumChanges ?? Infinity,
      )
    : null;
  const slot = team[target];
  return (
    <aside className="panel recommendation-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">PRÓXIMA JOGADA</span>
          <h2>
            <Sparkles size={18} className="amber" /> Assistente de sinergia
          </h2>
        </div>
      </div>
      <div className="recommendation-body">
        <div className="recommendation-context">
          <span className="target-index">{String(target + 1).padStart(2, '0')}</span>
          <div>
            <strong>
              {slot.pokemon ? `Revisar ${pokemonName(slot.pokemon.name)}` : 'Complete este espaço'}
            </strong>
            <p>Recomendações para a posição {target + 1}</p>
          </div>
        </div>
        <div className="suggestion-label">
          <span>TIPOS DE TM AOE COMPATÍVEIS</span>
          {busy && <LoaderCircle size={13} className="spin" />}
        </div>
        <div className={`type-suggestions ${busy ? 'is-busy' : ''}`}>
          {suggestions.map((s) => (
            <button
              key={s.type}
              className={`${s.type === type ? 'active' : ''} ${s.closes ? 'closes' : ''}`}
              style={{ '--element-color': ELEMENTS[s.type].color } as React.CSSProperties}
              disabled={s.locked || busy}
              onClick={() => {
                setType(s.type);
                setOffset(0);
              }}
              title={
                s.locked
                  ? 'Habilidade bloqueada'
                  : s.closes
                    ? 'Permite fechar um ciclo de seis preservando as outras habilidades (pode reordenar)'
                    : 'Continua a sequência; outras habilidades precisam mudar para fechar'
              }
            >
              <span>{ELEMENTS[s.type].icon}</span>
              {ELEMENTS[s.type].label}
              {s.closes ? <CircleCheck size={12} /> : s.locked ? <LockKeyhole size={12} /> : null}
            </button>
          ))}
        </div>
        <p className="suggestion-key">
          <CircleCheck size={12} />
          <span>
            Pode fechar o ciclo preservando as outras habilidades. Tipos não naturais exigem
            substituir o Pokémon.
          </span>
        </p>
        {!busy && suggestions.every((s) => !s.closes) && (
          <p className="amber-note">
            Esses tipos continuam a sequência. Para fechar seis combos, revise outras habilidades ou
            a ordem.
          </p>
        )}
        <div className="recommended-heading">
          <h3>Pokémon de {ELEMENTS[type].label}</h3>
          {slot.abilityLocked && slot.ability !== type ? (
            <span className="muted">Habilidade bloqueada</span>
          ) : (
            <button
              className="text-button"
              onClick={() => onAbility(type)}
              disabled={busy || !canEquip(slot.pokemon, type)}
              title={
                canEquip(slot.pokemon, type)
                  ? 'Equipar TM AOE'
                  : 'Escolha um Pokémon deste tipo para substituir o atual'
              }
            >
              Usar TM AOE
            </button>
          )}
        </div>
        <p className="muted recommendation-hint">
          {canEquip(slot.pokemon, type)
            ? 'TM AOE compatível com os tipos naturais.'
            : 'Substitua o Pokémon atual por um deste tipo para usar esta TM AOE.'}
        </p>
        {loading ? (
          <div className="loading-state small-loading">
            <LoaderCircle className="spin" size={20} />
            Buscando Pokémon…
          </div>
        ) : error ? (
          <div className="error-message compact-error">
            {error}
            <button onClick={() => setRetry((n) => n + 1)}>Tentar novamente</button>
          </div>
        ) : (
          <div className="recommended-grid">
            {pokemon.map((p) => (
              <button
                key={p.id}
                className="recommended-pokemon"
                onClick={() => onPick(p, type)}
                disabled={slot.pokemonLocked || (slot.abilityLocked && slot.ability !== type)}
                title={`Adicionar ${pokemonName(p.name)} à posição ${target + 1}`}
              >
                <span className="mini-plus">
                  <Plus size={11} />
                </span>
                <PokemonImage pokemon={p} />
                <strong>{pokemonName(p.name)}</strong>
                <span>{p.types.map((t) => ELEMENTS[t].label).join(' / ')}</span>
              </button>
            ))}
          </div>
        )}
        <div className="recommendation-actions">
          <button
            className="text-button"
            onClick={() => setOffset(more ? offset + 12 : 0)}
            disabled={loading || !!error}
          >
            <RefreshCw size={13} />
            {more ? 'Outras sugestões' : 'Voltar ao início'}
          </button>
          <button className="text-button" onClick={onSearch} disabled={slot.pokemonLocked}>
            <Search size={13} />
            Buscar qualquer um
          </button>
        </div>
        <div className="optimization-hint">
          <div>
            <ShieldCheck size={18} />
            <strong>
              {busy
                ? 'Analisando possibilidades…'
                : minimum === 0
                  ? 'Sua equipe tem potencial'
                  : minimum === Infinity
                    ? 'Sem ciclo com os Pokémon atuais'
                    : `${minimum} ${minimum === 1 ? 'alteração' : 'alterações'} para fechar o ciclo`}
            </strong>
          </div>
          <p>
            {busy
              ? 'Validando o grafo de reações.'
              : minimum === 0
                ? 'Há uma composição válida mantendo suas habilidades atuais.'
                : minimum === Infinity
                  ? 'Troque um Pokémon ou revise os bloqueios para explorar alternativas.'
                  : 'Veja a menor mudança necessária, a melhor ordem e alternativas com ou sem Normal.'}
          </p>
          <button className="button subtle full" onClick={onOptimize} disabled={busy}>
            Ver composições possíveis
          </button>
        </div>
        <p className="api-notice">
          A TM AOE é limitada aos tipos naturais informados pela PokéAPI para o Pokémon ou forma
          selecionada.
        </p>
      </div>
    </aside>
  );
}
