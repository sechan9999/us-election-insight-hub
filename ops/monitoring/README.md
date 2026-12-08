# /api/agent usage monitoring

Each `/api/agent` request writes one structured log line (one per question; this replaces the per-model-call line from 4818ca1, so cost is not counted twice), `jsonPayload.event = "agent_usage"`, with flat numeric fields:
`cost_usd`, `input_tokens`, `cached_input_tokens`, `output_tokens`, `reasoning_tokens`, `model_calls`, `tool_calls`, `tool_errors`, `bq_bytes_processed`, `latency_ms`, plus `model`, `fallback`, `cost_complete`.

`gcloud logging metrics create` has no `--value-extractor` flag; distribution metrics need `--config-from-file`.

## 1. Deploy, then confirm the log line exists

```
gcloud logging read 'resource.type="cloud_run_revision" resource.labels.service_name="us-election-insight-hub" jsonPayload.event="agent_usage"' \
  --project=electoral-hub-510410 --limit=3 --format=json
```

Check `input_tokens > 0` and `cost_usd > 0` on a model-answered line (`model = "muse-spark-1.3"`). A `scope_guard` line has 0 tokens and cost 0.

## 2. Log-based metrics

```
P=electoral-hub-510410
gcloud logging metrics create agent_usage_calls      --config-from-file=ops/monitoring/agent_usage_calls.yaml   --project=$P
gcloud logging metrics create agent_usage_cost_usd   --config-from-file=ops/monitoring/agent_usage_cost_usd.yaml   --project=$P
gcloud logging metrics create agent_usage_latency_ms --config-from-file=ops/monitoring/agent_usage_latency_ms.yaml --project=$P
```

Log-based metrics count only entries written after the metric exists. If `agent_usage_calls` and `agent_usage_cost_usd` were already created from the console with the same filter, skip creating them: the line keeps `event` and the numeric `cost_usd` field. `agent_usage_calls` now counts questions, not model calls.

## 3. Notification channel and alert

```
gcloud beta monitoring channels create --type=email \
  --display-name="agent cost" --channel-labels=email_address=hkchun18@gmail.com --project=$P
# copy the returned channel name into agent_cost_alert.json (notificationChannels)
gcloud alpha monitoring policies create --policy-from-file=ops/monitoring/agent_cost_alert.json --project=$P
```

The alert sums `cost_usd` over a rolling 24 hours (PromQL) and fires above $2 (owner-set; the annual budget $1,800 allows $4.90/day).
