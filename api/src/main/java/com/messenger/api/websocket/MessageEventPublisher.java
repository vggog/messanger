package com.messenger.api.websocket;

import com.messenger.api.dto.MessageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class MessageEventPublisher {

	private final SimpMessagingTemplate messagingTemplate;

	public void publish(MessageResponse message) {
		messagingTemplate.convertAndSend("/topic/chats." + message.chatId(), message);
	}
}
