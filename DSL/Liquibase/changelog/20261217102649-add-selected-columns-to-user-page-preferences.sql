-- liquibase formatted sql
-- changeset 1AhmedYasser:20261217102649
ALTER TABLE user_page_preferences
    ADD COLUMN IF NOT EXISTS selected_columns TEXT[] NULL;
