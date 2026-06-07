# Alterações na API - Implementação de Multi-Tenancy (Modelo SaaS)

Nesta etapa, reestruturamos o banco de dados e as regras de negócio para suportar o formato **SaaS (Software as a Service)**, onde múltiplos "Donos" podem existir no mesmo sistema de forma isolada. 

Cada dono terá acesso **exclusivo** aos seus próprios funcionários, clientes e fiados, garantindo total privacidade e segurança dos dados.

## 1. Banco de Dados (Migração)
Foi executado um script de migração no banco de dados para adicionar a coluna `id_dono` a todas as entidades principais. 

> [!IMPORTANT]
> A tabela `usuarios` foi limpa temporariamente e de forma intencional antes dessa migração. Agora, ela está preparada para o novo formato SaaS onde o cadastro de Donos é livre.

- **`usuarios`**: Adicionado `id_dono` (referenciando o próprio ID para Donos, ou o ID do dono correspondente para Funcionários).
- **`clientes`**: Adicionado `id_dono`.
- **`fiados`**: Adicionado `id_dono`.
- **`logs`**: Adicionado `id_dono`.

## 2. Regras de Negócio e Controladores
Atualizamos o comportamento de cadastro e login para adequar a regra: *"O funcionário tem um dono, mas um dono pode ter vários funcionários"*.

### Cadastro (`AuthController.ts`)
- **Liberação de Donos**: A trava que impedia a criação de novos usuários `DONO` foi removida. Agora, pela tela inicial pública, **qualquer pessoa** pode criar o seu próprio cadastro de Dono.
- **Vínculo do Funcionário**: Quando um Dono (logado) cadastra um novo `FUNCIONARIO` via painel, o sistema captura automaticamente o ID do Dono logado e salva na coluna `id_dono` do funcionário.
- **Geração de Tokens**: O `id_dono` agora é embutido diretamente no token JWT (`gerarToken`). Isso significa que a cada requisição que a API receber, ela já sabe exatamente a qual "Loja/Dono" aquela requisição pertence.

### Login (`AuthController.ts`)
- **Acesso de Funcionários**: A trava que bloqueava o login de funcionários foi removida (já que você informou que "o funcionário loga, mas não faz cadastro").
- **Validação Automática**: Ao logar, a API identifica se o usuário é `DONO` (neste caso o `id_dono` é ele mesmo) ou `FUNCIONARIO` (neste caso, o `id_dono` do token puxa a referência do chefe dele).

## 3. Modelos e DTOs (Data Transfer Objects)
Atualizamos as tipagens do TypeScript (TS) para aceitar os novos dados:
- Modificado o `Usuario.ts` e o `Log.ts` para exigirem a propriedade `id_dono` no momento de construir um objeto.
- Adicionado `id_dono` nos DTOs de criação, edição e resposta em `UsuarioDto.ts` e `LogDto.ts`.

## 4. Status de Isolamento de Dados (Multi-Tenancy)
- [x] **Clientes**: Todos os endpoints e funções de banco agora validam e filtram pelo `id_dono`.
- [x] **Fiados**: Todos os endpoints e funções de banco agora validam e filtram pelo `id_dono`.
- [x] **Usuários**: A lista de funcionários e a edição/exclusão também respeitam as regras hierárquicas.
- [x] **Logs**: O registro de logs captura e salva o `id_dono` corretamente em cada ação realizada.

O sistema de isolamento de dados foi 100% implementado. O funcionário só vê e altera dados referentes ao seu respectivo dono, e donos não têm acesso aos dados de outros donos.
