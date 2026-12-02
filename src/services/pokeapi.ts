import { TYPES } from '../domain/elements';
import type { Element, Pokemon } from '../domain/types';
const BASE = 'https://pokeapi.co/api/v2/';
const pending = new Map<string, Promise<unknown>>();
const memory = new Map<string, unknown>();
export async function api<T>(path: string): Promise<T> {
  if (memory.has(path)) return memory.get(path) as T;
  if (pending.has(path)) return pending.get(path) as Promise<T>;
  const request = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(BASE + path, { signal: controller.signal });
      if (!response.ok)
        throw new Error(
          response.status === 404
            ? 'Pokémon não encontrado.'
            : 'A PokéAPI está indisponível. Tente novamente.',
        );
      const data = (await response.json()) as T;
      memory.set(path, data);
      return data;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        throw new Error('A PokéAPI demorou para responder. Tente novamente.');
      throw error;
    } finally {
      clearTimeout(timeout);
      pending.delete(path);
    }
  })();
  pending.set(path, request);
  return request;
}
interface Resource {
  name: string;
  url: string;
}
interface RawPokemon {
  id: number;
  name: string;
  types: { type: { name: Element } }[];
  sprites: { front_default: string; other: { 'official-artwork': { front_default: string } } };
  species: Resource;
  forms: Resource[];
}
interface RawForm {
  name: string;
  pokemon: Resource;
  types: { type: { name: Element } }[];
  sprites: { front_default: string | null };
}
export interface FormChoice {
  name: string;
  kind: 'pokemon' | 'form';
}
export async function getPokemon(id: string | number): Promise<Pokemon> {
  const p = await api<RawPokemon>(`pokemon/${id}`);
  return {
    id: p.id,
    name: p.name,
    types: p.types.map((t) => t.type.name).filter((t) => TYPES.includes(t)),
    image: p.sprites.other['official-artwork'].front_default || p.sprites.front_default || '',
    sprite: p.sprites.front_default || '',
    species: p.species.name,
  };
}
export const getIndex = () =>
  api<{ results: Resource[] }>('pokemon?limit=100000').then((d) =>
    d.results.map((p) => ({ ...p, id: Number(p.url.split('/').filter(Boolean).pop()) })),
  );
export const getByType = (type: Element) =>
  api<{ pokemon: { pokemon: Resource }[] }>(`type/${type}`).then((d) =>
    d.pokemon.map((p) => p.pokemon.name),
  );
export async function getVarieties(species: string) {
  const data = await api<{ varieties: { pokemon: Resource }[] }>(`pokemon-species/${species}`);
  return data.varieties.map((v) => v.pokemon.name);
}
export async function getAvailableForms(pokemon: Pokemon): Promise<FormChoice[]> {
  const resource = pokemon.form
    ? (await api<RawForm>(`pokemon-form/${pokemon.form}`)).pokemon.name
    : pokemon.name;
  const [varieties, raw] = await Promise.all([
    getVarieties(pokemon.species),
    api<RawPokemon>(`pokemon/${resource}`),
  ]);
  return [
    ...varieties.map((name) => ({ name, kind: 'pokemon' as const })),
    ...raw.forms
      .filter((f) => !varieties.includes(f.name))
      .map((f) => ({ name: f.name, kind: 'form' as const })),
  ];
}
export async function getPokemonForm(name: string): Promise<Pokemon> {
  const form = await api<RawForm>(`pokemon-form/${name}`);
  const pokemon = await getPokemon(form.pokemon.name);
  return {
    ...pokemon,
    name: form.name,
    form: form.name,
    image: form.sprites.front_default || pokemon.image,
    sprite: form.sprites.front_default || pokemon.sprite,
    types: form.types?.length
      ? form.types.map((t) => t.type.name).filter((t) => TYPES.includes(t))
      : pokemon.types,
  };
}
export async function recommend(type: Element, offset = 0, excluded: number[] = []) {
  const names = await getByType(type);
  const hydrated = await Promise.all(names.slice(offset, offset + 12).map(getPokemon));
  return {
    pokemon: hydrated.filter((p) => !excluded.includes(p.id)).slice(0, 6),
    hasMore: offset + 12 < names.length,
  };
}
export const artwork = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
