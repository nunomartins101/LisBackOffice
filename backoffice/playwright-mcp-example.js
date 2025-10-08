#!/usr/bin/env node

/**
 * Exemplo de uso do Playwright MCP no projeto LisBackOffice
 * 
 * Este arquivo demonstra como usar o Playwright MCP para automatizar
 * testes e interações com o navegador.
 */

const { spawn } = require('child_process');
const path = require('path');

// Configuração do servidor MCP Playwright
const mcpConfig = {
  name: 'playwright',
  command: 'npx',
  args: ['@playwright/mcp@latest'],
  env: {
    NODE_ENV: 'development'
  }
};

/**
 * Inicia o servidor Playwright MCP
 */
function startPlaywrightMCPServer() {
  console.log('🚀 Iniciando servidor Playwright MCP...');
  
  const server = spawn(mcpConfig.command, mcpConfig.args, {
    stdio: 'inherit',
    env: { ...process.env, ...mcpConfig.env },
    cwd: process.cwd()
  });

  server.on('error', (error) => {
    console.error('❌ Erro ao iniciar servidor MCP:', error);
  });

  server.on('close', (code) => {
    console.log(`📝 Servidor MCP finalizado com código: ${code}`);
  });

  return server;
}

/**
 * Exemplo de uso do Playwright para testar a aplicação
 */
async function testApplication() {
  const { chromium } = require('playwright');
  
  console.log('🌐 Iniciando teste da aplicação...');
  
  const browser = await chromium.launch({ 
    headless: false, // Mostrar o navegador
    slowMo: 1000 // Desacelerar ações para visualização
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // Navegar para a aplicação local
    await page.goto('http://localhost:3000');
    
    // Aguardar o carregamento da página
    await page.waitForLoadState('networkidle');
    
    // Verificar se a página carregou corretamente
    const title = await page.title();
    console.log(`📄 Título da página: ${title}`);
    
    // Exemplo: clicar em um botão (ajuste conforme sua aplicação)
    // await page.click('button[data-testid="login-button"]');
    
    // Tirar screenshot
    await page.screenshot({ path: 'test-screenshot.png' });
    console.log('📸 Screenshot salvo como test-screenshot.png');
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  } finally {
    await browser.close();
  }
}

/**
 * Função principal
 */
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--server')) {
    // Iniciar apenas o servidor MCP
    startPlaywrightMCPServer();
  } else if (args.includes('--test')) {
    // Executar teste da aplicação
    await testApplication();
  } else {
    console.log(`
🎭 Playwright MCP - LisBackOffice

Comandos disponíveis:
  node playwright-mcp-example.js --server    Inicia o servidor MCP
  node playwright-mcp-example.js --test      Executa teste da aplicação

Para usar com GitHub Copilot no VS Code:
  code --add-mcp '{"name":"playwright","command":"npx","args":["@playwright/mcp@latest"]}'

Para mais informações, consulte:
  https://github.com/microsoft/playwright-mcp
    `);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  startPlaywrightMCPServer,
  testApplication
};
