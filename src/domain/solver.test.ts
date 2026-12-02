import { describe, expect, it } from 'vitest';
import { ELEMENTS, reaction, TYPES, outgoing } from './elements';
import { analyze, canonicalCycle, solve, suggestTypes } from './solver';
import { emptyTeam, exampleTeam, validTeam } from '../utils/team';
import type { Element, Team } from './types';
const make = (types: Element[]): Team =>
  exampleTeam().map((s, i) =>
    // Synthetic unrestricted tokens isolate graph tests from real Pokémon typing.
    i < types.length
      ? { ...s, pokemon: { ...s.pokemon!, types: TYPES }, ability: types[i] }
      : { ...s, pokemon: null, ability: null },
  );
// Independent specification, deliberately not generated from the production rules.
const expected: Record<string, string> = {
  fire: 'flying ground water',
  water: 'electric ice grass',
  grass: 'fire bug poison',
  electric: 'water psychic steel',
  ice: 'rock fighting fire',
  fighting: 'psychic dark ghost',
  poison: 'fire flying bug',
  ground: 'water rock grass',
  flying: 'ice ground dragon',
  psychic: 'ghost dark steel',
  bug: 'flying dark ghost',
  rock: 'fighting steel psychic',
  ghost: 'fairy poison dragon',
  dragon: 'electric rock fairy',
  dark: 'fairy fighting poison',
  steel: 'electric ground bug',
  fairy: 'ice grass dragon',
};
describe('matriz direcional oficial', () => {
  for (const from of TYPES)
    for (const to of TYPES) {
      const allowed =
        from !== to &&
        (from === 'normal' || to === 'normal' || expected[from].split(' ').includes(to));
      it(`${from} → ${to}: ${allowed ? 'compatível' : 'incompatível'}`, () => {
        expect(!!reaction(from, to)).toBe(allowed);
      });
    }
  it('possui exatamente 85 transições', () => expect(TYPES.flatMap(outgoing)).toHaveLength(85));
  it('Normal usa Echo na saída e Reverb na entrada para todos os 17 tipos', () => {
    for (const t of TYPES.filter((t) => t !== 'normal')) {
      expect(reaction('normal', t)).toBe('Echo');
      expect(reaction(t, 'normal')).toBe('Reverb');
    }
    expect(reaction('normal', 'normal')).toBeNull();
  });
  it('preserva os nomes de todas as 51 reações elementais', () => {
    const names = [
      'Firestorm',
      'Magma Rift',
      'Steam Blast',
      'Conduction',
      'Deep Freeze',
      'Torrent Bloom',
      'Wildfire',
      'Hive Feast',
      'Rot Spores',
      'Short Circuit',
      'Neural Overload',
      'Railgun',
      'Shatter',
      'Ice Break',
      'Thermal Shock',
      'Psycho Throw',
      'Cheap Shot',
      'Possession',
      'Gas Explosion',
      'Toxic Gale',
      'Venom Brood',
      'Quagmire',
      'Cave-in',
      'Deep Roots',
      'Blizzard',
      'Earthslam',
      'Sky Dive',
      'Nightmare',
      'Shattered Mind',
      'Guided Blades',
      'Swarm Gale',
      'Devour',
      'Soul Moths',
      'Rubble Smash',
      'Grindstone',
      'Stone Storm',
      'Exorcism',
      'Grave Miasma',
      'Spectral Wyrm',
      'Thunder Wyrm',
      'Meteor Wyrm',
      'Wyrmbane',
      'Dawnbreak',
      'Ambush',
      'Nightshade',
      'Magnet Storm',
      'Iron Fault',
      'Gnawing Swarm',
      'Diamond Dust',
      'Fairy Ring',
      'Celestial Wyrm',
    ];
    expect(
      Object.values(ELEMENTS)
        .flatMap((e) => Object.values(e.reactions))
        .sort(),
    ).toEqual(names.sort());
  });
  it('a direção não é presumida simétrica', () => {
    expect(reaction('water', 'grass')).toBe('Torrent Bloom');
    expect(reaction('grass', 'water')).toBeNull();
  });
});
describe('análise e sugestões', () => {
  it('valida o exemplo incluindo a conexão 6 → 1', () => {
    const a = analyze(exampleTeam());
    expect(a.active).toBe(6);
    expect(a.percent).toBe(100);
    expect(a.closed).toBe(true);
    expect(a.edges.map((e) => e.reaction)).toEqual([
      'Conduction',
      'Railgun',
      'Iron Fault',
      'Cave-in',
      'Reverb',
      'Echo',
    ]);
  });
  it('não declara ciclo quando a última conexão é incompatível', () => {
    const t = make(['water', 'electric', 'steel', 'ground', 'rock', 'psychic']);
    expect(analyze(t).active).toBe(5);
    expect(analyze(t).closed).toBe(false);
  });
  it('tolera zero a cinco espaços sem criar conexões fictícias', () => {
    for (let n = 0; n < 6; n++) {
      const t = exampleTeam().map((s, i) => (i < n ? s : { ...s, pokemon: null, ability: null }));
      expect(analyze(t).closed).toBe(false);
      expect(analyze(t).active).toBe(Math.max(0, n - 1));
    }
  });
  it('após Água sugere Elétrico, Gelo, Planta e Normal', () => {
    const t = make(['water']);
    expect(suggestTypes(t, 1).map((s) => s.type)).toEqual(['grass', 'electric', 'ice', 'normal']);
    expect(suggestTypes(t, 1).some((s) => s.closes)).toBe(true);
  });
  it('distingue continuação de fechamento global no caso impossível', () => {
    const t = make(['fairy', 'electric', 'ground', 'rock', 'water']);
    expect(suggestTypes(t, 5).length).toBe(4);
    expect(suggestTypes(t, 5).every((s) => !s.closes)).toBe(true);
  });
});
describe('otimizador exato', () => {
  it('preserva todas as habilidades do exemplo', () => {
    const r = solve(exampleTeam());
    expect(r.minimumChanges).toBe(0);
    expect(r.plans.length).toBeGreaterThan(0);
    r.plans.forEach((p) => expect(analyze(p.slots).closed).toBe(true));
  });
  it('encontra uma ordem válida sem mudar habilidades', () => {
    const t = exampleTeam();
    [t[1], t[4]] = [t[4], t[1]];
    const r = solve(t);
    expect(r.minimumChanges).toBe(0);
    expect(analyze(r.plans[0].slots).closed).toBe(true);
  });
  it('Fada, Elétrico, Terra, Pedra e Água não fecham só adicionando uma sexta', () => {
    const t = make(['fairy', 'electric', 'ground', 'rock', 'water']);
    expect(solve(t, { maxChanges: 0 }).minimumChanges).toBeNull();
    const r = solve(t);
    expect(r.minimumChanges).toBe(1);
    expect(r.plans.every((p) => p.changes === 1)).toBe(true);
  });
  it('não sacrifica a solução ótima ao limitar a exibição', () => {
    const t = make(['fairy', 'electric', 'ground', 'rock', 'water']);
    expect(solve(t, { limit: 1 }).minimumChanges).toBe(solve(t, { limit: 8 }).minimumChanges);
  });
  it('respeita habilidades e Pokémon bloqueados', () => {
    const t = make(['fairy', 'electric', 'ground', 'rock', 'water']);
    t[0].abilityLocked = true;
    t[0].pokemonLocked = true;
    const r = solve(t);
    expect(r.plans.length).toBeGreaterThan(0);
    for (const p of r.plans) {
      const slot = p.slots.find((s) => s.key === t[0].key)!;
      expect(slot.ability).toBe('fairy');
      expect(slot.pokemon?.id).toBe(t[0].pokemon?.id);
    }
  });
  it('informa impossibilidade com cinco habilidades fixas', () => {
    const t = make(['fairy', 'electric', 'ground', 'rock', 'water']).map((s) => ({
      ...s,
      abilityLocked: !!s.ability,
    }));
    expect(solve(t).plans).toHaveLength(0);
  });
  it('encontra três mudanças mínimas entre seis habilidades Normal', () => {
    const team = make(['normal', 'normal', 'normal', 'normal', 'normal', 'normal']);
    const result = solve(team, { limit: 1 });
    expect(result.minimumChanges).toBe(3);
    expect(analyze(result.plans[0].slots).closed).toBe(true);
    const without = solve(team, { normal: 'without', limit: 1 });
    expect(without.minimumChanges).toBe(6);
    expect(analyze(without.plans[0].slots).closed).toBe(true);
  });
  it('não remove um Normal bloqueado para gerar uma opção sem Normal', () => {
    const team = exampleTeam();
    team[5].abilityLocked = true;
    expect(solve(team, { normal: 'without' }).minimumChanges).toBeNull();
    expect(solve(team, { normal: 'with' }).minimumChanges).toBe(0);
  });
  it('separa opções com e sem Normal', () => {
    const t = make(['water', 'electric']);
    for (const mode of ['with', 'without'] as const) {
      const r = solve(t, { normal: mode });
      expect(r.minimumChanges).toBe(0);
      for (const p of r.plans) {
        expect(p.hasNormal).toBe(mode === 'with');
        const full = p.slots.map((s, i) => ({
          ...s,
          pokemon: s.pokemon ?? { ...exampleTeam()[i].pokemon!, types: [s.ability!] },
        }));
        expect(analyze(full).closed).toBe(true);
      }
    }
  });
  it('não repete ciclos equivalentes por rotação', () => {
    const t = exampleTeam(),
      r = solve(t, { limit: 20 });
    expect(new Set(r.plans.map((p) => p.signature)).size).toBe(r.plans.length);
    expect(canonicalCycle(t)).toBe(canonicalCycle([...t.slice(2), ...t.slice(0, 2)]));
    expect(canonicalCycle(t)).not.toBe(canonicalCycle([...t].reverse()));
  });
  it('preenche todas as lacunas inclusive uma equipe vazia', () => {
    const r = solve(emptyTeam(), { limit: 2 });
    expect(r.minimumChanges).toBe(0);
    expect(r.plans).toHaveLength(2);
    for (const p of r.plans) {
      expect(p.slots.every((s) => s.ability)).toBe(true);
      p.slots.forEach((s, i) =>
        expect(reaction(s.ability, p.slots[(i + 1) % 6].ability)).toBeTruthy(),
      );
    }
  });
  it('valida os dados persistidos e rejeita links malformados', () => {
    expect(validTeam(exampleTeam())).toBe(true);
    expect(validTeam([])).toBe(false);
    expect(validTeam(exampleTeam().map((s) => ({ ...s, ability: 'invalid' })))).toBe(false);
    expect(validTeam(exampleTeam().map((s) => ({ ...s, key: 'duplicate' })))).toBe(false);
  });
});
