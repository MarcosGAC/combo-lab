import type { Element, Pokemon, TeamSlot } from './types';

export const canEquip = (pokemon: Pokemon | null, type: Element | null): boolean =>
  !!type && (!pokemon || pokemon.types.includes(type));
export const canReplace = (slot: TeamSlot, pokemon: Pokemon): boolean =>
  !slot.pokemonLocked && (!slot.abilityLocked || !slot.ability || canEquip(pokemon, slot.ability));
