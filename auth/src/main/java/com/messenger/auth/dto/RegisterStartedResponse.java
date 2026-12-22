package com.messenger.auth.dto;

public record RegisterStartedResponse(
		String email,
		String message,
		long expiresInSeconds
) {
}
