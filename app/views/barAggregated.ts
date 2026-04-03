import typia from "typia";
import { MaterializedView, sql } from "@514labs/moose-lib";
import { PageViewPipeline } from "../ingest/models";

/** Daily page view stats aggregated by path */
interface DailyPageStats {
  viewDate: string;
  path: string;
  domain: string;
  totalViews: number & typia.tags.Type<"int64">;
  uniqueSessions: number & typia.tags.Type<"int64">;
  uniqueUsers: number & typia.tags.Type<"int64">;
  mobileViews: number & typia.tags.Type<"int64">;
  desktopViews: number & typia.tags.Type<"int64">;
}

const pvTable = PageViewPipeline.table!;
const cols = pvTable.columns;

export const DailyPageStatsMV = new MaterializedView<DailyPageStats>({
  tableName: "DailyPageStats",
  materializedViewName: "DailyPageStats_MV",
  orderByFields: ["viewDate", "domain", "path"],
  selectStatement: sql.statement`SELECT
    toDate(${cols.viewedAt}) as viewDate,
    ${cols.path} as path,
    ${cols.domain} as domain,
    count() as totalViews,
    uniqExact(${cols.sessionId}) as uniqueSessions,
    uniqExact(${cols.userId}) as uniqueUsers,
    countIf(${cols.deviceType} = 'mobile') as mobileViews,
    countIf(${cols.deviceType} = 'desktop') as desktopViews
  FROM ${pvTable}
  GROUP BY viewDate, path, domain
  `,
  selectTables: [pvTable],
});

/** Referrer breakdown aggregation */
interface ReferrerStats {
  domain: string;
  referrer: string;
  totalViews: number & typia.tags.Type<"int64">;
  uniqueSessions: number & typia.tags.Type<"int64">;
}

export const ReferrerStatsMV = new MaterializedView<ReferrerStats>({
  tableName: "ReferrerStats",
  materializedViewName: "ReferrerStats_MV",
  orderByFields: ["domain", "referrer"],
  selectStatement: sql.statement`SELECT
    ${cols.domain} as domain,
    ${cols.referrer} as referrer,
    count() as totalViews,
    uniqExact(${cols.sessionId}) as uniqueSessions
  FROM ${pvTable}
  GROUP BY domain, referrer
  `,
  selectTables: [pvTable],
});
