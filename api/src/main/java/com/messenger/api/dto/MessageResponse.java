package com.messenger.api.dto;

import com.messenger.api.entity.MessageType;
import java.time.Instant;
import java.util.UUID;

public record MessageResponse(
		UUID id,
		UUID chatId,
		UUID senderId,
		String senderUsername,
		MessageType type,
		String content,
		String mediaUrl,
		String mediaMimeType,
		Long mediaDurationMs,
		Instant createdAt
) {
}
