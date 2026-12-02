import type { Team } from './types';
import { analyze } from './solver';

function score(team: Team) {
  const info = analyze(team);
  let longest = 0;
  for (let start = 0; start < 6; start++) {
    let length = 0;
    while (length < 6 && info.edges[(start + length) % 6].status === 'valid') length++;
    longest = Math.max(longest, length);
  }
  return { active: info.active, longest };
}

/** Exhaustively scores all 6! orders. Only slot positions change: each Pokémon,
 * form, equipped TM and lock stays attached to its original slot object.
 * Ties prefer a continuous chain, then fewer changes to the current order. */
export function organizeForSynergy(team: Team) {
  if (team.length !== 6) throw new Error('A equipe precisa ter seis espaços.');
  const before = score(team).active;
  let best = team;
  let bestScore = score(team);
  let bestMoves = 0;
  const order: Team = [];
  const search = (mask: number) => {
    if (mask === 63) {
      const candidate = score(order);
      const moved = order.reduce((count, slot, i) => count + Number(slot.key !== team[i].key), 0);
      if (
        candidate.active > bestScore.active ||
        (candidate.active === bestScore.active &&
          (candidate.longest > bestScore.longest ||
            (candidate.longest === bestScore.longest && moved < bestMoves)))
      ) {
        best = [...order];
        bestScore = candidate;
        bestMoves = moved;
      }
      return;
    }
    for (let i = 0; i < 6; i++)
      if (!(mask & (1 << i))) {
        order.push(team[i]);
        search(mask | (1 << i));
        order.pop();
      }
  };
  search(0);
  return {
    team: best,
    before,
    active: bestScore.active,
    closed: bestScore.active === 6,
    changed: best !== team,
  };
}
