package com.messenger.api.dto;

import com.messenger.api.entity.ChatType;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ChatResponse(
		UUID id,
		String title,
		String description,
		ChatType type,
		Instant createdAt,
		List<ChatMemberResponse> members
) {
}
