# Sistema de Verificação de Patrimônio

Aplicação web para conduzir inventários patrimoniais sala por sala: registrar os equipamentos encontrados em cada ambiente, ler etiquetas pela câmera do celular, acompanhar o andamento e exportar o resultado em planilha.

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-00e599?logo=postgresql&logoColor=white)
![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)

## Funcionalidades

- **Inventários**: crie, acompanhe, finalize e reabra inventários. A tela inicial separa os que estão em andamento dos finalizados e mostra o progresso de cada um.
- **Salas**: catálogo de salas por prédio e andar, compartilhado entre inventários. Cada inventário marca as próprias salas como recolhidas e pode reabri-las.
- **Equipamentos**: cadastro em sequência com número de patrimônio, número de série e nome. É possível editar e excluir registros, e o patrimônio não se repete dentro de um inventário.
- **Leitura pela câmera**: preenche patrimônio ou número de série a partir de código de barras ou QR Code, com suporte a lanterna quando o aparelho permite.
- **Busca**: encontra equipamentos por nome, patrimônio ou número de série dentro do inventário e mostra em qual sala estão.
- **Exportação**: gera uma planilha `.xlsx` com as abas Equipamentos, Salas e Resumo, em qualquer estado do inventário.
- **Proteção por senha**: edição, exclusão e reabertura exigem senhas definidas no servidor.

## Tecnologias

