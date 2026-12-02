import { describe, it, expect } from 'vitest';
import { canEquip, canReplace } from './tm';
import { analyze, solve, suggestTypes } from './solver';
import { emptyTeam, exampleTeam, normalizeTeam } from '../utils/team';
import type { Pokemon } from './types';
const charizard: Pokemon = {
  ...exampleTeam()[0].pokemon!,
  id: 6,
  name: 'charizard',
  types: ['fire', 'flying'],
};
describe('TM AOE por tipo natural', () => {
  it('Charizard só equipa Fogo ou Voador', () => {
    expect(canEquip(charizard, 'fire')).toBe(true);
    expect(canEquip(charizard, 'flying')).toBe(true);
    expect(canEquip(charizard, 'electric')).toBe(false);
    const team = emptyTeam();
    team[0] = { ...team[0], pokemon: charizard, ability: 'fire' };
    const result = solve(team, { limit: 5 });
    expect(result.plans.length).toBeGreaterThan(0);
    for (const plan of result.plans)
      for (const slot of plan.slots)
        if (slot.pokemon) expect(slot.pokemon.types).toContain(slot.ability);
  });
  it('não altera TM bloqueada para trocar por um Pokémon incompatível', () => {
    const slot = { ...exampleTeam()[0], abilityLocked: true };
    expect(canReplace(slot, charizard)).toBe(false);
    expect(canReplace(slot, slot.pokemon!)).toBe(true);
    expect(canReplace({ ...slot, abilityLocked: false }, charizard)).toBe(true);
  });
  it('corrige TMs antigas sem apagar a equipe nem o bloqueio do Pokémon', () => {
    const team = exampleTeam();
    team[0] = { ...team[0], ability: 'fairy', abilityLocked: true, pokemonLocked: true };
    const fixed = normalizeTeam(team);
    expect(fixed[0].ability).toBe('water');
    expect(fixed[0].abilityLocked).toBe(false);
    expect(fixed[0].pokemonLocked).toBe(true);
    expect(fixed[0].pokemon).toEqual(team[0].pokemon);
    expect(fixed[1]).toBe(team[1]);
  });
  it('não conta como válido um ciclo com TM de tipo não natural', () => {
    const team = exampleTeam();
    team[0] = { ...team[0], pokemon: charizard };
    expect(analyze(team).closed).toBe(false);
    team[0].abilityLocked = true;
    expect(solve(team).plans).toHaveLength(0);
  });
  it('respeita os tipos naturais nos planos e exige substituição para outro tipo', () => {
    const team = exampleTeam();
    expect(solve(team, { normal: 'without' }).plans).toHaveLength(0);
    for (const plan of solve(team).plans) expect(analyze(plan.slots).closed).toBe(true);
    team[0].pokemonLocked = true;
    expect(suggestTypes(team, 0).find((s) => s.type === 'fire')?.locked).toBe(true);
  });
});
