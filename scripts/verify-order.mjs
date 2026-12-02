import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const data = [
  [92, 'gastly', 'gastly', ['ghost', 'poison'], 'ghost'],
  [10051, 'gardevoir-mega', 'gardevoir', ['psychic', 'fairy'], 'psychic'],
  [4, 'charmander', 'charmander', ['fire'], 'fire'],
  [7, 'squirtle', 'squirtle', ['water'], 'water'],
  [1, 'bulbasaur', 'bulbasaur', ['grass', 'poison'], 'poison'],
  [16, 'pidgey', 'pidgey', ['normal', 'flying'], 'normal'],
];
const fixture = data.map(([id, name, species, types, ability], i) => ({
  key: `slot-${i}`,
  pokemon: {
    id,
    name,
    species,
    types,
    image: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
    sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
  },
  ability,
  pokemonLocked: i === 1,
  abilityLocked: i === 0,
}));
await page.addInitScript((team) => {
  localStorage.setItem('combo-lab-team-v1', JSON.stringify(team));
}, fixture);
await page.route('https://pokeapi.co/**', (route) => route.abort());
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5175';
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('combo-lab-team-v1')));
const contents = (team) => [...team].sort((a, b) => a.key.localeCompare(b.key));
try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.combo-count')).toHaveText('3/6');
  await page.locator('.team-card').nth(3).locator('.pokemon-title').click();
  await expect(page.locator('.recommendation-context')).toContainText('Squirtle');
  const original = await saved();
  await page.getByRole('button', { name: 'Organizar por sinergia', exact: true }).click();
  await expect(page.locator('.combo-count')).toHaveText('6/6');
  await expect(page.locator('.cycle-state')).toContainText('Ciclo fechado');
  await expect(page.getByRole('status')).toContainText('3/6 → 6/6');
  await expect(page.locator('.recommendation-context')).toContainText('Squirtle');
  expect(contents(await saved())).toEqual(contents(original));
  await expect(page.locator('dialog')).toHaveCount(0);
  console.log(
    '✓ Equipe da imagem passa de 3/6 a 6/6 e mantém Pokémon, formas, TMs, bloqueios e seleção',
  );
  const arranged = await saved();
  await page.getByRole('button', { name: 'Organizar por sinergia', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('já está');
  expect(await saved()).toEqual(arranged);
  await page.locator('.team-card').nth(0).dragTo(page.locator('.team-card').nth(2));
  await expect(page.locator('.combo-count')).not.toHaveText('6/6');
  await page.getByRole('button', { name: 'Organizar por sinergia', exact: true }).click();
  await expect(page.locator('.combo-count')).toHaveText('6/6');
  console.log('✓ Após bagunçar a ordem por drag and drop, o botão recupera o ciclo perfeito');
  await page.getByRole('button', { name: 'Visualização linear', exact: true }).click();
  await page.getByRole('button', { name: 'Organizar por sinergia', exact: true }).click();
  await expect(page.locator('.linear-reaction.valid')).toHaveCount(6);
  await page.getByRole('button', { name: 'Visualização circular', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Organizar por sinergia', exact: true }).click();
  await expect(page.locator('.combo-count')).toHaveText('6/6');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mkdir('.qa', { recursive: true });
  await page.locator('.cycle-panel').screenshot({ path: '.qa/order-cycle.png' });
  expect(errors).toEqual([]);
  console.log(
    '✓ Funciona em modo linear, no celular e com a PokéAPI indisponível, sem erros JavaScript',
  );
} finally {
  await browser.close();
}
