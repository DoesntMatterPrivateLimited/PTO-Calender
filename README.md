# pto-calender

A minimal next app with Prisma 8 and Prisma Composer.

## Run locally

```bash
bun run dev:composer
```

This builds the app and starts it with Composer. PostgreSQL projects get a local Prisma Postgres database and apply the committed migrations automatically.

## Deploy

```bash
bun run deploy
```

The deploy script builds the framework output, provisions Prisma Postgres when selected, applies migrations, and deploys the app to Prisma Compute.

A deploy migrates the production database to the `production` ref, `migrations/app/refs/production.json`. `prisma dev` and preview deploys migrate to the contract you last emitted, so they need a planned migration that ends at it. To give another environment, such as staging, its own ref, see [Deploying with Composer](https://docs.prisma.io/docs/composer/deploying).

The starter users are inserted idempotently from `src/prisma/seed.ts` on the first database query through the Composer service binding.


## Prisma

- Contract: `src/prisma/contract.prisma`
- Prisma and Composer config: `prisma.config.ts`
- Composer app: `module.ts` and `service.ts`

After changing the contract, emit it:

```bash
bun run contract:emit
```

Plan a migration from the contract the production ref points at to the new contract. The command prints the migration directory it writes:

```bash
bun prisma migration plan --name <change-name> --from production
```

Point the production ref at that directory, so the next deploy migrates production to it:

```bash
bun prisma migration ref set production <migration-directory>
```

Commit the contract and the `migrations/` folder together.

To use the framework's development server directly, run `bun run dev`. This direct mode requires `DATABASE_URL`.
