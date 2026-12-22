package com.messenger.api.service;

import com.messenger.api.dto.MessageResponse;
import com.messenger.api.dto.SendMessageRequest;
import com.messenger.api.entity.Chat;
import com.messenger.api.entity.Message;
import com.messenger.api.entity.MessageType;
import com.messenger.api.repository.ChatRepository;
import com.messenger.api.repository.MessageRepository;
import com.messenger.api.security.UserPrincipal;
import com.messenger.api.service.MediaStorageService.StoredMedia;
import com.messenger.api.websocket.MessageEventPublisher;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class MessageService {

	private final MessageRepository messageRepository;
	private final ChatRepository chatRepository;
	private final ChatService chatService;
	private final MediaStorageService mediaStorageService;
	private final MessageEventPublisher messageEventPublisher;

	@Transactional
	public MessageResponse sendMessage(UUID chatId, SendMessageRequest request, UserPrincipal currentUser) {
		chatService.ensureCanPost(chatId, currentUser.id());
		Chat chat = chatRepository.findById(chatId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Chat not found"));

		Message message = Message.builder()
				.chat(chat)
				.senderId(currentUser.id())
				.senderUsername(currentUser.username())
				.type(MessageType.TEXT)
				.content(request.content().trim())
				.build();
		messageRepository.save(message);

		MessageResponse response = toResponse(message);
		messageEventPublisher.publish(response);
		return response;
	}

	@Transactional
	public MessageResponse sendVoiceMessage(
			UUID chatId,
			MultipartFile file,
			Long durationMs,
			UserPrincipal currentUser
	) {
		chatService.ensureCanPost(chatId, currentUser.id());
		Chat chat = chatRepository.findById(chatId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Chat not found"));

		StoredMedia stored = mediaStorageService.storeVoice(file);
		Message message = Message.builder()
				.chat(chat)
				.senderId(currentUser.id())
				.senderUsername(currentUser.username())
				.type(MessageType.VOICE)
				.content("")
				.mediaPath(stored.path())
				.mediaMimeType(stored.mimeType())
				.mediaDurationMs(durationMs)
				.build();
		messageRepository.save(message);

		MessageResponse response = toResponse(message);
		messageEventPublisher.publish(response);
		return response;
	}

	@Transactional(readOnly = true)
	public List<MessageResponse> listMessages(UUID chatId, UserPrincipal currentUser, int page, int size) {
		chatService.ensureMember(chatId, currentUser.id());
		return messageRepository.findByChatIdOrderByCreatedAtDesc(chatId, PageRequest.of(page, size))
				.map(this::toResponse)
				.getContent();
	}

	private MessageResponse toResponse(Message message) {
		String mediaUrl = message.getMediaPath() == null ? null : "/api/media/" + message.getMediaPath();
		return new MessageResponse(
				message.getId(),
				message.getChat().getId(),
				message.getSenderId(),
				message.getSenderUsername(),
				message.getType(),
				message.getContent(),
				mediaUrl,
				message.getMediaMimeType(),
				message.getMediaDurationMs(),
				message.getCreatedAt()
		);
	}
}
