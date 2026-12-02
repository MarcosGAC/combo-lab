import { reaction, TYPES } from './elements';
import type { Element, Plan, SolveResult, Team } from './types';
import { canEquip } from './tm';
export interface SolveOptions {
  normal?: 'any' | 'with' | 'without';
  limit?: number;
  maxChanges?: number;
}
export const analyze = (team: Team) => {
  const edges = team.map((slot, i) => {
    const next = team[(i + 1) % team.length];
    const ready = !!slot.pokemon && !!next.pokemon && !!slot.ability && !!next.ability;
    const valid =
      ready &&
      canEquip(slot.pokemon, slot.ability) &&
      canEquip(next.pokemon, next.ability) &&
      reaction(slot.ability, next.ability);
    return {
      from: i,
      to: (i + 1) % team.length,
      reaction: valid ? reaction(slot.ability, next.ability) : null,
      status: !ready ? 'empty' : valid ? 'valid' : 'invalid',
    };
  });
  const active = edges.filter((e) => e.status === 'valid').length;
  return {
    edges,
    active,
    invalid: edges.filter((e) => e.status === 'invalid').length,
    percent: Math.round((active / 6) * 100),
    closed: team.length === 6 && active === 6,
  };
};
export function canonicalCycle(slots: Team): string {
  const parts = slots.map((s) => `${s.pokemon?.id ?? '_'}:${s.pokemon?.form ?? ''}:${s.ability}`);
  return parts.map((_, i) => [...parts.slice(i), ...parts.slice(0, i)].join('|')).sort()[0];
}
/** Exact iterative-deepening search. Every lower edit cost is exhausted before
 * returning any plan. Fixing token 0 removes rotations, not directed reversals.
 * Existing Pokémon are retained; their natural types constrain equipped TMs. */
export function solve(team: Team, options: SolveOptions = {}): SolveResult {
  if (team.length !== 6) throw new Error('A equipe precisa ter seis espaços.');
  const mode = options.normal ?? 'any';
  const limit = options.limit ?? 6;
  const universe = TYPES.filter((t) => mode !== 'without' || t !== 'normal');
  const domains = team.map((slot) => {
    const allowed = universe.filter((type) => canEquip(slot.pokemon, type));
    return slot.abilityLocked && slot.ability
      ? allowed.filter((type) => type === slot.ability)
      : slot.ability && allowed.includes(slot.ability)
        ? [slot.ability, ...allowed.filter((type) => type !== slot.ability)]
        : allowed;
  });
  if (domains.some((d) => !d.length)) return { plans: [], minimumChanges: null };
  const cost = (index: number, type: Element) =>
    team[index].ability && team[index].ability !== type ? 1 : 0;
  const required = domains.map((domain, i) => Math.min(...domain.map((type) => cost(i, type))));
  const max = options.maxChanges ?? team.filter((s) => s.ability && !s.abilityLocked).length;
  for (let budget = 0; budget <= max; budget++) {
    const plans: Plan[] = [];
    const signatures = new Set<string>();
    for (const first of domains[0]) {
      if (cost(0, first) > budget) continue;
      const failed = new Set<string>();
      const order = [0];
      const path: Element[] = [first];
      function dfs(mask: number, last: Element, remaining: number, hasNormal: boolean): boolean {
        if (plans.length >= limit) return true;
        if (required.reduce((total, n, i) => total + (mask & (1 << i) ? 0 : n), 0) > remaining)
          return false;
        if (mask === 63) {
          if (!reaction(last, first) || (mode === 'with' && !hasNormal)) return false;
          const slots = order.map((index, i) => ({ ...team[index], ability: path[i] }));
          const signature = canonicalCycle(slots);
          if (!signatures.has(signature)) {
            signatures.add(signature);
            plans.push({ slots, changes: budget - remaining, hasNormal, signature });
          }
          return true;
        }
        const state = `${mask},${last},${remaining},${Number(hasNormal)}`;
        if (failed.has(state)) return false;
        let found = false;
        const emptySeen = new Set<string>();
        for (let i = 1; i < 6; i++) {
          if (mask & (1 << i)) continue;
          const slot = team[i];
          if (!slot.pokemon) {
            const eq = `${slot.ability}:${slot.abilityLocked}`;
            if (emptySeen.has(eq)) continue;
            emptySeen.add(eq);
          }
          for (const type of domains[i]) {
            const edits = cost(i, type);
            if (edits > remaining || !reaction(last, type)) continue;
            order.push(i);
            path.push(type);
            if (dfs(mask | (1 << i), type, remaining - edits, hasNormal || type === 'normal'))
              found = true;
            order.pop();
            path.pop();
            if (plans.length >= limit) return true;
          }
        }
        if (!found) failed.add(state);
        return found;
      }
      dfs(1, first, budget - cost(0, first), first === 'normal');
      if (plans.length >= limit) break;
    }
    if (plans.length) return { plans, minimumChanges: budget };
  }
  return { plans: [], minimumChanges: null };
}
export function suggestTypes(team: Team, target: number) {
  let previous = team[(target + 5) % 6].ability;
  if (!previous)
    for (let offset = 1; offset < 6; offset++) {
      const s = team[(target + 6 - offset) % 6];
      if (s.ability) {
        previous = s.ability;
        break;
      }
    }
  return TYPES.filter((t) => !previous || reaction(previous, t)).map((type) => {
    const slot = team[target];
    const replacement = !!slot.pokemon && !canEquip(slot.pokemon, type);
    const locked =
      (slot.abilityLocked && slot.ability !== type) || (slot.pokemonLocked && replacement);
    const trial = team.map((s, i) =>
      i === target
        ? {
            ...s,
            ability: type,
            abilityLocked: true,
            pokemon: replacement && s.pokemon ? { ...s.pokemon, types: [type] } : s.pokemon,
          }
        : s,
    );
    const closes = !locked && solve(trial, { maxChanges: 0, limit: 1 }).minimumChanges === 0;
    return { type, closes, locked };
  });
}
