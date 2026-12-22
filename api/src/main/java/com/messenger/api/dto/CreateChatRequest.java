package com.messenger.api.dto;

import com.messenger.api.entity.ChatType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record CreateChatRequest(
		@NotNull ChatType type,
		@Size(max = 255) String title,
		@Size(max = 1000) String description,
		List<MemberRef> members
) {
	public record MemberRef(
			@NotNull UUID userId,
			@NotNull @Size(min = 1, max = 64) String username
	) {
	}
}
