import { Task, Workflow } from "@514labs/moose-lib";
import { RawPageView } from "../ingest/models";
import { faker } from "@faker-js/faker";

const SAMPLE_PAGES = [
  "https://example.com/",
  "https://example.com/about",
  "https://example.com/pricing",
  "https://example.com/blog/intro-to-analytics",
  "https://example.com/blog/getting-started",
  "https://example.com/docs/quickstart",
  "https://example.com/docs/api-reference",
  "https://example.com/contact",
];

const SAMPLE_REFERRERS = [
  "https://google.com",
  "https://twitter.com",
  "https://github.com",
  "https://news.ycombinator.com",
  "",
];

const SAMPLE_USER_AGENTS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0",
  "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile",
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const notifyComplete = new Task<number, void>("notifyComplete", {
  run: async ({ input }) => {
    console.log(`Done! Ingested ${input} page view events.`);
  },
  retries: 2,
  timeout: "10s",
});

export const ingest = new Task<null, number>("ingest", {
  run: async () => {
    let count = 0;
    const totalEvents = 500;

    for (let i = 0; i < totalEvents; i++) {
      const sessionId = faker.string.uuid();
      // Each session has 1-5 page views
      const pagesInSession = Math.floor(Math.random() * 5) + 1;

      for (let j = 0; j < pagesInSession; j++) {
        const event: RawPageView = {
          eventId: faker.string.uuid(),
          timestamp: Math.floor(
            faker.date.recent({ days: 30 }).getTime() / 1000,
          ),
          url: randomItem(SAMPLE_PAGES),
          userAgent: randomItem(SAMPLE_USER_AGENTS),
          referrer: j === 0 ? randomItem(SAMPLE_REFERRERS) : "", // only first page has referrer
          sessionId,
          userId: Math.random() < 0.6 ? faker.string.uuid() : undefined,
        };

        try {
          const res = await fetch("http://localhost:4000/ingest/RawPageView", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(event),
          });

          if (res.ok) count++;
          else console.log(`Failed event ${i}: ${res.status}`);
        } catch (err) {
          console.log(`Error: ${err}`);
        }
      }

      if (i % 100 === 0) {
        console.log(`Generated ${i}/${totalEvents} sessions...`);
        await new Promise((r) => setTimeout(r, 50));
      }
    }
    return count;
  },
  onComplete: [notifyComplete],
  retries: 3,
  timeout: "60s",
});

export const workflow = new Workflow("generator", {
  startingTask: ingest,
  retries: 3,
  timeout: "60s",
});
