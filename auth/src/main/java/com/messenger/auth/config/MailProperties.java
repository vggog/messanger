package com.messenger.auth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.mail")
public record MailProperties(
		String from,
		long codeExpirationMs,
		int maxAttempts
) {
}
