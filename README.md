# Mini Morning Brief

Add stocks to a watchlist and get a short brief for each one, based on end-of-day prices. The brief only reports numbers and flags. It gives no advice or predictions.

**Live app:** https://project-saarthi-xi.vercel.app

The API is at https://project-saarthi.onrender.com. It's on a free plan and goes to sleep when nobody uses it, so the first load can take up to a minute.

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

This starts the database and the API, loads the CSV, and then starts the web app.

- Web app: http://localhost:3000
- API: http://localhost:4000

The watchlist starts empty, so open the Watchlist page and add a few stocks first.

Ports and database credentials can be changed by copying `.env.example` to `.env`. Nothing in there is required.

### Running the pieces without Docker

Each folder has its own `.env.example`. You still need a PostgreSQL to point at; `docker compose up db` gives you one on port 5433.

Run each block in its own terminal, from the root of the repo. Start the API first, because its migrations create the tables.

```bash
# API
cd api
cp .env.example .env
npm ci
npm run migrate:up
npm run start:dev
```

```bash
# Importer
cd importer
cp .env.example .env
npm ci
npm start                          # defaults to ../data/prices.csv
npm start -- --file other.csv      # or point it at another file
```

```bash
# Web
cd web
cp .env.example .env.local
npm ci
npm run dev
```

### Tests

```bash
(cd api && npm ci && npm test)         # brief engine: calculations, every flag rule, ordering, sentence
(cd importer && npm ci && npm test)    # CSV reading, row validation and duplicate handling
```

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
| 395 | EVERGREENFMCG 2026-12-04, close is `-5` and high is below low | Skipped. Line 177 has a valid row for the same day |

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

You can run the import as many times as you like without getting duplicates. Each stock can only have one row per day, so importing the same day again updates that row. If something fails halfway, nothing is saved. The database also refuses negative prices and volumes, in case a bad row ever gets past the importer.

## Design decisions

- **Brief engine:** I kept the calculations separate from the API and the database. They are plain functions, so they are easy to test.
- **Decimals:** normal JavaScript numbers are slightly off sometimes. A move from 1.10 to 1.155 is exactly 5%, but comes out as 4.999999999999994% and would miss the "Large move" flag. I used `decimal.js` to avoid that.
- **Rounding:** flags are checked before rounding. A 4.996% move shows as 5.00% on the card but is still a "Notable move".
- **Previous 20 days:** these are the last 20 days that stock actually traded, not calendar days.
- **No price on the selected date:** the assignment doesn't say what to do here. I show a card saying there is no price for that date, because showing an older price could mislead someone.
- **Card order:** when two cards have the same flag level and the same move, they are sorted by symbol. Stocks without enough history go last.
- **No ORM:** there are only three tables and a few queries, so I wrote the SQL myself.
- **Importer in Node.js:** Python was preferred, but I wanted to keep the whole project in one language.
- **Migrations:** they run when the API starts, so there is no extra setup step.

From the optional extras I did the date picker.

## What I would improve with more time

- Add tests for the API and the web app. Right now only the brief engine and the importer have them.
- Run the tests automatically on every push.
- Save the skipped rows in a table, so they can be checked later without digging through logs.
- Show how many stocks went up and down in each sector at the top of the brief.
- Give each user their own watchlist. At the moment everyone shares the same one.
