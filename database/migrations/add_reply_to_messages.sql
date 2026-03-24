-- Respuestas citadas en mensajes de chat (privados / grupos).
-- Ejecutar una vez en MySQL/MariaDB.

ALTER TABLE messages
  ADD COLUMN reply_to_message_id CHAR(36) NULL DEFAULT NULL
    COMMENT 'ID del mensaje citado (misma conversación)'
    AFTER shared_post_id;

ALTER TABLE messages
  ADD CONSTRAINT fk_messages_reply_to
    FOREIGN KEY (reply_to_message_id) REFERENCES messages (id)
    ON DELETE SET NULL;

CREATE INDEX idx_messages_reply_to ON messages (reply_to_message_id);
