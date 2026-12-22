package com.messenger.api.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class SchemaFixConfig implements ApplicationRunner {

	private final JdbcTemplate jdbcTemplate;

	public SchemaFixConfig(JdbcTemplate jdbcTemplate) {
		this.jdbcTemplate = jdbcTemplate;
	}

	@Override
	public void run(ApplicationArguments args) {
		jdbcTemplate.execute("ALTER TABLE chats DROP CONSTRAINT IF EXISTS chats_type_check");
		jdbcTemplate.execute("ALTER TABLE chat_members DROP CONSTRAINT IF EXISTS chat_members_role_check");
		jdbcTemplate.execute("ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_type_check");
		jdbcTemplate.execute("""
				UPDATE chat_members
				SET role = 'MEMBER'
				WHERE role IS NULL
				""");
		jdbcTemplate.execute("""
				UPDATE messages
				SET type = 'TEXT'
				WHERE type IS NULL
				""");
		jdbcTemplate.execute("""
				UPDATE messages
				SET content = ''
				WHERE content IS NULL
				""");
	}
}
