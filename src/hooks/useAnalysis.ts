import { useEffect, useState } from 'react';
import type { Element, SolveResult, Team } from '../domain/types';
export interface AnalysisData {
  withNormal: SolveResult;
  withoutNormal: SolveResult;
  suggestions: { type: Element; closes: boolean; locked: boolean }[];
}
export function useAnalysis(team: Team, target: number) {
  const [data, setData] = useState<AnalysisData | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    setBusy(true);
    setError('');
    const worker = new Worker(new URL('../domain/solver.worker.ts', import.meta.url), {
      type: 'module',
    });
    const timer = setTimeout(() => worker.postMessage({ team, target }), 120);
    worker.onmessage = (event) => {
      if (event.data.error) {
        setError(event.data.error);
        setData(null);
      } else setData(event.data);
      setBusy(false);
    };
    worker.onerror = () => {
      setError('Não foi possível analisar a equipe. Recarregue a página.');
      setData(null);
      setBusy(false);
    };
    return () => {
      clearTimeout(timer);
      worker.terminate();
    };
  }, [team, target]);
  return { data, busy, error };
}
