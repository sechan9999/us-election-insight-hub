-- Storage for /api/agent permalinks and wrong-figure reports.
-- Run once:  bq query --use_legacy_sql=false --project_id=electoral-hub-510410 < bigquery/agent_store.sql

CREATE TABLE IF NOT EXISTS `electoral-hub-510410.elections.agent_answers` (
  id STRING NOT NULL,          -- 12-char permalink id (from the answer's HMAC)
  created_at TIMESTAMP NOT NULL, -- when the server produced the answer
  stored_at TIMESTAMP NOT NULL,  -- when a link or report stored it
  question STRING,
  lang STRING,
  answer STRING,
  steps STRING,                -- JSON: tool calls and outputs behind every figure
  citations STRING,            -- JSON
  model STRING,
  source STRING,
  fallback BOOL,
  revision STRING              -- Cloud Run revision that answered
)
PARTITION BY DATE(created_at)
CLUSTER BY id
OPTIONS (description = "Agent answers stored on request (permalink or report). Content is exactly as the server signed it.");

CREATE TABLE IF NOT EXISTS `electoral-hub-510410.elections.agent_feedback` (
  id STRING NOT NULL,
  created_at TIMESTAMP NOT NULL,
  answer_id STRING NOT NULL,   -- agent_answers.id
  kind STRING,                 -- wrong_figure | wrong_region | missing_data | other
  note STRING,
  source_url STRING,
  lang STRING,
  status STRING                -- new | confirmed | rejected | added_to_eval
)
PARTITION BY DATE(created_at)
OPTIONS (description = "Wrong-figure reports on agent answers.");
