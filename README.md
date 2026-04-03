# Moose Event Tracker

A web analytics backend built with [MooseStack](https://docs.fiveonefour.com/moosestack) - tracks page views, enriches them with device/browser metadata, and serves aggregated analytics via type-safe APIs.

## Architecture

```
RawPageView (HTTP POST) --> Stream --> Transform (enrich) --> PageView --> ClickHouse
                                                                  |
                                                   DailyPageStats (Materialized View)
                                                   ReferrerStats  (Materialized View)
                                                                  |
                                                   GET /api/analytics/daily
                                                   GET /api/analytics/referrers
```

## What It Does

- **Ingests raw page views** via `POST /ingest/RawPageView` with URL, user agent, referrer, session/user IDs
- **Transforms & enriches** events - extracts domain, path, device type (mobile/tablet/desktop), and browser from user agent
- **Aggregates automatically** via two ClickHouse materialized views:
  - **DailyPageStats** - views, unique sessions, unique users, mobile/desktop split per path per day
  - **ReferrerStats** - traffic source breakdown by domain
- **Exposes analytics APIs**:
  - `GET /api/analytics/daily?domain=...&limit=20&orderBy=totalViews`
  - `GET /api/analytics/referrers?domain=...&limit=10`
- **Generates sample data** via a workflow that creates ~500 sessions with realistic browsing patterns

## Tech Stack

All provisioned automatically by MooseStack:

| Component | Role |
|---|---|
| **ClickHouse** | OLAP storage & materialized views |
| **Redpanda** | Streaming layer between pipeline stages |
| **Temporal** | Workflow orchestration (data generator) |
| **Redis** | Caching layer |

## Prerequisites

- Node.js 20-24
- Docker Desktop (2.5 GB+ memory)
- [Moose CLI](https://docs.fiveonefour.com/moosestack/quickstart)

## Getting Started

```bash
# Install Moose CLI
bash -i <(curl -fsSL https://fiveonefour.com/install.sh) moose

# Install dependencies
cd moose-event-tracker
npm install

# Start dev server (spins up ClickHouse, Redpanda, Temporal, Redis)
moose dev

# In another terminal - generate sample data
moose workflow run generator

# Query the APIs
curl "http://localhost:4000/api/analytics/daily"
curl "http://localhost:4000/api/analytics/referrers"
```

## Project Structure

```
app/
  ingest/
    models.ts        -- RawPageView & PageView data models + pipelines
    transforms.ts    -- Enrichment logic (device type, browser, URL parsing)
  views/
    barAggregated.ts -- DailyPageStats & ReferrerStats materialized views
  apis/
    bar.ts           -- Analytics query endpoints
  workflows/
    generator.ts     -- Sample data generator (500 sessions)
  index.ts           -- Module exports
moose.config.toml    -- Service configuration
```

## API Reference

### GET /api/analytics/daily

Daily page view analytics grouped by path.

| Param | Type | Default | Description |
|---|---|---|---|
| `domain` | string | - | Filter by domain |
| `limit` | int (1-100) | 20 | Max results |
| `orderBy` | string | `totalViews` | Sort by: `totalViews`, `uniqueSessions`, `uniqueUsers` |

### GET /api/analytics/referrers

Traffic source breakdown.

| Param | Type | Default | Description |
|---|---|---|---|
| `domain` | string | - | Filter by domain |
| `limit` | int (1-50) | 10 | Max results |

## Resources

- [MooseStack Docs](https://docs.fiveonefour.com/moosestack)
- [MooseStack Quickstart](https://docs.fiveonefour.com/moosestack/quickstart)
- [ClickHouse + MooseStack Tutorial](https://clickhouse.com/blog/clickhouse-powered-apis-in-react-app-moosestack)
- [GitHub - MooseStack](https://github.com/514-labs/moosestack)
