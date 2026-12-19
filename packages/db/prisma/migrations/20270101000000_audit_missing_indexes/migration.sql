-- Add missing indexes identified in repository audit:
-- 1. GIN blind-index search on encrypted bot email messages
CREATE INDEX "bot_email_messages_searchTokens_idx" ON "bot_email_messages" USING GIN ("searchTokens");
-- 2. Session-based device revocation lookup
CREATE INDEX "user_devices_sessionId_idx" ON "user_devices"("sessionId");
-- 3. Delegated run ancestry lookup
CREATE INDEX "runs_delegatedFromRunId_idx" ON "runs"("delegatedFromRunId");
-- 4. Per-run usage attribution lookup
CREATE INDEX "usage_records_runId_idx" ON "usage_records"("runId");
