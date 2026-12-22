package com.messenger.auth.dto;

import java.util.UUID;

public record PublicUserResponse(
		UUID id,
		String username
) {
}
