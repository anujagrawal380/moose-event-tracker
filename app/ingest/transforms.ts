import {
  RawPageViewPipeline,
  PageViewPipeline,
  RawPageView,
  PageView,
} from "./models";

function parseDeviceType(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (/mobile|android|iphone|ipod/.test(ua)) return "mobile";
  if (/tablet|ipad/.test(ua)) return "tablet";
  return "desktop";
}

function parseBrowser(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes("firefox")) return "Firefox";
  if (ua.includes("edg")) return "Edge";
  if (ua.includes("chrome")) return "Chrome";
  if (ua.includes("safari")) return "Safari";
  return "Other";
}

function parseUrl(url: string): { path: string; domain: string } {
  try {
    const parsed = new URL(url);
    return { path: parsed.pathname, domain: parsed.hostname };
  } catch {
    return { path: "/", domain: "unknown" };
  }
}

// Transform raw page views into enriched page views
RawPageViewPipeline.stream!.addTransform(
  PageViewPipeline.stream!,
  async (raw: RawPageView): Promise<PageView> => {
    const { path, domain } = parseUrl(raw.url);
    const ua = raw.userAgent ?? "";

    return {
      eventId: raw.eventId,
      viewedAt: new Date(raw.timestamp * 1000),
      url: raw.url,
      path,
      domain,
      referrer: raw.referrer ?? "direct",
      sessionId: raw.sessionId,
      userId: raw.userId ?? "anonymous",
      deviceType: parseDeviceType(ua),
      browser: parseBrowser(ua),
    };
  },
  { deadLetterQueue: RawPageViewPipeline.deadLetterQueue },
);

// Log incoming events in dev
RawPageViewPipeline.stream!.addConsumer((raw: RawPageView) => {
  console.log(`[PageView] ${raw.url} from session ${raw.sessionId}`);
});
