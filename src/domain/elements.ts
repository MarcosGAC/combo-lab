import type { Element } from './types';
type ElementInfo = {
  label: string;
  icon: string;
  color: string;
  reactions: Partial<Record<Element, string>>;
};
export const ELEMENTS: Record<Element, ElementInfo> = {
  fire: {
    label: 'Fogo',
    icon: '🔥',
    color: '#f48b55',
    reactions: { flying: 'Firestorm', ground: 'Magma Rift', water: 'Steam Blast' },
  },
  water: {
    label: 'Água',
    icon: '💧',
    color: '#67adf5',
    reactions: { electric: 'Conduction', ice: 'Deep Freeze', grass: 'Torrent Bloom' },
  },
  grass: {
    label: 'Planta',
    icon: '🌿',
    color: '#83c66f',
    reactions: { fire: 'Wildfire', bug: 'Hive Feast', poison: 'Rot Spores' },
  },
  electric: {
    label: 'Elétrico',
    icon: 'ϟ',
    color: '#f2ce58',
    reactions: { water: 'Short Circuit', psychic: 'Neural Overload', steel: 'Railgun' },
  },
  ice: {
    label: 'Gelo',
    icon: '❄',
    color: '#8bdad7',
    reactions: { rock: 'Shatter', fighting: 'Ice Break', fire: 'Thermal Shock' },
  },
  fighting: {
    label: 'Lutador',
    icon: '✊',
    color: '#e08873',
    reactions: { psychic: 'Psycho Throw', dark: 'Cheap Shot', ghost: 'Possession' },
  },
  poison: {
    label: 'Veneno',
    icon: '☠',
    color: '#bc8bce',
    reactions: { fire: 'Gas Explosion', flying: 'Toxic Gale', bug: 'Venom Brood' },
  },
  ground: {
    label: 'Terra',
    icon: '◈',
    color: '#d8ab74',
    reactions: { water: 'Quagmire', rock: 'Cave-in', grass: 'Deep Roots' },
  },
  flying: {
    label: 'Voador',
    icon: '羽',
    color: '#b4b5ed',
    reactions: { ice: 'Blizzard', ground: 'Earthslam', dragon: 'Sky Dive' },
  },
  psychic: {
    label: 'Psíquico',
    icon: '✧',
    color: '#ec89ae',
    reactions: { ghost: 'Nightmare', dark: 'Shattered Mind', steel: 'Guided Blades' },
  },
  bug: {
    label: 'Inseto',
    icon: '🐛',
    color: '#b6c965',
    reactions: { flying: 'Swarm Gale', dark: 'Devour', ghost: 'Soul Moths' },
  },
  rock: {
    label: 'Pedra',
    icon: '◆',
    color: '#c7b58a',
    reactions: { fighting: 'Rubble Smash', steel: 'Grindstone', psychic: 'Stone Storm' },
  },
  ghost: {
    label: 'Fantasma',
    icon: '👻',
    color: '#ae99dd',
    reactions: { fairy: 'Exorcism', poison: 'Grave Miasma', dragon: 'Spectral Wyrm' },
  },
  dragon: {
    label: 'Dragão',
    icon: '🐉',
    color: '#9c9eef',
    reactions: { electric: 'Thunder Wyrm', rock: 'Meteor Wyrm', fairy: 'Wyrmbane' },
  },
  dark: {
    label: 'Sombrio',
    icon: '☾',
    color: '#ae9d98',
    reactions: { fairy: 'Dawnbreak', fighting: 'Ambush', poison: 'Nightshade' },
  },
  steel: {
    label: 'Aço',
    icon: '⚙',
    color: '#9eBDC9',
    reactions: { electric: 'Magnet Storm', ground: 'Iron Fault', bug: 'Gnawing Swarm' },
  },
  fairy: {
    label: 'Fada',
    icon: '✦',
    color: '#e6a4d1',
    reactions: { ice: 'Diamond Dust', grass: 'Fairy Ring', dragon: 'Celestial Wyrm' },
  },
  normal: { label: 'Normal', icon: '●', color: '#bfc3c9', reactions: {} },
};
export const TYPES = Object.keys(ELEMENTS) as Element[];
export function reaction(from: Element | null, to: Element | null): string | null {
  if (!from || !to || from === to) return null;
  if (from === 'normal') return 'Echo';
  if (to === 'normal') return 'Reverb';
  return ELEMENTS[from].reactions[to] ?? null;
}
export const outgoing = (from: Element) => TYPES.filter((to) => reaction(from, to));
