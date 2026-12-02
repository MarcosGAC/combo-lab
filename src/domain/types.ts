export type Element =
  | 'fire'
  | 'water'
  | 'grass'
  | 'electric'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy'
  | 'normal';
export interface Pokemon {
  id: number;
  name: string;
  types: Element[];
  image: string;
  sprite: string;
  species: string;
  form?: string;
}
export interface TeamSlot {
  key: string;
  pokemon: Pokemon | null;
  ability: Element | null;
  pokemonLocked: boolean;
  abilityLocked: boolean;
}
export type Team = TeamSlot[];
export interface Plan {
  slots: Team;
  changes: number;
  hasNormal: boolean;
  signature: string;
}
export interface SolveResult {
  plans: Plan[];
  minimumChanges: number | null;
}
