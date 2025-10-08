// @ts-check
const { test, expect } = require('@playwright/test');

test('homepage loads correctly', async ({ page }) => {
  await page.goto('/');
  
  // Verificar se a página carregou
  await expect(page).toHaveTitle(/LisBackOffice/);
  
  // Verificar se elementos importantes estão presentes
  await expect(page.locator('body')).toBeVisible();
});

test('navigation works', async ({ page }) => {
  await page.goto('/');
  
  // Aguardar o carregamento da página
  await page.waitForLoadState('networkidle');
  
  // Verificar se a página principal carregou
  await expect(page.locator('body')).toBeVisible();
  
  // Tirar screenshot para debug
  await page.screenshot({ path: 'tests/screenshots/homepage.png' });
});

test('login page accessibility', async ({ page }) => {
  await page.goto('/auth/login');
  
  // Verificar se a página de login carregou
  await expect(page.locator('body')).toBeVisible();
  
  // Verificar se há elementos de formulário
  const formElements = page.locator('form, input, button');
  await expect(formElements.first()).toBeVisible();
});
