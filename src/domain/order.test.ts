import { describe, it, expect } from 'vitest';
import { organizeForSynergy } from './order';
import { analyze } from './solver';
import { emptyTeam, exampleTeam } from '../utils/team';
import type { Element, Team } from './types';
const screenshot = (): Team => {
  const data: [number, string, Element[], Element][] = [
    [92, 'gastly', ['ghost', 'poison'], 'ghost'],
    [10051, 'gardevoir-mega', ['psychic', 'fairy'], 'psychic'],
    [4, 'charmander', ['fire'], 'fire'],
    [7, 'squirtle', ['water'], 'water'],
    [1, 'bulbasaur', ['grass', 'poison'], 'poison'],
    [16, 'pidgey', ['normal', 'flying'], 'normal'],
  ];
  return exampleTeam().map((slot, i) => {
    const [id, name, types, ability] = data[i];
    return { ...slot, ability, pokemon: { ...slot.pokemon!, id, name, types } };
  });
};
describe('organizar por sinergia', () => {
  it('a equipe da imagem passa de 3/6 a 6/6 só mudando a ordem', () => {
    const team = screenshot(),
      result = organizeForSynergy(team);
    expect(result.before).toBe(3);
    expect(result.active).toBe(6);
    expect(result.closed).toBe(true);
    expect(analyze(result.team).closed).toBe(true);
    expect(analyze(team).active).toBe(3);
  });
  it('mantém Pokémon, formas, TMs e bloqueios presos ao mesmo integrante', () => {
    const team = screenshot();
    team[0].abilityLocked = true;
    team[1].pokemonLocked = true;
    const result = organizeForSynergy(team);
    expect(result.closed).toBe(true);
    expect(result.team.map((slot) => slot.key).sort()).toEqual(team.map((slot) => slot.key).sort());
    for (const slot of result.team)
      expect(slot).toBe(team.find((original) => original.key === slot.key));
  });
  it('não reorganiza uma equipe que já está em um ciclo perfeito', () => {
    const team = exampleTeam(),
      result = organizeForSynergy(team);
    expect(result.team).toBe(team);
    expect(result.changed).toBe(false);
    expect(result.active).toBe(6);
  });
  it('informa o máximo possível sem inventar um ciclo ou mudar habilidades', () => {
    const team = screenshot().map((slot) => ({
      ...slot,
      pokemon: { ...slot.pokemon!, types: ['fire'] as Element[] },
      ability: 'fire' as const,
    }));
    const result = organizeForSynergy(team);
    expect(result.active).toBe(0);
    expect(result.closed).toBe(false);
    expect(result.changed).toBe(false);
  });
  it('aproxima os integrantes compatíveis em uma equipe parcial sem preencher lacunas', () => {
    const team = emptyTeam(),
      members = screenshot();
    team[0] = members[0];
    team[2] = members[2];
    team[4] = members[4];
    const result = organizeForSynergy(team);
    expect(result.active).toBe(2);
    expect(result.closed).toBe(false);
    expect(result.team.filter((slot) => slot.pokemon)).toHaveLength(3);
    expect(new Set(result.team.map((slot) => slot.key)).size).toBe(6);
    expect(result.team.every((slot) => team.includes(slot))).toBe(true);
  });
});
