import { solve, suggestTypes } from './solver';
import type { Team } from './types';
self.onmessage = (event: MessageEvent<{ team: Team; target: number }>) => {
  const { team, target } = event.data;
  try {
    self.postMessage({
      withNormal: solve(team, { normal: 'with', limit: 5 }),
      withoutNormal: solve(team, { normal: 'without', limit: 5 }),
      suggestions: suggestTypes(team, target),
    });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