- [Next.js 16](https://nextjs.org) (App Router, Route Handlers, Cache Components) e React 19
- TypeScript e Tailwind CSS 4
- PostgreSQL no [Neon](https://neon.tech), acessado com `@neondatabase/serverless`
- [`barcode-detector`](https://github.com/Sec-ant/barcode-detector) (ZXing em WebAssembly) para a leitura de códigos
- [`write-excel-file`](https://gitlab.com/catamphetamine/write-excel-file) para a geração das planilhas
- [Lucide](https://lucide.dev) para os ícones

## Requisitos

- Node.js 20.9 ou superior
- Um banco PostgreSQL no Neon. O plano gratuito é suficiente.

## Como rodar localmente

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/Isaac-Savioli/sistema_de_registro_de_patrimonio.git
   cd sistema_de_registro_de_patrimonio
   npm install
   ```

   O `npm install` também copia o leitor de códigos (WASM) para `public/wasm`.

2. Crie o arquivo `.env.local` a partir do exemplo e preencha os valores:

   ```bash
   cp .env.example .env.local
   ```

   | Variável          | Uso                                                                  |
   | ----------------- | -------------------------------------------------------------------- |
   | `DATABASE_URL`    | String de conexão do banco no Neon                                   |
   | `UPDATE_PASSWORD` | Senha para editar equipamentos, recolher/reabrir salas e reabrir inventários |
   | `DELETE_PASSWORD` | Senha para excluir equipamentos                                      |

3. Crie as tabelas no banco:

   ```bash
   npm run db:migrate
   ```

4. Inicie o servidor de desenvolvimento e acesse <http://localhost:3000>:

   ```bash
   npm run dev
   ```

### Scripts

| Comando              | Descrição                                          |
| -------------------- | -------------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento                        |
| `npm run build`      | Build de produção                                  |
| `npm start`          | Servidor de produção (após o build)                |
| `npm run lint`       | Verificação com ESLint                             |
| `npm run db:migrate` | Aplica as migrações no banco do `.env.local`       |

## Banco de dados

As migrações ficam em [`database/migrations`](database/migrations) e são executadas em ordem alfabética. Todas são idempotentes, então rodar `npm run db:migrate` de novo é seguro.

| Migração                                     | O que faz                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------- |
| `000_esquema_inicial.sql`                    | Cria as tabelas `salas`, `inventarios` e `registros`                          |
| `001_recolhimento_por_inventario_e_busca.sql` | Adiciona o número de série, o recolhimento de salas por inventário e os índices de busca |

Modelo de dados:

- **`salas`**: catálogo de salas. O Prédio 1 tem apenas o térreo, e o Prédio 2 tem o 1º e o 2º andar. Para mudar essa regra, ajuste a constraint `salas_predio_andar_check` e o mapa `ANDARES_POR_PREDIO` em [`src/lib/localizacao.ts`](src/lib/localizacao.ts).
- **`inventarios`**: cada levantamento, com status `em_andamento` ou `finalizado`.
- **`registros`**: equipamentos encontrados em uma sala durante um inventário.
- **`inventario_salas_recolhidas`**: quais salas cada inventário já recolheu.

A busca usa índices GIN com `pg_trgm` para consultas por trecho (`ILIKE '%termo%'`) e ordena os resultados por relevância: correspondência exata, depois início do texto e depois qualquer trecho.

## Leitura de códigos pela câmera

O leitor usa a [Barcode Detection API](https://developer.mozilla.org/docs/Web/API/Barcode_Detection_API) nativa quando o navegador oferece (Chrome no Android e no macOS). Nos demais navegadores usa o ZXing em WebAssembly, servido pelo próprio app em `/wasm`, sem depender de CDN.

Formatos aceitos: QR Code, Data Matrix, Code 128, Code 39, Code 93, Codabar, ITF, EAN-13, EAN-8, UPC-A e UPC-E.

> A câmera só funciona em contexto seguro: HTTPS ou `localhost`. Para testar no celular durante o desenvolvimento, use um túnel HTTPS ou faça o deploy.

## Estrutura do projeto

```text
database/migrations/   Migrações SQL
scripts/               Migração do banco e cópia do WASM do leitor
src/
  app/                 Páginas e rotas da API (App Router)
  components/
    inventarios/       Telas e modais de inventário, salas e equipamentos
    layout/            Navbar e rodapé
    ui/                Componentes base (modal, toast, scanner, progresso)
  hooks/               Hooks de dados
  lib/                 Banco, validação da API, formatação e leitor de códigos
  types/               Tipos compartilhados
```

## API

Todas as rotas recebem e devolvem JSON, exceto a exportação, que devolve um arquivo `.xlsx`. Em caso de erro, a resposta traz `{ "erro": "mensagem" }` com o status HTTP correspondente.

| Método | Rota                            | Descrição                                                                  |
| ------ | ------------------------------- | -------------------------------------------------------------------------- |
| GET    | `/api/inventarios`              | Lista os inventários com totais                                            |
| POST   | `/api/inventarios`              | Cria um inventário                                                         |
| GET    | `/api/inventarios/:id`          | Inventário completo, com salas e equipamentos                              |
| PATCH  | `/api/inventarios/:id`          | Edita, finaliza (`finalizar`) ou reabre (`reabrir` + senha)                |
| GET    | `/api/inventarios/:id/busca`    | Busca por `q` (mínimo de 2 caracteres) e `campo` (`todos`, `nome`, `patrimonio` ou `serie`) |
| GET    | `/api/inventarios/:id/exportar` | Planilha `.xlsx` do inventário                                             |
| POST   | `/api/registros`                | Cadastra equipamentos em uma sala                                          |
| PUT    | `/api/registros/:id`            | Edita um equipamento (senha)                                               |
| DELETE | `/api/registros/:id`            | Exclui um equipamento (senha)                                              |
| POST   | `/api/salas`                    | Cadastra uma sala                                                          |
| PATCH  | `/api/salas/:id`                | Recolhe ou reabre uma sala em um inventário (senha)                        |

## Deploy

O projeto funciona em qualquer plataforma com suporte a Next.js, como a [Vercel](https://vercel.com):

1. Importe o repositório na plataforma.
2. Configure `DATABASE_URL`, `UPDATE_PASSWORD` e `DELETE_PASSWORD` nas variáveis de ambiente.
3. Rode `npm run db:migrate` uma vez apontando para o banco de produção.

O `postinstall` copia o WASM do leitor durante o build, então não há nenhum passo extra.

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).

Desenvolvido por Isaac Savioli.
