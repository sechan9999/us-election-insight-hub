# Permalinks and wrong-figure reports: one-time setup

Do these before (or right after) the merge. Until `AGENT_SHARE_SECRET` is set,
`/api/agent` returns no `share_token` and the UI hides both buttons, so the
merge alone changes nothing visible.

```bash
P=electoral-hub-510410
REGION=us-central1
SVC=us-election-insight-hub

# 1. Tables
bq query --use_legacy_sql=false --project_id=$P < bigquery/agent_store.sql

# 2. Write access for the Cloud Run service account, on these two tables only
SA=$(gcloud run services describe $SVC --region $REGION --project $P \
      --format='value(spec.template.spec.serviceAccountName)')
[ -z "$SA" ] && SA="$(gcloud projects describe $P --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
for T in agent_answers agent_feedback; do
  bq add-iam-policy-binding --member="serviceAccount:$SA" \
    --role=roles/bigquery.dataEditor "$P:elections.$T"
done

# 3. Signing secret (Secret Manager), mounted as an env var
openssl rand -hex 32 | gcloud secrets create agent-share-secret --data-file=- --project $P
gcloud secrets add-iam-policy-binding agent-share-secret --project $P \
  --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor
gcloud run services update $SVC --region $REGION --project $P \
  --update-secrets=AGENT_SHARE_SECRET=agent-share-secret:latest
```

The secret must be at least 32 characters. Rotating it invalidates unshared
tokens younger than 24 h; stored permalinks are unaffected.

## Check

1. Ask any question on /kr/agent, click "고정 링크 만들기", open the link in a private window.
2. Click "수치가 틀림 신고", send a test report, then:

```sql
SELECT f.created_at, f.kind, f.note, f.source_url, a.question
FROM `electoral-hub-510410.elections.agent_feedback` f
JOIN `electoral-hub-510410.elections.agent_answers` a ON a.id = f.answer_id
ORDER BY f.created_at DESC LIMIT 20;
```

Reports also appear in Cloud Logging as `jsonPayload.event="agent_feedback"`
(severity NOTICE); a log-based alert on that event gives an email per report.
