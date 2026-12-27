ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS moderation_status TEXT NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('approved', 'flagged'));
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS moderation_reason TEXT;
CREATE INDEX IF NOT EXISTS chat_messages_moderation_idx ON chat_messages(moderation_status, created_at DESC);
