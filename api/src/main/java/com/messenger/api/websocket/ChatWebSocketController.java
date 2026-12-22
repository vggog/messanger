package com.messenger.api.websocket;

import com.messenger.api.dto.MessageResponse;
import com.messenger.api.dto.SendMessageRequest;
import com.messenger.api.security.UserPrincipal;
import com.messenger.api.service.MessageService;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
public class ChatWebSocketController {

	private final MessageService messageService;

	@MessageMapping("/chats/{chatId}/messages")
	public MessageResponse sendMessage(
			@DestinationVariable UUID chatId,
			@Valid @Payload SendMessageRequest request,
			Authentication authentication
	) {
		UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
		return messageService.sendMessage(chatId, request, principal);
	}
}
