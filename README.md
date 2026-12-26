# Mini Morning Brief

Add stocks to a watchlist and get a short brief for each one, based on end-of-day prices. The brief only reports numbers and flags. It gives no advice or predictions.

**Live app:** _add the Vercel link here_

## What's in the repo

| Folder | What it is |
| --- | --- |
| `importer/` | Node.js (TypeScript) script that loads `data/prices.csv` into PostgreSQL |
| `api/` | NestJS API. Migrations live in `api/migrations`, the brief engine in `api/src/brief/engine` |
| `web/` | Next.js app with two pages: the brief and the watchlist |
| `data/` | The sample CSV, unchanged |

## Run it

You need Docker. To run the pieces outside Docker you need Node.js 24 or newer.

```bash
docker compose up --build
```

That starts PostgreSQL, the API (which applies the migrations on start), runs the importer once, then starts the web app.

- Web app: http://localhost:3000
- API: http://localhost:4000

The watchlist starts empty, so open the Watchlist page and add a few stocks first.

Ports and database credentials can be changed by copying `.env.example` to `.env`. Nothing in there is required.

### Running the pieces without Docker

Each folder has its own `.env.example`. You still need a PostgreSQL to point at; `docker compose up db` gives you one on port 5433.

```bash
# API
cd api
cp .env.example .env
npm ci
npm run migrate:up
npm run start:dev

# Importer
cd importer
cp .env.example .env
npm ci
npm start                          # defaults to ../data/prices.csv
npm start -- --file other.csv      # or point it at another file

# Web
cd web
cp .env.example .env.local
npm ci
npm run dev
```

### Tests

```bash
cd api && npm test          # brief engine: calculations, every flag rule, ordering, sentence
cd importer && npm test     # CSV reading, row validation and duplicate handling
```

GitHub Actions runs both, plus lint, type-check and the web build, on every push to `main` and on pull requests.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/instruments` | All stocks that have been imported |
| GET | `/watchlist` | Stocks on the watchlist |
| POST | `/watchlist` | Body `{ "symbol": "ALPHAENG" }`. 404 for an unknown symbol, 409 if it is already there |
| DELETE | `/watchlist/:symbol` | 204 on success, 404 if it was not on the list |
| GET | `/brief?date=YYYY-MM-DD` | `date` is optional and defaults to the latest date in the data |

Symbols are trimmed and upper-cased, so `alphaeng` works.

Errors look like this. For validation errors (400) `message` is a list.

```json
{ "statusCode": 404, "error": "Not Found", "message": "No price data for 2026-12-19. Data is available from 2026-09-21 to 2026-12-17." }
```

`/brief` returns 400 for a date that is not a real `YYYY-MM-DD` date (for example `2026-13-01`) and 404 for a valid date on which no stock has data.

## How the bad rows are handled

The sample file has 445 data rows. The importer keeps 441 and skips 4:

| Line | Problem | What happens |
| --- | --- | --- |
| 145 | BHARATCHEM 2026-12-11, volume is blank | Skipped. Line 176 has a complete row for the same day, and that one is loaded |
| 153 | ALPHAENG 2026-11-04, identical copy of line 7 | Skipped as an exact duplicate |
| 322 | CORALBANK, date is `2026-13-01` | Skipped. There is no month 13 and no way to know what was meant |
| 395 | EVERGREENFMCG 2026-12-04, close is `-5` and high is below low | Skipped. Line 177 has a sane row for the same day |

I skip bad rows and log them, I don't try to repair them. If I guessed a volume or a date, the brief would show a number nobody reported. Losing a day is the smaller problem: the 20-day window just reaches back one day further.

A row is skipped when:

- a column is empty
- the date is not a real `YYYY-MM-DD` date
- a price is not a number, or is zero or negative
- `high` is below open, close or low, or `low` is above open or close
- volume is not a whole number (zero is allowed)

If the same symbol and date appears twice, an exact copy is dropped. If two valid rows disagree, the first one in the file wins and the other is logged as a conflict. That doesn't happen in the sample file.

Every skipped row is logged with its line number, the reason and the raw content:

```
WARNING line 322 skipped: invalid date '2026-13-01' | 2026-13-01,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1400000
INFO prices.csv: 445 rows read, 441 valid, 4 skipped. daily_prices: 441 new, 0 already present, 441 total.
```

Running the import again doesn't create duplicates. The primary key on `daily_prices` is `(symbol, trade_date)` and the importer upserts on it, all in one transaction. If a corrected file is imported later, the new values replace the old ones. The table also has check constraints on prices and volume as a second line of defence.

## Design decisions

- **Brief engine:** plain functions that take a list of prices and return a card. No database or NestJS in there, so the tests just build a price history in memory.
- **Decimals:** the facts are calculated with `decimal.js`. With normal floats, a move from 1.10 to 1.155 comes out as 4.999999999999994% and would miss the 5% flag. Flags use the unrounded value, so a 4.996% move is displayed as 5.00% but is still a "Notable move".
- **Previous 20 days:** counted per stock. If a stock didn't trade on a day, that day isn't part of its window.
- **Stock with no row on the brief date:** the assignment doesn't cover this. I show a card saying there is no price for that date. Showing an older close under "Data as of 17 Dec" would be misleading.
- **Card order:** flag level, then size of the move. Stocks without a day change go last, and ties are sorted by symbol.
- **No ORM:** there are three tables and a few queries. I used `pg` with SQL migrations (`node-pg-migrate`).
- **Importer in Node.js:** Python was preferred, but this way the whole project is in one language. Node 24 runs the TypeScript files directly, so there is no build step.
- **Migrations run when the API starts:** this keeps local setup to one command. With several API instances I would run them as a separate deploy step.

From the optional extras I did the date picker and the GitHub Actions workflow.

## Deploying

- **Database:** create a free PostgreSQL (Neon works well) and copy its connection string.
- **API:** deploy `api/` as a Docker web service (for example on Render). Set `DATABASE_URL` and set `WEB_ORIGIN` to the Vercel URL. Migrations run on start.
- **Data:** run the importer once from your machine with `DATABASE_URL` pointing at the hosted database.
- **Web:** import the repo in Vercel, set the root directory to `web`, and set `NEXT_PUBLIC_API_URL` to the API's URL.

## What I would improve with more time

- Automated tests for the endpoints and SQL queries against a real PostgreSQL. Only the engine and the importer have tests now.
- Tests for the web app.
- Share the response types between the API and the web app. They are written twice at the moment.
- Save rejected rows in a table so they can be reviewed later, not only in the log.
- Tell apart "didn't trade" and "row is missing". Both look the same today.

## Time spent

_Roughly X hours._
