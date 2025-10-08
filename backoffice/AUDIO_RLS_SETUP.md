# Configuração das Políticas RLS para o Bucket "Audio"

Este documento explica como configurar as políticas de Row Level Security (RLS) para o bucket "Audio" do Supabase Storage, igual ao que foi feito para o bucket "Text".

## Pré-requisitos

1. **Supabase Project**: Ter um projeto Supabase configurado
2. **Storage Enabled**: Storage deve estar ativado no projeto
3. **Bucket "Audio"**: O bucket "Audio" deve existir no projeto

## Configuração das Políticas RLS

### 1. Aceder ao Dashboard do Supabase

1. Vai para [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Seleciona o teu projeto
3. Vai para **Storage** no menu lateral

### 2. Verificar o Bucket "Audio"

1. Na secção Storage, verifica se existe um bucket chamado "Audio"
2. Se não existir, cria-o com estas configurações:
   - **Name**: `Audio`
   - **Public bucket**: ✅ Ativado
   - **File size limit**: 50MB (ou o limite que preferires)

### 3. Configurar as Políticas RLS

#### Política 1: Permitir Inserção (INSERT)

```sql
-- Permitir que utilizadores autenticados insiram ficheiros
CREATE POLICY "Allow authenticated users to insert audio files" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'Audio' AND
  auth.uid() IS NOT NULL
);
```

#### Política 2: Permitir Seleção (SELECT) - Leitura Pública

```sql
-- Permitir que qualquer pessoa leia ficheiros de áudio (bucket público)
CREATE POLICY "Allow public read access to audio files" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'Audio');
```

#### Política 3: Permitir Atualização (UPDATE)

```sql
-- Permitir que utilizadores autenticados atualizem os seus próprios ficheiros
CREATE POLICY "Allow authenticated users to update their audio files" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'Audio' AND
  auth.uid() IS NOT NULL
)
WITH CHECK (
  bucket_id = 'Audio' AND
  auth.uid() IS NOT NULL
);
```

#### Política 4: Permitir Eliminação (DELETE)

```sql
-- Permitir que utilizadores autenticados eliminem os seus próprios ficheiros
CREATE POLICY "Allow authenticated users to delete their audio files" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'Audio' AND
  auth.uid() IS NOT NULL
);
```

### 4. Aplicar as Políticas via SQL Editor

1. No dashboard do Supabase, vai para **SQL Editor**
2. Cria uma nova query
3. Copia e cola todas as políticas acima
4. Executa a query

### 5. Verificar as Políticas

1. Vai para **Storage** > **Policies**
2. Verifica se as políticas foram criadas corretamente
3. As políticas devem aparecer na lista com os nomes especificados

## Estrutura das Políticas

### Inserção (INSERT)
- **Objetivo**: Permitir upload de ficheiros de áudio
- **Quem**: Utilizadores autenticados
- **Condição**: Bucket "Audio" e utilizador autenticado

### Leitura (SELECT)
- **Objetivo**: Permitir acesso público aos ficheiros
- **Quem**: Qualquer pessoa (público)
- **Condição**: Bucket "Audio"

### Atualização (UPDATE)
- **Objetivo**: Permitir edição de metadados
- **Quem**: Utilizadores autenticados
- **Condição**: Bucket "Audio" e utilizador autenticado

### Eliminação (DELETE)
- **Objetivo**: Permitir remoção de ficheiros
- **Quem**: Utilizadores autenticados
- **Condição**: Bucket "Audio" e utilizador autenticado

## Teste das Políticas

### 1. Teste de Upload
- Tenta fazer upload de um ficheiro de áudio
- Deve funcionar para utilizadores autenticados
- Deve falhar para utilizadores não autenticados

### 2. Teste de Leitura
- Tenta aceder a um ficheiro de áudio via URL
- Deve funcionar para qualquer pessoa
- Não deve requerer autenticação

### 3. Teste de Eliminação
- Tenta eliminar um ficheiro de áudio
- Deve funcionar para utilizadores autenticados
- Deve falhar para utilizadores não autenticados

## Troubleshooting

### Erro: "new row violates row-level security policy"
- **Causa**: Política de inserção não configurada corretamente
- **Solução**: Verificar se a política INSERT foi criada e aplicada

### Erro: "permission denied for table storage.objects"
- **Causa**: RLS não está ativado ou políticas muito restritivas
- **Solução**: Verificar se RLS está ativado e políticas estão corretas

### Erro: "bucket not found"
- **Causa**: Bucket "Audio" não existe
- **Solução**: Criar o bucket "Audio" no Storage

## Notas Importantes

1. **Bucket Público**: O bucket "Audio" deve estar marcado como público para permitir leitura sem autenticação
2. **Autenticação**: Todas as operações de escrita (INSERT, UPDATE, DELETE) requerem autenticação
3. **Segurança**: As políticas garantem que apenas utilizadores autenticados podem modificar ficheiros
4. **Compatibilidade**: Estas políticas são compatíveis com o sistema de upload existente

## Verificação Final

Após configurar todas as políticas, testa:

1. ✅ Upload de ficheiro de áudio (utilizador autenticado)
2. ✅ Leitura de ficheiro de áudio (público)
3. ✅ Eliminação de ficheiro de áudio (utilizador autenticado)
4. ❌ Upload sem autenticação (deve falhar)
5. ❌ Eliminação sem autenticação (deve falhar)

Se todos os testes passarem, as políticas RLS estão configuradas corretamente!
