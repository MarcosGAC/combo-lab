import { useEffect, useRef, useState } from 'react';
import {
  Zap,
  Share2,
  Trash2,
  WandSparkles,
  Plus,
  ChevronDown,
  Check,
  X,
  Link2,
  CircleHelp,
  RotateCcw,
  LoaderCircle,
  ShieldCheck,
  Crosshair,
  Repeat2,
} from 'lucide-react';
import type { Element, Plan, Pokemon, Team, TeamSlot } from './domain/types';
import { analyze } from './domain/solver';
import { organizeForSynergy } from './domain/order';
import { canEquip, canReplace } from './domain/tm';
import { ELEMENTS } from './domain/elements';
import { getByType, getPokemon } from './services/pokeapi';
import { emptyTeam, exampleTeam, readTeam, saveTeam, shareURL } from './utils/team';
import { useAnalysis } from './hooks/useAnalysis';
import { TeamEditor } from './components/TeamEditor';
import { CycleView } from './components/CycleView';
import { Recommendations } from './components/Recommendations';
import { PokemonSearch } from './components/PokemonSearch';
import { PokemonPlacement } from './components/PokemonPlacement';
import { PokemonVariants } from './components/PokemonVariants';
import { PlanModal } from './components/PlanModal';
import { Modal } from './components/Modal';
import { Guide, ReactionsReference } from './components/Reference';
const initial = readTeam();
export default function App() {
  const [team, setTeam] = useState<Team>(initial.team);
  const [selected, setSelected] = useState(0);
  const [tab, setTab] = useState<'builder' | 'reactions' | 'guide'>('builder');
  const [search, setSearch] = useState<number | null>(null);
  const [foundPokemon, setFoundPokemon] = useState<Pokemon | null>(null);
  const [variantIndex, setVariantIndex] = useState<number | null>(null);
  const [plansOpen, setPlansOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [notice, setNotice] = useState(initial.error ?? '');
  const [persisted, setPersisted] = useState(true);
  const [copied, setCopied] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const lastTeam = useRef(team);
  lastTeam.current = team;
  const { data, busy, error } = useAnalysis(team, selected);
  const info = analyze(team);
  useEffect(() => {
    setPersisted(saveTeam(team));
    setSavedFlash(true);
    const timer = setTimeout(() => setSavedFlash(false), 1000);
    return () => clearTimeout(timer);
  }, [team]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 5500);
    return () => clearTimeout(timer);
  }, [notice]);
  function update(index: number, patch: Partial<TeamSlot>) {
    const next = { ...team[index], ...patch };
    if (next.pokemon && next.ability && !canEquip(next.pokemon, next.ability)) {
      setNotice('A TM AOE precisa ser de um dos tipos naturais do Pokémon.');
      return;
    }
    setTeam((current) => current.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }
  function move(from: number, to: number) {
    setTeam((current) => {
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setSelected(to);
  }
  function organize() {
    const selectedKey = team[selected].key;
    const result = organizeForSynergy(team);
    if (result.changed) {
      setTeam(result.team);
      setSelected(result.team.findIndex((slot) => slot.key === selectedKey));
    }
    const filled = team.filter((slot) => slot.pokemon).length;
    setNotice(
      result.closed
        ? result.changed
          ? `Equipe organizada: ${result.before}/6 → 6/6. Ciclo perfeito sem alterar Pokémon ou TMs AOE!`
          : 'A equipe já está em uma ordem com ciclo perfeito: 6/6.'
        : `${result.changed ? 'Melhor ordem aplicada' : 'Esta já é uma das melhores ordens'}: ${result.active}/6 combos.${filled === 6 ? ' Não existe ciclo fechado apenas reordenando estas TMs AOE.' : ` A equipe ainda tem ${6 - filled} espaço(s) vazio(s).`}`,
    );
  }
  function pick(pokemon: Pokemon, type?: Element, target = selected) {
    const slot = team[target];
    if (!canReplace(slot, pokemon)) {
      setNotice('Desbloqueie o Pokémon ou a TM AOE incompatível antes de substituir.');
      return;
    }
    if (type && !canEquip(pokemon, type)) {
      setNotice('A TM AOE precisa ser de um dos tipos naturais do Pokémon.');
      return;
    }
    update(target, {
      pokemon,
      ability: slot.abilityLocked ? slot.ability : (type ?? pokemon.types[0] ?? slot.ability),
    });
    setSelected(target);
    setSearch(null);
    setFoundPokemon(null);
    setNotice(
      `${pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)} adicionado à posição ${target + 1}.`,
    );
  }
  function remove(index: number) {
    const slot = team[index];
    if (slot.pokemonLocked || slot.abilityLocked) {
      setNotice('Desbloqueie o Pokémon e a TM AOE antes de remover este espaço.');
      return;
    }
    update(index, { pokemon: null, ability: null, pokemonLocked: false, abilityLocked: false });
    setSelected(index);
  }
  function chooseVariant(pokemon: Pokemon) {
    if (variantIndex === null) return;
    const slot = team[variantIndex];
    if (!canReplace(slot, pokemon)) {
      setNotice('Desbloqueie o Pokémon ou a TM AOE incompatível antes de alterar a forma.');
      return;
    }
    const ability = canEquip(pokemon, slot.ability) ? slot.ability : pokemon.types[0];
    update(variantIndex, { pokemon, ability });
    setSelected(variantIndex);
  }
  function loadExample() {
    if (team.some((s) => s.pokemonLocked || s.abilityLocked)) {
      setNotice('Desbloqueie os espaços antes de carregar outra equipe.');
      return;
    }
    setTeam(exampleTeam());
    setSelected(0);
    setTab('builder');
    setNotice('Equipe de exemplo carregada. Seis reações conectadas.');
  }
  async function applyPlan(plan: Plan) {
    const snapshot = team;
    const used = new Set(team.flatMap((s) => (s.pokemon ? [s.pokemon.id] : [])));
    const filled: Team = [];
    for (const slot of plan.slots) {
      if (slot.pokemon) {
        filled.push(slot);
        continue;
      }
      const names = await getByType(slot.ability!);
      let candidate: Pokemon | null = null;
      for (const name of names) {
        const p = await getPokemon(name);
        if (!used.has(p.id)) {
          candidate = p;
          used.add(p.id);
          break;
        }
      }
      if (!candidate)
        throw new Error(
          `Não foi possível encontrar um Pokémon de ${ELEMENTS[slot.ability!].label}.`,
        );
      filled.push({ ...slot, pokemon: candidate });
    }
    if (lastTeam.current !== snapshot)
      throw new Error('A equipe foi alterada durante a busca. Reabra o otimizador.');
    if (!analyze(filled).closed) throw new Error('A composição não passou na validação final.');
    setTeam(filled);
    setSelected(0);
    setPlansOpen(false);
    setNotice('Composição aplicada. Ciclo fechado com 6/6 combos!');
  }
  return (
    <>
      <header className="app-header">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setTab('builder');
          }}
          aria-label="Combo Lab, início"
        >
          <span className="brand-icon">
            <Zap size={22} fill="currentColor" />
          </span>
          <span>
            COMBO<span className="brand-light">LAB</span>
            <small>POKÉMON TEAM BUILDER</small>
          </span>
        </a>
        <nav aria-label="Navegação principal">
          <button className={tab === 'builder' ? 'active' : ''} onClick={() => setTab('builder')}>
            Montador <span className="nav-count">6</span>
          </button>
          <button
            className={tab === 'reactions' ? 'active' : ''}
            onClick={() => setTab('reactions')}
          >
            Catálogo de reações
          </button>
          <button className={tab === 'guide' ? 'active' : ''} onClick={() => setTab('guide')}>
            Como funciona
          </button>
        </nav>
        <div className="header-right">
          <span className="version-tag">LAB / 01</span>
          <button
            className="help-button"
            aria-label="Ajuda sobre combos"
            onClick={() => setTab('guide')}
          >
            <CircleHelp size={19} />
          </button>
        </div>
      </header>
      <main>
        {tab === 'builder' ? (
          <>
            <div className="workspace-heading">
              <div className="breadcrumb">
                PLANEJADOR DE COMPOSIÇÕES <span>/</span> SEU LABORATÓRIO
              </div>
              <div className="hero-row">
                <div>
                  <h1>
                    Sua equipe. <span>Uma reação em cadeia.</span>
                  </h1>
                  <p>Conecte habilidades, encontre sinergias e construa o ciclo perfeito.</p>
                </div>
                <button className="button subtle example-button" onClick={loadExample}>
                  <RotateCcw size={15} />
                  Equipe de exemplo
                </button>
              </div>
            </div>
            <PokemonSearch inline onPick={setFoundPokemon} />
            <div className="workspace-toolbar">
              <div className="team-name">
                <span className="team-name-icon">
                  <Crosshair size={17} />
                </span>
                <strong>Minha composição</strong>
                <span className="toolbar-separator" />
                <span className="saved-label">
                  {persisted ? (
                    <>
                      <Check size={12} />
                      {savedFlash ? 'Salvando alterações' : 'Salvo neste navegador'}
                    </>
                  ) : (
                    'Sem acesso ao armazenamento'
                  )}
                </span>
              </div>
              <div className="toolbar-actions">
                <button className="text-button" onClick={() => setClearOpen(true)}>
                  <Trash2 size={14} />
                  <span>Limpar</span>
                </button>
                <button
                  className="button subtle share-button"
                  onClick={() => {
                    setShareOpen(true);
                    setCopied(false);
                  }}
                >
                  <Share2 size={14} />
                  Compartilhar
                </button>
              </div>
            </div>
            <div className="workspace-grid">
              <TeamEditor
                team={team}
                selected={selected}
                onSelect={setSelected}
                onChange={update}
                onSearch={(i) => {
                  setSelected(i);
                  setSearch(i);
                }}
                onMove={move}
                onVariants={setVariantIndex}
              />
              <div className="center-column">
                <CycleView
                  team={team}
                  selected={selected}
                  onSelect={setSelected}
                  onSearch={setSearch}
                  onChange={update}
                  onRemove={remove}
                  onVariants={setVariantIndex}
                  onOrganize={organize}
                />
                <div className="analysis-strip">
                  <div>
                    <span>
                      <Zap size={14} /> COMBOS ATIVOS
                    </span>
                    <strong className="green">
                      {info.active}
                      <small>/6</small>
                    </strong>
                  </div>
                  <div>
                    <span>
                      <ShieldCheck size={14} /> COMPATIBILIDADE
                    </span>
                    <strong>
                      {info.percent}
                      <small>%</small>
                    </strong>
                  </div>
                  <div>
                    <span>
                      <Repeat2 size={14} /> AJUSTES MÍNIMOS
                    </span>
                    <strong>
                      {busy ? (
                        <LoaderCircle size={21} className="spin" />
                      ) : data ? (
                        Math.min(
                          data.withNormal.minimumChanges ?? Infinity,
                          data.withoutNormal.minimumChanges ?? Infinity,
                        ) === Infinity ? (
                          '—'
                        ) : (
                          Math.min(
                            data.withNormal.minimumChanges ?? Infinity,
                            data.withoutNormal.minimumChanges ?? Infinity,
                          )
                        )
                      ) : (
                        '—'
                      )}
                      <small>habilidades</small>
                    </strong>
                  </div>
                </div>
                <div className="main-actions">
                  <button
                    className="button primary"
                    onClick={() => setPlansOpen(true)}
                    disabled={busy || !!error}
                  >
                    <WandSparkles size={17} />
                    {busy ? 'Analisando equipe…' : 'Otimizar equipe'}
                  </button>
                  <button
                    className="button subtle"
                    onClick={() => setPlansOpen(true)}
                    disabled={busy || !!error}
                  >
                    <Repeat2 size={16} />
                    Completar ciclo
                  </button>
                  <button
                    className="button subtle"
                    onClick={() => {
                      const index = team.findIndex((s) => !s.pokemon);
                      const target = index < 0 ? selected : index;
                      setSelected(target);
                      if (team[target].pokemonLocked)
                        setNotice('Desbloqueie este Pokémon para substituí-lo.');
                      else
                        document.querySelector('.recommendation-panel')?.scrollIntoView({
                          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                            ? 'auto'
                            : 'smooth',
                          block: 'start',
                        });
                    }}
                  >
                    <Plus size={16} />
                    Sugerir Pokémon
                  </button>
                </div>
                {error && (
                  <p className="error-message" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <Recommendations
                team={team}
                target={selected}
                data={data}
                busy={busy}
                onSearch={() => setSearch(selected)}
                onPick={(p, t) => pick(p, t)}
                onAbility={(type) => {
                  if (!team[selected].abilityLocked && canEquip(team[selected].pokemon, type))
                    update(selected, { ability: type });
                }}
                onOptimize={() => setPlansOpen(true)}
              />
            </div>
            <div className="workspace-note">
              <ShieldCheck size={14} />
              <p>
                <strong>Planejamento, com contexto.</strong> 6/6 representa compatibilidade teórica
                das habilidades. Duração de marcas e cooldowns não são simulados.
              </p>
              <button className="text-button" onClick={() => setTab('guide')}>
                Entenda as regras <ChevronDown size={13} />
              </button>
            </div>
          </>
        ) : tab === 'reactions' ? (
          <ReactionsReference />
        ) : (
          <Guide onExample={loadExample} />
        )}
      </main>
      <footer>
        <span>
          <Zap size={12} /> COMBO LAB <span className="footer-divider">/</span> FEITO PARA PENSAR NO
          PRÓXIMO COMBO.
        </span>
        <span>
          Dados por{' '}
          <a href="https://pokeapi.co/" target="_blank" rel="noreferrer">
            PokéAPI
          </a>{' '}
          <span className="footer-divider">·</span> Projeto de fã, sem afiliação à Nintendo.
        </span>
      </footer>
      {search !== null && (
        <PokemonSearch
          slot={search}
          onClose={() => setSearch(null)}
          onPick={(p) => pick(p, undefined, search)}
        />
      )}
      {foundPokemon && (
        <PokemonPlacement
          pokemon={foundPokemon}
          team={team}
          preferred={selected}
          onClose={() => setFoundPokemon(null)}
          onConfirm={(target, type) => pick(foundPokemon, type, target)}
        />
      )}
      {plansOpen && (
        <PlanModal
          data={data}
          busy={busy}
          team={team}
          onClose={() => setPlansOpen(false)}
          onApply={applyPlan}
          onIndividual={(key, type) => {
            setTeam((current) =>
              current.map((s) =>
                s.key === key && !s.abilityLocked && canEquip(s.pokemon, type)
                  ? { ...s, ability: type }
                  : s,
              ),
            );
            setNotice('Habilidade aplicada. Recalculando as composições.');
          }}
        />
      )}
      {variantIndex !== null && team[variantIndex].pokemon && (
        <PokemonVariants
          slot={team[variantIndex]}
          onClose={() => setVariantIndex(null)}
          onChoose={chooseVariant}
        />
      )}
      {clearOpen && (
        <Modal title="Limpar a composição?" onClose={() => setClearOpen(false)}>
          <div className="simple-modal">
            <p>
              Os espaços desbloqueados serão esvaziados. Pokémon ou habilidades bloqueados serão
              preservados.
            </p>
            <div className="modal-actions">
              <button className="button subtle" onClick={() => setClearOpen(false)}>
                Cancelar
              </button>
              <button
                className="button danger"
                onClick={() => {
                  setTeam((current) =>
                    current.map((s, i) =>
                      s.pokemonLocked || s.abilityLocked ? s : { ...emptyTeam()[i], key: s.key },
                    ),
                  );
                  setClearOpen(false);
                  setSelected(0);
                }}
              >
                Limpar equipe
              </button>
            </div>
          </div>
        </Modal>
      )}
      {shareOpen && (
        <Modal title="Compartilhar composição" onClose={() => setShareOpen(false)}>
          <div className="simple-modal">
            <div className="share-icon">
              <Link2 size={25} />
            </div>
            <p>
              O link contém os seis espaços, habilidades, ordem e bloqueios. Quem abrir poderá
              editar a própria cópia.
            </p>
            <input
              className="share-input"
              aria-label="Link da composição"
              value={shareURL(team)}
              readOnly
              onFocus={(e) => e.target.select()}
            />
            <button
              className="button primary full"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareURL(team));
                  setCopied(true);
                } catch {
                  setNotice('Selecione o link e copie com Ctrl+C.');
                }
              }}
            >
              {copied ? <Check size={16} /> : <Share2 size={16} />}{' '}
              {copied ? 'Link copiado!' : 'Copiar link da composição'}
            </button>
            <small className="muted">O link é independente do salvamento local.</small>
          </div>
        </Modal>
      )}
      {notice && (
        <div className="toast" role="status">
          <Check size={17} />
          <span>{notice}</span>
          <button aria-label="Dispensar aviso" onClick={() => setNotice('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}
