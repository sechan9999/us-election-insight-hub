// Shared setup for the offline agent tests: wire the fake BigQuery client to
// the fixture router and make sure no real credential is ever read.
import { setBigQueryHandler } from "./fake-bigquery";
import { route } from "./fixture";

setBigQueryHandler(route);
process.env.GOOGLE_CLOUD_PROJECT = "offline-test";
delete process.env.LOG_QUESTIONS;
delete process.env.AGENT_SHARE_SECRET;
