import { TYPES } from '../domain/elements';
import type { Element, Pokemon } from '../domain/types';
const BASE = 'https://pokeapi.co/api/v2/';
const pending = new Map<string, Promise<unknown>>();
const memory = new Map<string, unknown>();
class HttpError extends Error {
  constructor(public status: number) {
    super(
      status === 404 ? 'Pokémon não encontrado.' : 'A PokéAPI está indisponível. Tente novamente.',
    );
  }
}
export async function api<T>(path: string): Promise<T> {
  if (memory.has(path)) return memory.get(path) as T;
  if (pending.has(path)) return pending.get(path) as Promise<T>;
  const request = (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(BASE + path, { signal: controller.signal });
        if (!response.ok) throw new HttpError(response.status);
        const data = (await response.json()) as T;
        memory.set(path, data);
        return data;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError')
          throw new Error('A PokéAPI demorou para responder. Tente novamente.');
        if (
          attempt === 1 ||
          (error instanceof HttpError && error.status < 500 && error.status !== 429)
        )
          throw error;
      } finally {
        clearTimeout(timeout);
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error('Não foi possível consultar a PokéAPI.');
  })().finally(() => pending.delete(path));
  pending.set(path, request);
  return request;
}
interface Resource {
  name: string;
  url: string;
}
interface SpeciesData {
  evolution_chain: Resource | null;
  varieties: { is_default: boolean; pokemon: Resource }[];
}
interface EvolutionNode {
  species: Resource;
  evolves_to: EvolutionNode[];
}
export interface EvolutionMember {
  pokemon: Pokemon;
  depth: number;
  parent: string | null;
}
const getSpecies = (species: string) => api<SpeciesData>(`pokemon-species/${species}`);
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
  const data = await getSpecies(species);
  return data.varieties.map((v) => v.pokemon.name);
}
export async function getDefaultPokemon(species: string): Promise<Pokemon> {
  const data = await getSpecies(species);
  const resource = data.varieties.find((v) => v.is_default)?.pokemon ?? data.varieties[0]?.pokemon;
  if (!resource) throw new Error('Forma normal não encontrada na PokéAPI.');
  return getPokemon(resource.name);
}
export async function getEvolutionFamily(species: string): Promise<EvolutionMember[]> {
  const data = await getSpecies(species);
  if (!data.evolution_chain)
    return [{ pokemon: await getDefaultPokemon(species), depth: 0, parent: null }];
  const chainId = data.evolution_chain.url.split('/').filter(Boolean).pop();
  const chain = await api<{ chain: EvolutionNode }>(`evolution-chain/${chainId}`);
  const members: { species: string; depth: number; parent: string | null }[] = [];
  const walk = (node: EvolutionNode, depth: number, parent: string | null) => {
    members.push({ species: node.species.name, depth, parent });
    node.evolves_to.forEach((child) => walk(child, depth + 1, node.species.name));
  };
  walk(chain.chain, 0, null);
  return Promise.all(
    members
      .sort((a, b) => a.depth - b.depth)
      .map(async (member) => ({
        pokemon: await getDefaultPokemon(member.species),
        depth: member.depth,
        parent: member.parent,
      })),
  );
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
interface RecommendationPage {
  pokemon: Pokemon[];
  hasMore: boolean;
}
const recommendationPages = new Map<string, RecommendationPage>();
const recommendationKey = (type: Element, offset: number, excluded: number[]) =>
  `${type}:${offset}:${[...excluded].sort((a, b) => a - b).join(',')}`;
export const getCachedRecommendations = (type: Element, offset = 0, excluded: number[] = []) =>
  recommendationPages.get(recommendationKey(type, offset, excluded));
export async function recommend(
  type: Element,
  offset = 0,
  excluded: number[] = [],
): Promise<RecommendationPage> {
  const cached = getCachedRecommendations(type, offset, excluded);
  if (cached) return cached;
  const names = await getByType(type);
  const candidates = names.slice(offset, offset + 12);
  const hydrated: Pokemon[] = [];
  let failure: unknown;
  for (let start = 0; start < candidates.length && hydrated.length < 6; start += 6) {
    const results = await Promise.allSettled(candidates.slice(start, start + 6).map(getPokemon));
    for (const result of results) {
      if (result.status === 'fulfilled') {
        if (!excluded.includes(result.value.id)) hydrated.push(result.value);
      } else failure = result.reason;
    }
  }
  if (!hydrated.length && failure) throw failure;
  const page = {
    pokemon: hydrated.slice(0, 6),
    hasMore: offset + 12 < names.length,
  };
  if (page.pokemon.length >= 6 || (!failure && candidates.length > 0))
    recommendationPages.set(recommendationKey(type, offset, excluded), page);
  return page;
}
export const artwork = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
