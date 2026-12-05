# Sistema de Verificação de Patrimônio

Aplicação Next.js para conduzir inventários patrimoniais: abrir salas, conferir e cadastrar equipamentos (com leitura de código de barras/QR Code pela câmera), recolher salas, fechar/reabrir inventários e exportar planilhas.

## Primeiros passos

```bash
npm install          # também copia o leitor de códigos (WASM) para public/wasm
npm run db:migrate   # aplica database/migrations no banco do .env.local
npm run dev
```

Variáveis em `.env.local`:

| Variável          | Uso                                                        |
| ----------------- | ---------------------------------------------------------- |
| `DATABASE_URL`    | Conexão com o PostgreSQL (Neon)                            |
| `UPDATE_PASSWORD` | Editar equipamentos, recolher/reabrir salas, reabrir inventário |
| `DELETE_PASSWORD` | Excluir equipamentos                                       |

## Banco de dados

As migrações em `database/migrations` são idempotentes e executadas em ordem por `npm run db:migrate`.

- **Recolhimento por inventário**: a tabela `inventario_salas_recolhidas` guarda quais salas cada inventário já recolheu. O catálogo de salas é compartilhado; a coluna legada `salas.recolhida` não é mais usada.
- **Busca**: índices GIN trigram (`pg_trgm`) em nome, patrimônio e número de série aceleram buscas por trecho (`ILIKE '%termo%'`).

## Leitura de códigos pela câmera

Usa a Barcode Detection API nativa quando disponível e, nos demais navegadores, o ponyfill `barcode-detector` (ZXing em WebAssembly), servido localmente de `/wasm`. A câmera só funciona em contexto seguro (HTTPS ou `localhost`).

## API

| Método | Rota                                 | Descrição                                      |
| ------ | ------------------------------------ | ---------------------------------------------- |
| GET    | `/api/inventarios`                   | Lista inventários com totais                   |
| POST   | `/api/inventarios`                   | Cria inventário                                |
| GET    | `/api/inventarios/:id`               | Inventário completo (salas e equipamentos)     |
| PATCH  | `/api/inventarios/:id`               | Edita, finaliza (`finalizar`) ou reabre (`reabrir` + senha) |
| GET    | `/api/inventarios/:id/busca`         | Busca: `q` (mín. 2 caracteres) e `campo` = `todos`, `nome`, `patrimonio` ou `serie` |
| GET    | `/api/inventarios/:id/exportar`      | Planilha `.xlsx` (Equipamentos, Salas, Resumo) |
| POST   | `/api/registros`                     | Cadastra equipamentos em uma sala              |
| PUT    | `/api/registros/:id`                 | Edita equipamento (senha)                      |
| DELETE | `/api/registros/:id`                 | Exclui equipamento (senha)                     |
| POST   | `/api/salas`                         | Cadastra sala                                  |
| PATCH  | `/api/salas/:id`                     | Recolhe ou reabre a sala em um inventário (senha) |
