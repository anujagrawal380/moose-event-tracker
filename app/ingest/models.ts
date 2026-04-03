import {
  IngestPipeline,
  Key,
  OlapTable,
  DeadLetterModel,
  DateTime,
} from "@514labs/moose-lib";

/**
 * Web Analytics Event Tracker
 *
 * Pipeline: RawPageView → Stream → Transform → PageView → ClickHouse
 *
 * Tracks page views with enriched metadata (device type, path extraction).
 */

/** Raw page view event ingested via API */
export interface RawPageView {
  eventId: Key<string>;
  timestamp: number; // Unix timestamp (seconds)
  url: string;
  userAgent?: string;
  referrer?: string;
  sessionId: string;
  userId?: string;
}

/** Enriched page view stored in ClickHouse */
export interface PageView {
  eventId: Key<string>;
  viewedAt: DateTime;
  url: string;
  path: string; // extracted from URL
  domain: string; // extracted from URL
  referrer: string;
  sessionId: string;
  userId: string;
  deviceType: string; // "mobile" | "tablet" | "desktop"
  browser: string; // extracted from user agent
}

/** Dead letter table for failed events */
export const deadLetterTable = new OlapTable<DeadLetterModel>(
  "PageViewDeadLetter",
  { orderByFields: ["failedAt"] },
);

/** Raw page view ingestion - no table, just stream to transform */
export const RawPageViewPipeline = new IngestPipeline<RawPageView>(
  "RawPageView",
  {
    table: false,
    stream: true,
    ingestApi: true, // POST /ingest/RawPageView
    deadLetterQueue: { destination: deadLetterTable },
  },
);

/** Enriched page view - stored in ClickHouse, ordered for fast queries */
export const PageViewPipeline = new IngestPipeline<PageView>("PageView", {
  table: { orderByFields: ["eventId", "domain", "path", "viewedAt"] },
  stream: true,
  ingestApi: false, // derived from RawPageView transform only
});
