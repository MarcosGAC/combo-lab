import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5173';
const ready = () =>
  expect(page.getByRole('button', { name: 'Otimizar equipe', exact: true })).toBeEnabled({
    timeout: 15000,
  });
const team = () => page.locator('.team-card');
const note = (message) => console.log(`✓ ${message}`);
try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await ready();
  await expect(page.locator('.cycle-state')).toContainText('Ciclo fechado');
  await expect(team()).toHaveCount(6);
  note('Equipe inicial fecha 6/6 no navegador');
  await page.getByRole('combobox', { name: 'Habilidade de Blastoise' }).selectOption('fairy');
  await ready();
  await expect(page.locator('.cycle-state')).toContainText('incompatível');
  await page.getByRole('button', { name: 'Bloquear habilidade 1', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Habilidade de Blastoise' })).toBeDisabled();
  await page.getByRole('button', { name: 'Bloquear Pokémon 1', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Substituir Pokémon 1', exact: true }),
  ).toBeDisabled();
  note('Seletores alteram o grafo e os dois bloqueios funcionam');
  await ready();
  await page.getByRole('button', { name: 'Otimizar equipe', exact: true }).click();
  await expect(page.locator('.plan-route')).toBeVisible();
  const locked = page.locator('.plan-step').filter({ hasText: 'Blastoise' });
  await expect(locked).toContainText('Fada');
  await page.getByRole('button', { name: 'Sem Normal', exact: true }).click();
  await expect(page.locator('.plan-route')).toBeVisible();
  await page.getByRole('button', { name: 'Aplicar composição sugerida', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Confirmar composição', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar composição', exact: true }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  await ready();
  await expect(page.locator('.cycle-state')).toContainText('Ciclo fechado');
  await expect(team().filter({ hasText: 'Blastoise' }).locator('select')).toHaveValue('fairy');
  note('Otimização sem Normal aplica ciclo e preserva bloqueios');
  await page.getByRole('button', { name: 'Compartilhar', exact: true }).click();
  const url = await page.getByRole('textbox', { name: 'Link da composição' }).inputValue();
  const shared = await context.newPage();
  await shared.goto(url, { waitUntil: 'domcontentloaded' });
  await expect(shared.locator('.cycle-state')).toContainText('Ciclo fechado');
  await expect(
    shared.locator('.team-card').filter({ hasText: 'Blastoise' }).locator('select'),
  ).toHaveValue('fairy');
  await shared.close();
  await page.getByRole('button', { name: 'Fechar janela', exact: true }).click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await expect(team().filter({ hasText: 'Blastoise' }).locator('select')).toHaveValue('fairy');
  note('URL compartilhada e persistência preservam a composição');
  await page.getByRole('button', { name: 'Desbloquear Pokémon 1', exact: true }).click();
  await page.getByRole('button', { name: 'Desbloquear habilidade 1', exact: true }).click();
  await team().nth(0).dragTo(team().nth(2));
  await ready();
  await expect(team().nth(2)).toContainText('Blastoise');
  note('Drag and drop reorganiza a equipe');
  await page.getByRole('button', { name: 'Limpar', exact: true }).click();
  await page.getByRole('button', { name: 'Limpar equipe', exact: true }).click();
  await ready();
  await expect(page.locator('.empty-slot-button')).toHaveCount(6);
  await page.locator('.empty-slot-button').first().click();
  await page.getByRole('textbox', { name: 'Pesquisar Pokémon por nome ou número' }).fill('25');
  await expect(page.locator('.pokemon-result')).toHaveCount(1, { timeout: 20000 });
  await expect(page.locator('.pokemon-result')).toContainText('Pikachu');
  await page.locator('.pokemon-pick').click();
  await ready();
  await expect(team().first()).toContainText('Pikachu');
  note('Busca numérica real da PokéAPI adiciona Pokémon');
  await page.getByRole('button', { name: 'Substituir Pokémon 1', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Pesquisar Pokémon por nome ou número' })
    .fill('charizard');
  await expect(page.locator('.pokemon-result').first()).toBeVisible({ timeout: 20000 });
  await page.locator('.forms-button').first().click();
  await expect(page.getByRole('button', { name: 'Charizard Mega X', exact: true })).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole('button', { name: 'Charizard Mega X', exact: true }).click();
  await ready();
  await expect(team().first()).toContainText('Charizard Mega X');
  note('Busca nominal e seleção de forma Mega usam dados reais');
  await page.locator('.empty-slot-button').first().click();
  await page.getByRole('textbox', { name: 'Pesquisar Pokémon por nome ou número' }).fill('201');
  await expect(page.locator('.pokemon-result')).toHaveCount(1, { timeout: 20000 });
  await page.locator('.forms-button').click();
  await expect(page.getByRole('button', { name: 'Unown B', exact: true })).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole('button', { name: 'Unown B', exact: true }).click();
  await ready();
  await expect(team().nth(1)).toContainText('Unown B');
  note('Forma cosmética Unown B também pode ser equipada');
  await page.getByRole('button', { name: 'Completar ciclo', exact: true }).click();
  await page.getByRole('button', { name: 'Aplicar composição sugerida', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar composição', exact: true }).click();
  await expect(page.locator('dialog')).toHaveCount(0, { timeout: 45000 });
  await ready();
  await expect(page.locator('.cycle-state')).toContainText('Ciclo fechado');
  await expect(page.locator('.empty-slot-button')).toHaveCount(0);
  note('Completar ciclo consulta Pokémon, preenche os espaços e valida 6/6');
  await page.getByRole('button', { name: 'Visualização linear', exact: true }).click();
  await expect(page.locator('.linear-node')).toHaveCount(6);
  await expect(page.locator('.linear-reaction').last()).toContainText('volta à posição 1');
  await page.getByRole('button', { name: 'Catálogo de reações', exact: true }).click();
  await expect(page.locator('.catalog-card')).toHaveCount(18);
  await page.getByRole('textbox', { name: 'Filtrar reações' }).fill('Railgun');
  await expect(page.locator('.catalog-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Como funciona', exact: true }).click();
  await page.getByRole('button', { name: 'Carregar equipe de exemplo', exact: true }).click();
  await ready();
  note('Modo linear, catálogo filtrável e guia funcionam');
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  expect(errors).toEqual([]);
  note('Sem erros JavaScript ou rolagem horizontal em cinco tamanhos');
  const offline = await browser.newContext();
  await offline.route('https://pokeapi.co/**', (route) => route.abort());
  const offlinePage = await offline.newPage();
  await offlinePage.goto(base, { waitUntil: 'domcontentloaded' });
  await expect(offlinePage.locator('.cycle-state')).toContainText('Ciclo fechado');
  await expect(offlinePage.locator('.recommendation-panel')).toContainText(
    'Não foi possível consultar a PokéAPI.',
    { timeout: 15000 },
  );
  await offlinePage.getByRole('button', { name: 'Substituir Pokémon 1', exact: true }).click();
  await expect(offlinePage.getByRole('alert')).toBeVisible({ timeout: 15000 });
  await offlinePage.getByRole('button', { name: 'Fechar janela', exact: true }).click();
  await offlinePage.getByRole('button', { name: 'Otimizar equipe', exact: true }).click();
  await expect(offlinePage.locator('.plan-route')).toBeVisible();
  await offline.close();
  note('Falha de rede é tratada e o motor de combos continua independente da API');
  console.log('Todos os fluxos de navegador passaram.');
} finally {
  await browser.close();
}
