# Live gaan: eenmalige setup

Alles is gratis te starten. Volg de stappen in deze volgorde; reken op 20–30 minuten.
Claude heeft geen toegang tot deze accounts en heeft dat ook niet nodig: secrets staan alleen bij Neon, Render, Vercel en GitHub.

## 1. Database: Neon

1. Maak een account op <https://neon.tech> en een project `reisbegeleider` (regio: Frankfurt, `aws-eu-central-1`).
2. Kopieer onder **Connect** twee connection strings:
   - **Pooled** (host bevat `-pooler`) → voor de API op Render
   - **Direct** (zonder `-pooler`) → voor migraties in GitHub Actions

## 2. GitHub: secret voor migraties

1. Repo → **Settings → Environments → New environment** `production`.
2. Voeg in die environment een secret toe: `DATABASE_URL` = de **direct** Neon-string.
3. (Aanrader) **Settings → Branches → Add rule** voor `main`: "Require status checks to pass" → `Build, lint & test`.

## 3. Database vullen (optioneel, voor een gevuld dashboard)

Deze workflow verschijnt pas onder **Actions** zodra hij op `main` staat, dus na het mergen van de setup-PR.
Zet eerst het secret uit stap 2, dan slaagt de migratie die bij de merge meteen draait.

Repo → **Actions → Seed demo data → Run workflow**, typ `wis-en-vul`. Dit maakt de tabellen aan en laadt de fictieve demodata.
(Zonder deze stap maakt de eerste push naar `main` de tabellen leeg aan.)

## 4. API: Render

1. Account op <https://render.com>, koppel GitHub en geef toegang tot `reisbegeleider`.
2. **New → Blueprint**, kies deze repo. Render leest `render.yaml`.
3. Vul bij `DATABASE_URL` de **pooled** Neon-string in en klik **Apply**.
4. Controleer dat de service `reisbegeleider-api` heet. De URL wordt dan `https://reisbegeleider-api.onrender.com`.
   Krijg je een andere URL (naam bezet), pas dan de `destination` in `apps/web/vercel.json` aan.
5. Test: `https://reisbegeleider-api.onrender.com/api/health` → `{"status":"ok"}`.

Let op: het gratis plan slaapt na ~15 min zonder verkeer; de eerste request daarna duurt ~30–60 s.

## 5. Web: Vercel

1. Account op <https://vercel.com>, **Add New → Project**, importeer `reisbegeleider`.
2. **Root Directory**: `apps/web`. De rest komt uit `apps/web/vercel.json`. Laat "Include files outside the root directory" aan.
3. **Deploy**. Je krijgt een URL zoals `https://reisbegeleider.vercel.app`: dat is je live site.

## Daarna: de continue cyclus

```
feature branch → PR  ─┬─ GitHub Actions: build, lint, unit + e2e tests
                      └─ Vercel: preview-URL van de frontend
merge naar main      ─┬─ GitHub Actions: verify → prisma migrate deploy (Neon)
                      ├─ Render: deployt API zodra alle checks groen zijn
                      └─ Vercel: deployt frontend naar productie
```

Vraag Claude in dit project om een wijziging; Claude maakt een branch en PR, jij reviewt de preview en merget.

## Later (optioneel)

- **Neon-branch per PR**: Neon's GitHub-integratie of `neondatabase/create-branch-action` voor een aparte DB per PR.
- **Eigen domein**: in Vercel → Domains.
- **Login**: het portaal heeft nog geen authenticatie. Zet geen echte persoonsgegevens online voordat dat er is.
