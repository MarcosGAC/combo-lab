import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5173';
const team = () => page.locator('.team-card');
const cycle = () => page.locator('.cycle-node');
const ready = () =>
  expect(page.getByRole('button', { name: 'Otimizar equipe', exact: true })).toBeEnabled({
    timeout: 15000,
  });
const log = (message) => console.log(`✓ ${message}`);
async function findGlobal(id) {
  await page
    .getByRole('textbox', { name: 'Busca fixa de Pokémon por nome ou número' })
    .fill(String(id));
  await expect(page.locator('.search-dock .pokemon-result')).toHaveCount(1, { timeout: 20000 });
  await page.locator('.search-dock .pokemon-pick').click();
  await expect(page.getByRole('dialog', { name: 'Onde colocar este Pokémon?' })).toBeVisible();
}
try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await ready();
  await expect(cycle()).toHaveCount(6);
  await expect(cycle().first().getByText('TM AOE', { exact: false })).toBeVisible();
  await cycle().first().locator('select').selectOption('fairy');
  await ready();
  await expect(team().first().locator('select')).toHaveValue('fairy');
  await expect(page.locator('.cycle-state')).toContainText('incompatível');
  expect(await cycle().first().locator('select option').count()).toBe(19);
  await cycle().first().locator('select').selectOption('water');
  await page.getByRole('button', { name: 'Bloquear habilidade 1', exact: true }).click();
  await page.getByRole('button', { name: 'Bloquear Pokémon 2', exact: true }).click();
  await expect(cycle().first().locator('select')).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Remover Pokémon da posição 1 no ciclo', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Trocar Pokémon da posição 2 no ciclo', exact: true }),
  ).toBeDisabled();
  log(
    'Cada Pokémon do ciclo tem TM AOE editável; tipos personalizados, sincronização e bloqueios funcionam',
  );
  await findGlobal(6);
  await expect(page.getByRole('button', { name: /Escolher posição 2:/ })).toBeDisabled();
  await page.getByRole('button', { name: /Escolher posição 4:/ }).click();
  await page.locator('.placement-tm select').selectOption('electric');
  await expect(team().nth(3)).toContainText('Garchomp');
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(team().nth(3)).toContainText('Garchomp');
  await findGlobal(6);
  await page.getByRole('button', { name: /Escolher posição 4:/ }).click();
  await page.locator('.placement-tm select').selectOption('electric');
  await page.getByRole('button', { name: 'Substituir posição 4', exact: true }).click();
  await ready();
  await expect(team().nth(3)).toContainText('Charizard');
  await expect(cycle().nth(3).locator('select')).toHaveValue('electric');
  await expect(team().nth(2)).toContainText('Metagross');
  await expect(team().nth(4)).toContainText('Tyranitar');
  log(
    'Busca fixa permite escolher a posição, cancelar sem trocar e confirmar uma TM AOE de qualquer tipo',
  );
  await findGlobal(4);
  await page.getByRole('button', { name: /Escolher posição 1:/ }).click();
  await expect(page.locator('.placement-tm select')).toBeDisabled();
  await expect(page.locator('.placement-tm select')).toHaveValue('water');
  await page.getByRole('button', { name: 'Substituir posição 1', exact: true }).click();
  await ready();
  await expect(team().first()).toContainText('Charmander');
  await expect(cycle().first().locator('select')).toHaveValue('water');
  log('Trocar um Pokémon preserva a TM AOE bloqueada da posição escolhida');
  await page
    .getByRole('button', { name: 'Trocar Pokémon da posição 4 no ciclo', exact: true })
    .click();
  await page.getByRole('textbox', { name: 'Pesquisar Pokémon por nome ou número' }).fill('94');
  await expect(page.locator('dialog .pokemon-result')).toHaveCount(1, { timeout: 20000 });
  await page.locator('dialog .pokemon-pick').click();
  await ready();
  await expect(cycle().nth(3)).toContainText('Gengar');
  await expect(cycle().nth(3).locator('select')).toHaveValue('ghost');
  await page
    .getByRole('button', { name: 'Remover Pokémon da posição 4 no ciclo', exact: true })
    .click();
  await ready();
  await expect(team().nth(3)).toContainText('Adicionar Pokémon');
  await expect(cycle().nth(3)).toContainText('Espaço livre');
  log('Trocar e remover diretamente no círculo atualizam a composição correta');
  await findGlobal(143);
  await expect(page.getByRole('button', { name: /Escolher posição 4:/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.placement-tm select')).toHaveValue('normal');
  await page.getByRole('button', { name: 'Adicionar à posição 4', exact: true }).click();
  await ready();
  await expect(cycle().nth(3)).toContainText('Snorlax');
  await page.getByRole('button', { name: 'Visualização linear', exact: true }).click();
  await page.locator('.linear-node').nth(3).locator('select').selectOption('grass');
  await ready();
  await expect(team().nth(3).locator('select')).toHaveValue('grass');
  await page
    .getByRole('button', { name: 'Remover Pokémon da posição 4 no ciclo linear', exact: true })
    .click();
  await ready();
  await expect(team().nth(3)).toContainText('Adicionar Pokémon');
  log('A busca prioriza espaços vazios e o modo linear oferece os mesmos controles');
  await page.getByRole('button', { name: 'Visualização circular', exact: true }).click();
  await page.locator('.cycle-panel').scrollIntoViewIfNeeded();
  const dock = await page.locator('.search-dock').boundingBox();
  expect(dock.y).toBeGreaterThanOrEqual(0);
  expect(dock.y).toBeLessThanOrEqual(11);
  await findGlobal(25);
  await page.getByRole('button', { name: 'Adicionar à posição 4', exact: true }).click();
  await ready();
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole('button', { name: 'Remover Pokémon da posição 4 no ciclo', exact: true })
    .click();
  await ready();
  await expect(cycle().nth(3)).toContainText('Espaço livre');
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  expect(errors).toEqual([]);
  log(
    'Busca permanece fixa ao rolar; controles funcionam no celular, sem transbordamento ou erros JavaScript',
  );
  console.log('Todos os novos fluxos de edição passaram.');
} finally {
  await browser.close();
}
