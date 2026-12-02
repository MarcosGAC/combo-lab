import { TYPES } from '../domain/elements';
import type { Element, Pokemon, Team, TeamSlot } from '../domain/types';
import { artwork } from '../services/pokeapi';
import { canEquip } from '../domain/tm';
export const emptySlot = (i: number): TeamSlot => ({
  key: `slot-${i}`,
  pokemon: null,
  ability: null,
  pokemonLocked: false,
  abilityLocked: false,
});
export const emptyTeam = (): Team => Array.from({ length: 6 }, (_, i) => emptySlot(i));
const seeds: [number, string, Element[], Element][] = [
  [9, 'blastoise', ['water'], 'water'],
  [25, 'pikachu', ['electric'], 'electric'],
  [376, 'metagross', ['steel', 'psychic'], 'steel'],
  [445, 'garchomp', ['dragon', 'ground'], 'ground'],
  [248, 'tyranitar', ['rock', 'dark'], 'rock'],
  [143, 'snorlax', ['normal'], 'normal'],
];
export function exampleTeam(): Team {
  return seeds.map(([id, name, types, ability], i) => ({
    ...emptySlot(i),
    ability,
    pokemon: {
      id,
      name,
      types,
      image: artwork(id),
      sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
      species: name,
    },
  }));
}
const STORAGE = 'combo-lab-team-v1';
export function validTeam(value: unknown): value is Team {
  if (!Array.isArray(value) || value.length !== 6) return false;
  const keys = new Set();
  return value.every((s) => {
    if (!s || typeof s.key !== 'string' || keys.has(s.key)) return false;
    keys.add(s.key);
    if (
      typeof s.pokemonLocked !== 'boolean' ||
      typeof s.abilityLocked !== 'boolean' ||
      (s.ability !== null && !TYPES.includes(s.ability))
    )
      return false;
    const p = s.pokemon as Pokemon | null;
    if (p?.form !== undefined && (typeof p.form !== 'string' || !/^[a-z0-9-]+$/.test(p.form)))
      return false;
    return (
      p === null ||
      !!(
        Number.isInteger(p.id) &&
        p.id > 0 &&
        p.id < 100000 &&
        typeof p.name === 'string' &&
        typeof p.species === 'string' &&
        Array.isArray(p.types) &&
        p.types.length > 0 &&
        p.types.length <= 2 &&
        p.types.every((t) => TYPES.includes(t)) &&
        typeof p.image === 'string' &&
        (!p.image ||
          /^https:\/\/(raw\.githubusercontent\.com|assets\.pokemon\.com)\//.test(p.image)) &&
        typeof p.sprite === 'string' &&
        (!p.sprite || /^https:\/\/raw\.githubusercontent\.com\//.test(p.sprite))
      )
    );
  });
}
export function readTeam(): { team: Team; error?: string } {
  const restore = (team: Team) => {
    const normalized = normalizeTeam(team);
    return {
      team: normalized,
      ...(normalized.some((s, i) => s !== team[i])
        ? { error: 'TMs AOE antigas foram ajustadas aos tipos naturais dos Pokémon.' }
        : {}),
    };
  };
  const shared = new URLSearchParams(location.search).get('team');
  try {
    if (shared) {
      const data = JSON.parse(decodeURIComponent(escape(atob(shared))));
      if (!validTeam(data)) throw new Error();
      return restore(data);
    }
    const saved = localStorage.getItem(STORAGE);
    if (saved) {
      const data = JSON.parse(saved);
      if (validTeam(data)) return restore(data);
    }
  } catch {
    return {
      team: exampleTeam(),
      error: shared
        ? 'O link da composição é inválido. Carregamos a equipe de exemplo.'
        : 'Não foi possível restaurar a equipe salva.',
    };
  }
  return { team: exampleTeam() };
}
export function normalizeTeam(team: Team): Team {
  return team.map((slot) =>
    slot.pokemon && slot.ability && !canEquip(slot.pokemon, slot.ability)
      ? { ...slot, ability: slot.pokemon.types[0] ?? null, abilityLocked: false }
      : slot,
  );
}
export function saveTeam(team: Team) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(team));
    return true;
  } catch {
    return false;
  }
}
export function shareURL(team: Team) {
  const url = new URL(location.href);
  url.searchParams.set('team', btoa(unescape(encodeURIComponent(JSON.stringify(team)))));
  return url.toString();
}
export const pokemonName = (name: string) =>
  name
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' ');
