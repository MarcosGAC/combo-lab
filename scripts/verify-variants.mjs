import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5173';
const team = () => page.locator('.team-card');
const dialog = () => page.getByRole('dialog', { name: 'Formas e evoluções', exact: true });
const formButton = (name) => dialog().getByRole('button', { name, exact: true });
async function searchPokemon(id, target = 0) {
  await page.getByRole('button', { name: `Substituir Pokémon ${target + 1}`, exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Pesquisar Pokémon por nome ou número' })
    .fill(String(id));
  await expect(page.locator('dialog .pokemon-result')).toHaveCount(1, { timeout: 20000 });
  await page.locator('dialog .pokemon-pick').click();
}
try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await searchPokemon(6);
  await page.locator('.cycle-node').first().locator('select').selectOption('flying');
  await page
    .getByRole('button', { name: 'Formas e evoluções da posição 1 no ciclo', exact: true })
    .click();
  await expect(formButton('Selecionar Mega X: Charizard Mega X')).toBeVisible({ timeout: 20000 });
  await formButton('Selecionar Mega X: Charizard Mega X').click();
  await expect(dialog().locator('.variant-current')).toContainText('Charizard Mega X');
  await expect(team().first().locator('select')).toHaveValue('fire');
  await expect(dialog()).toBeVisible();
  await formButton('Selecionar Forma normal: Charizard').click();
  await expect(dialog().locator('.variant-current')).toContainText('Charizard');
  await formButton('Selecionar Mega Y: Charizard Mega Y').click();
  await expect(team().first()).toContainText('Charizard Mega Y');
  await expect(team().first().locator('select')).toHaveValue('fire');
  console.log(
    '✓ Normal ↔ Mega X ↔ Mega Y troca no mesmo espaço sem fechar o painel e ajusta a TM AOE',
  );
  await dialog().getByRole('button', { name: 'Evoluções', exact: true }).click();
  await expect(dialog().locator('.variant-choice')).toHaveCount(3, { timeout: 20000 });
  await formButton('Selecionar Fase inicial: Charmander').click();
  await expect(team().first()).toContainText('Charmander');
  await expect(formButton('Selecionar Evolução 1: Charmeleon')).toBeVisible({ timeout: 20000 });
  await formButton('Selecionar Evolução 1: Charmeleon').click();
  await expect(team().first()).toContainText('Charmeleon');
  await expect(formButton('Selecionar Evolução 2: Charizard')).toBeVisible({ timeout: 20000 });
  await formButton('Selecionar Evolução 2: Charizard').click();
  await expect(team().first()).toContainText('Charizard');
  await dialog().getByRole('button', { name: 'Concluir', exact: true }).click();
  console.log('✓ Charmander, Charmeleon e Charizard podem ser selecionados pela família evolutiva');
  await team().first().locator('select').selectOption('flying');
  await page.getByRole('button', { name: 'Bloquear habilidade 1', exact: true }).click();
  await page
    .getByRole('button', { name: 'Formas e evoluções da posição 1 na equipe', exact: true })
    .click();
  await expect(formButton('Selecionar Mega X: Charizard Mega X')).toBeDisabled({ timeout: 20000 });
  await expect(formButton('Selecionar Mega Y: Charizard Mega Y')).toBeEnabled();
  await formButton('Selecionar Mega Y: Charizard Mega Y').click();
  await expect(team().first().locator('select')).toHaveValue('flying');
  await dialog().getByRole('button', { name: 'Concluir', exact: true }).click();
  await page.getByRole('button', { name: 'Bloquear Pokémon 1', exact: true }).click();
  await page
    .getByRole('button', { name: 'Formas e evoluções da posição 1 no ciclo', exact: true })
    .click();
  await expect(formButton('Selecionar Forma normal: Charizard')).toBeDisabled({ timeout: 20000 });
  await dialog().getByRole('button', { name: 'Concluir', exact: true }).click();
  await page.getByRole('button', { name: 'Desbloquear Pokémon 1', exact: true }).click();
  await page.getByRole('button', { name: 'Desbloquear habilidade 1', exact: true }).click();
  console.log(
    '✓ TMs bloqueadas incompatíveis e Pokémon bloqueados impedem alterações; tipos compatíveis são preservados',
  );
  await searchPokemon(133);
  await page
    .getByRole('button', { name: 'Formas e evoluções da posição 1 no ciclo', exact: true })
    .click();
  await dialog().getByRole('button', { name: 'Evoluções', exact: true }).click();
  await expect(dialog().locator('.variant-choice')).toHaveCount(9, { timeout: 20000 });
  await formButton('Selecionar Evolução 1: Sylveon').click();
  await expect(team().first()).toContainText('Sylveon');
  await expect(team().first().locator('select')).toHaveValue('fairy');
  console.log('✓ A família de Eevee inclui suas oito ramificações e aplica a tipagem de Sylveon');
  await mkdir('.qa', { recursive: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(dialog().locator('.variant-choice')).toHaveCount(9, { timeout: 20000 });
  await page.screenshot({ path: '.qa/variants-mobile.png' });
  expect(await dialog().evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await dialog().getByRole('button', { name: 'Concluir', exact: true }).click();
  await page.getByRole('button', { name: 'Visualização linear', exact: true }).click();
  await page
    .getByRole('button', { name: 'Formas e evoluções da posição 1 no ciclo linear', exact: true })
    .click();
  await expect(formButton('Selecionar Forma normal: Sylveon')).toBeVisible({ timeout: 20000 });
  await dialog().getByRole('button', { name: 'Concluir', exact: true }).click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(team().first()).toContainText('Sylveon');
  expect(errors).toEqual([]);
  console.log(
    '✓ Atalhos no modo linear, layout móvel e persistência funcionam sem erros JavaScript',
  );
} finally {
  await browser.close();
}
