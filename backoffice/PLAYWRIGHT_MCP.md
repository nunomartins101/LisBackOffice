# Playwright MCP - LisBackOffice

Este documento explica como usar o Playwright MCP (Model Context Protocol) no projeto LisBackOffice.

## 📦 Instalação

O Playwright MCP já está instalado no projeto com as seguintes dependências:

- `@playwright/mcp` - Servidor MCP do Playwright
- `playwright` - Biblioteca principal do Playwright
- `@playwright/test` - Framework de testes do Playwright

## 🚀 Como Usar

### 1. Servidor MCP

Para iniciar o servidor Playwright MCP:

```bash
npm run playwright:mcp
```

Ou diretamente:

```bash
npx @playwright/mcp@latest
```

### 2. Testes Automatizados

#### Executar todos os testes:
```bash
npm run test:e2e
```

#### Interface visual dos testes:
```bash
npm run test:e2e:ui
```

#### Testes com navegador visível:
```bash
npm run test:e2e:headed
```

#### Debug dos testes:
```bash
npm run test:e2e:debug
```

### 3. Exemplo Personalizado

Para executar o exemplo personalizado:

```bash
# Teste da aplicação
npm run playwright:test

# Servidor MCP
npm run playwright:server
```

## 🔧 Configuração

### VS Code + GitHub Copilot

Para integrar com o GitHub Copilot no VS Code:

```bash
code --add-mcp '{"name":"playwright","command":"npx","args":["@playwright/mcp@latest"]}'
```

### Configuração do Playwright

O arquivo `playwright.config.js` contém a configuração principal:

- **Base URL**: `http://localhost:3000`
- **Navegadores**: Chrome, Firefox, Safari, Mobile
- **Servidor de desenvolvimento**: Inicia automaticamente com `npm run dev`

## 📁 Estrutura de Arquivos

```
backoffice/
├── playwright.config.js          # Configuração do Playwright
├── playwright-mcp-example.js     # Exemplo de uso do MCP
├── tests/                        # Diretório de testes
│   ├── example.spec.js          # Teste de exemplo
│   └── screenshots/             # Screenshots dos testes
└── package.json                 # Scripts npm
```

## 🧪 Exemplos de Testes

### Teste Básico

```javascript
const { test, expect } = require('@playwright/test');

test('homepage loads correctly', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/LisBackOffice/);
});
```

### Teste com Interações

```javascript
test('user can navigate to login', async ({ page }) => {
  await page.goto('/');
  await page.click('a[href="/auth/login"]');
  await expect(page).toHaveURL('/auth/login');
});
```

### Teste com Screenshots

```javascript
test('take screenshot', async ({ page }) => {
  await page.goto('/');
  await page.screenshot({ path: 'screenshot.png' });
});
```

## 🔍 Debugging

### Modo Debug

```bash
npm run test:e2e:debug
```

### Trace Viewer

Após executar testes, use o trace viewer:

```bash
npx playwright show-trace test-results/trace.zip
```

### Screenshots

Os screenshots são salvos automaticamente em:
- `test-results/` - Screenshots de falhas
- `tests/screenshots/` - Screenshots personalizados

## 📚 Recursos Adicionais

- [Documentação oficial do Playwright](https://playwright.dev/)
- [Playwright MCP no GitHub](https://github.com/microsoft/playwright-mcp)
- [Guia de testes E2E](https://playwright.dev/docs/intro)

## 🐛 Solução de Problemas

### Erro de navegadores não instalados

```bash
npx playwright install
```

### Erro de permissões (Windows)

Execute o PowerShell como administrador.

### Porta 3000 em uso

O Playwright aguarda automaticamente o servidor de desenvolvimento. Se necessário, altere a porta no `playwright.config.js`.
