import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const names = Array.from({ length: 12 }, (_, i) => `testmon-${i}`);
const raw = (name: string) => ({
  id: names.indexOf(name) + 1,
  name,
  types: [{ type: { name: 'ground' } }],
  sprites: {
    front_default: 'https://example.com/sprite.png',
    other: { 'official-artwork': { front_default: 'https://example.com/art.png' } },
  },
  species: { name },
  forms: [],
});
const index = () => ({ pokemon: names.map((name) => ({ pokemon: { name } })) });
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());
describe('recomendações resilientes da PokéAPI', () => {
  it('preserva a lista quando um Pokémon falha e preenche com os próximos', async () => {
    const fetcher = vi.fn(async (url: string) =>
      url.includes('/type/')
        ? json(index())
        : url.endsWith(names[0])
          ? json({}, 404)
          : json(raw(url.split('/').pop()!)),
    );
    vi.stubGlobal('fetch', fetcher);
    const { recommend } = await import('./pokeapi');
    const result = await recommend('ground');
    expect(result.pokemon).toHaveLength(6);
    expect(result.pokemon.map((p) => p.name)).not.toContain(names[0]);
  });
  it('voltar a um tipo já carregado reutiliza a página e não consulta novamente os itens com falha', async () => {
    const fetcher = vi.fn(async (url: string) =>
      url.includes('/type/')
        ? json(index())
        : url.endsWith(names[0])
          ? json({}, 404)
          : json(raw(url.split('/').pop()!)),
    );
    vi.stubGlobal('fetch', fetcher);
    const { recommend, getCachedRecommendations } = await import('./pokeapi');
    const first = await recommend('ground');
    await recommend('electric');
    const count = fetcher.mock.calls.length;
    expect(await recommend('ground')).toBe(first);
    expect(getCachedRecommendations('ground')).toBe(first);
    expect(fetcher).toHaveBeenCalledTimes(count);
  });
  it('tenta novamente uma falha transitória na consulta do tipo', async () => {
    let attempts = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/type/')) {
          if (attempts++ === 0) throw new TypeError('Failed to fetch');
          return json(index());
        }
        return json(raw(url.split('/').pop()!));
      }),
    );
    const { recommend } = await import('./pokeapi');
    expect((await recommend('ground')).pokemon).toHaveLength(6);
    expect(attempts).toBe(2);
  });
  it('não guarda falhas em cache e permite recuperar a lista na próxima tentativa', async () => {
    let unavailable = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.includes('/type/')
          ? json(index())
          : unavailable
            ? json({}, 404)
            : json(raw(url.split('/').pop()!)),
      ),
    );
    const { recommend, getCachedRecommendations } = await import('./pokeapi');
    await expect(recommend('ground')).rejects.toThrow();
    expect(getCachedRecommendations('ground')).toBeUndefined();
    unavailable = false;
    expect((await recommend('ground')).pokemon).toHaveLength(6);
  });
});
