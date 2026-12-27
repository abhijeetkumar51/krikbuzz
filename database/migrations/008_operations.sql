ALTER TABLE matches ADD COLUMN IF NOT EXISTS next_tick timestamptz;
CREATE TABLE IF NOT EXISTS match_snapshots(match_id text REFERENCES matches(id), seq bigint, state jsonb NOT NULL, created_at timestamptz DEFAULT now(), PRIMARY KEY(match_id,seq));
CREATE OR REPLACE FUNCTION record_admin_action() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE actor uuid := nullif(current_setting('app.actor',true),'')::uuid;
op text := current_setting('app.action',true);
eid text := CASE WHEN TG_OP='DELETE' THEN OLD.id ELSE NEW.id END;
BEGIN
 IF actor IS NOT NULL THEN
 INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id) VALUES(actor,op,TG_TABLE_NAME,eid);
 IF TG_TABLE_NAME='matches' THEN INSERT INTO operational_events(match_id,event_type) VALUES(eid,op); END IF;
 END IF;
 RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER audit_match AFTER INSERT OR UPDATE ON matches FOR EACH ROW EXECUTE FUNCTION record_admin_action();
CREATE OR REPLACE TRIGGER audit_role AFTER UPDATE OF role ON users FOR EACH ROW EXECUTE FUNCTION record_admin_action();
CREATE OR REPLACE TRIGGER audit_chat AFTER DELETE OR UPDATE OF moderation_status ON chat_messages FOR EACH ROW EXECUTE FUNCTION record_admin_action();
