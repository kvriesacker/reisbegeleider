# Reisbegeleider – werkafspraken voor Claude

Portaal voor het beheer van reisbegeleiders en reizen. Monorepo met npm workspaces.

## Structuur

```
apps/web/   Angular 22 (standalone components, signals, httpResource). Deploy: Vercel
apps/api/   NestJS 12 (ESM) + Prisma 7 (PostgreSQL via @prisma/adapter-pg). Deploy: Render
  prisma/schema.prisma   datamodel  ·  prisma/migrations/  ·  prisma/seed.ts (fictieve demodata)
.github/workflows/ci.yml    PR + main: build/lint/test; op main daarna `prisma migrate deploy` op productie
.github/workflows/seed.yml  handmatig: productie-DB wissen en demodata laden
render.yaml                 Render Blueprint voor de API
apps/web/vercel.json        Vercel-config; herschrijft /api/* naar de Render-API
docs/DEPLOY.md              eenmalige setup van Neon, Render, Vercel en GitHub
```

De web-app roept de API altijd aan via relatieve `/api/...` URL's: lokaal via de Angular dev-proxy
(`apps/web/proxy.conf.json`), in productie via de Vercel-rewrite. Geen API-URL's hardcoden in Angular.

## Commando's (vanuit de repo-root)

```bash
npm install                 # installeert alles en draait `prisma generate`
npm run dev:api             # NestJS op :3000 (vereist apps/api/.env)
npm run dev:web             # Angular op :4200, proxy /api -> :3000
npm run db:migrate -- --name <beschrijving>   # nieuwe migratie maken na schemawijziging
npm run db:seed             # demodata laden (WIST bestaande data)
npm run verify              # prisma generate + build + test + lint: moet groen zijn vóór elke push
npm run test:e2e -w @reisbegeleider/api       # API-tests tegen een geseede lokale DB
```

Lokale Postgres: `docker run -d --name pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=reisbegeleider -p 5432:5432 postgres:16`
en `cp apps/api/.env.example apps/api/.env`.

## Werkwijze

1. Werk op een feature branch, open een PR naar `main`. CI moet groen zijn; Vercel maakt een preview-URL.
2. Merge naar `main` = productie-deploy:
   GitHub Actions (verify → migrate) → Render deployt de API zodra de checks groen zijn → Vercel deployt de web-app.
3. Draai `npm run verify` vóór je pusht. Bij API-wijzigingen ook de e2e-tests.

## Regels

- **Schemawijziging** = `apps/api/prisma/schema.prisma` aanpassen én `npm run db:migrate -- --name ...` draaien,
  en de gegenereerde map in `prisma/migrations/` mee committen. Nooit bestaande migraties wijzigen.
  CI faalt als schema en migraties niet overeenkomen.
- Migraties moeten **achterwaarts compatibel** zijn: Vercel kan de nieuwe frontend live zetten vóór Render de nieuwe API draait,
  en de oude API draait nog even tegen het gemigreerde schema. Eerst kolom toevoegen (nullable/default), later pas oude verwijderen.
- Pas een endpoint en de bijhorende Angular-code aan in **dezelfde commit**. Types in `apps/web/src/app/core/models.ts`
  volgen het Prisma-schema.
- **Geen secrets committen.** Nieuwe env-variabelen: toevoegen aan `apps/api/.env.example` met uitleg, en in
  `docs/DEPLOY.md` vermelden waar ze gezet moeten worden (Render / GitHub Actions secrets).
- UI-teksten zijn Nederlands (Vlaams). Code, identifiers en commits in het Engels.
- Angular: standalone components, `ChangeDetectionStrategy.OnPush`, signals/`computed`, `httpResource` voor reads,
  `ApiService` voor writes. Globale stijlen in `apps/web/src/styles.css` (CSS-variabelen voor thema's).
- NestJS: controllers onder `apps/api/src/<domein>/`, Prisma via de globale `PrismaService`, alle routes onder `/api`.
  Gebruik `.js`-extensies in relatieve imports (ESM).
