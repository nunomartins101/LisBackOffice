# Script para obter a Service Role Key do Supabase
# Execute com: .\get-service-key.ps1

Write-Host "Para obter a Service Role Key do Supabase:" -ForegroundColor Green
Write-Host ""
Write-Host "1. Acesse o dashboard do Supabase: https://supabase.com/dashboard" -ForegroundColor Yellow
Write-Host "2. Selecione o projeto: pgupjxuwxsqvlaleixrw" -ForegroundColor Yellow
Write-Host "3. Vá para: Project Settings > API" -ForegroundColor Yellow
Write-Host "4. Copie a 'service_role' key (não a 'anon' key)" -ForegroundColor Yellow
Write-Host "5. Adicione ao arquivo .env.local:" -ForegroundColor Yellow
Write-Host "   SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key_aqui" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️  IMPORTANTE: A service role key tem permissões administrativas completas!" -ForegroundColor Red
Write-Host "   Mantenha-a segura e nunca a exponha no frontend." -ForegroundColor Red
Write-Host ""
Write-Host "Depois de configurar, reinicie o servidor: npm run dev" -ForegroundColor Green















