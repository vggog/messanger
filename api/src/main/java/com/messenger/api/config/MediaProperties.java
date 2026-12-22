package com.messenger.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.media")
public record MediaProperties(
		String storageDir,
		long maxVoiceBytes
) {
}
