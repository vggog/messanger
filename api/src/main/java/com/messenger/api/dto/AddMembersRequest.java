package com.messenger.api.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record AddMembersRequest(
		@NotEmpty List<MemberRef> members
) {
	public record MemberRef(
			@NotNull UUID userId,
			@NotNull @Size(min = 1, max = 64) String username
	) {
	}
}
