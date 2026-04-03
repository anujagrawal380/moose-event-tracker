import { Api } from "@514labs/moose-lib";
import { DailyPageStatsMV, ReferrerStatsMV } from "../views/barAggregated";
import { tags } from "typia";

// --- Daily Analytics API ---

interface DailyAnalyticsParams {
  domain?: string;
  limit?: number & tags.Type<"int32"> & tags.Minimum<1> & tags.Maximum<100>;
  orderBy?: "totalViews" | "uniqueSessions" | "uniqueUsers";
}

interface DailyAnalyticsRow {
  viewDate: string;
  path: string;
  domain: string;
  totalViews: number;
  uniqueSessions: number;
  uniqueUsers: number;
  mobileViews: number;
  desktopViews: number;
}

export const DailyAnalyticsApi = new Api<
  DailyAnalyticsParams,
  DailyAnalyticsRow[]
>("analytics/daily", async ({ domain, limit = 20, orderBy = "totalViews" }, { client, sql }) => {
  const baseQuery = sql.statement`
    SELECT
      ${DailyPageStatsMV.targetTable.columns.viewDate},
      ${DailyPageStatsMV.targetTable.columns.path},
      ${DailyPageStatsMV.targetTable.columns.domain},
      ${DailyPageStatsMV.targetTable.columns.totalViews},
      ${DailyPageStatsMV.targetTable.columns.uniqueSessions},
      ${DailyPageStatsMV.targetTable.columns.uniqueUsers},
      ${DailyPageStatsMV.targetTable.columns.mobileViews},
      ${DailyPageStatsMV.targetTable.columns.desktopViews}
    FROM ${DailyPageStatsMV.targetTable}
  `;

  if (domain) {
    baseQuery.append(sql.fragment` WHERE domain = ${domain}`);
  }

  baseQuery.append(
    sql.fragment` ORDER BY ${DailyPageStatsMV.targetTable.columns[orderBy]} DESC LIMIT ${limit}`,
  );

  const result = await client.query.execute<DailyAnalyticsRow>(baseQuery);
  return result.json();
});

// --- Top Referrers API ---

interface ReferrerParams {
  domain?: string;
  limit?: number & tags.Type<"int32"> & tags.Minimum<1> & tags.Maximum<50>;
}

interface ReferrerRow {
  domain: string;
  referrer: string;
  totalViews: number;
  uniqueSessions: number;
}

export const TopReferrersApi = new Api<ReferrerParams, ReferrerRow[]>(
  "analytics/referrers",
  async ({ domain, limit = 10 }, { client, sql }) => {
    const baseQuery = sql.statement`
      SELECT
        ${ReferrerStatsMV.targetTable.columns.domain},
        ${ReferrerStatsMV.targetTable.columns.referrer},
        ${ReferrerStatsMV.targetTable.columns.totalViews},
        ${ReferrerStatsMV.targetTable.columns.uniqueSessions}
      FROM ${ReferrerStatsMV.targetTable}
    `;

    if (domain) {
      baseQuery.append(sql.fragment` WHERE domain = ${domain}`);
    }

    baseQuery.append(
      sql.fragment` ORDER BY totalViews DESC LIMIT ${limit}`,
    );

    const result = await client.query.execute<ReferrerRow>(baseQuery);
    return result.json();
  },
);
