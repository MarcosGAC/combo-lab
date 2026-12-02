import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5173';
let brokenPokemonRequests = 0;
await page.route('https://pokeapi.co/api/v2/pokemon/sandshrew', (route) => {
  brokenPokemonRequests++;
  return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
});
const ready = () =>
  expect(page.getByRole('button', { name: 'Otimizar equipe', exact: true })).toBeEnabled({
    timeout: 15000,
  });
try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await ready();
  await page.locator('.team-card').nth(3).locator('.pokemon-title').click();
  await ready();
  await expect(page.locator('.recommended-heading')).toContainText('Terra');
  await expect.poll(() => brokenPokemonRequests, { timeout: 20000 }).toBeGreaterThan(0);
  await expect(page.locator('.recommended-pokemon')).toHaveCount(6, { timeout: 20000 });
  await expect(page.locator('.recommendation-panel .error-message')).toHaveCount(0);
  expect(brokenPokemonRequests).toBeGreaterThan(0);
  const initialCount = brokenPokemonRequests;
  await page.locator('.type-suggestions button').filter({ hasText: 'Elétrico' }).click();
  await expect(page.locator('.recommended-heading')).toContainText('Elétrico');
  await expect(page.locator('.recommended-pokemon')).toHaveCount(6, { timeout: 20000 });
  await page.locator('.type-suggestions button').filter({ hasText: 'Terra' }).click();
  await expect(page.locator('.recommended-heading')).toContainText('Terra');
  await expect(page.locator('.recommended-pokemon')).toHaveCount(6);
  expect(brokenPokemonRequests).toBe(initialCount);
  const tm = page.locator('.cycle-node').nth(3).locator('select');
  await tm.selectOption('dragon');
  await ready();
  await tm.selectOption('ground');
  await ready();
  await expect(page.locator('.team-card').nth(3).locator('select')).toHaveValue('ground');
  await expect(page.locator('.recommended-pokemon')).toHaveCount(6);
  await expect(page.locator('.recommendation-panel .error-message')).toHaveCount(0);
  console.log(
    '✓ Falha em um Pokémon não derruba a lista; alternar tipo e voltar mantém sugestões e TM corretas',
  );
  await page.locator('.cycle-node').nth(3).locator('.cycle-node-main img').click();
  const dialog = page.getByRole('dialog', { name: 'Formas e evoluções', exact: true });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Selecionar Mega: Garchomp Mega', exact: true }),
  ).toBeVisible({ timeout: 20000 });
  await dialog.getByRole('button', { name: 'Selecionar Mega: Garchomp Mega', exact: true }).click();
  await expect(page.locator('.cycle-node').nth(3)).toContainText('Garchomp Mega');
  await dialog.getByRole('button', { name: 'Evoluções', exact: true }).click();
  await expect(
    dialog.getByRole('button', { name: 'Selecionar Fase inicial: Gible', exact: true }),
  ).toBeVisible({ timeout: 20000 });
  await dialog.getByRole('button', { name: 'Selecionar Fase inicial: Gible', exact: true }).click();
  await expect(page.locator('.team-card').nth(3)).toContainText('Gible');
  await dialog.getByRole('button', { name: 'Concluir', exact: true }).click();
  console.log('✓ Clicar na imagem abre a seleção de Mega e da linha evolutiva no próprio espaço');
  await page.locator('.cycle-node').nth(3).getByText('Gible', { exact: true }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Concluir', exact: true }).click();
  await page.getByRole('button', { name: 'Visualização linear', exact: true }).click();
  await page.locator('.linear-node').nth(3).locator('.linear-node-main img').click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Concluir', exact: true }).click();
  expect(errors).toEqual([]);
  console.log(
    '✓ Clicar no nome e no Pokémon do modo linear também abre o painel, sem erros JavaScript',
  );
} finally {
  await browser.close();
}
