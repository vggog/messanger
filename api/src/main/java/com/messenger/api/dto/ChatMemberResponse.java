package com.messenger.api.dto;

import com.messenger.api.entity.MemberRole;
import java.time.Instant;
import java.util.UUID;

public record ChatMemberResponse(
		UUID userId,
		String username,
		MemberRole role,
		Instant joinedAt
) {
}
