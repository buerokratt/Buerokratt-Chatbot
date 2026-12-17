-- liquibase formatted sql
-- changeset jannostern:20250211084322
-- preconditions onFail:MARK_RAN
-- precondition-sql-check expectedResult:0 SELECT count(*) FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = 'request_nonces'

CREATE TABLE request_nonces(
        nonce varchar(36) DEFAULT (gen_random_uuid()),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT (now()),
        valid_until TIMESTAMP WITH TIME ZONE,
        used_at TIMESTAMP );
