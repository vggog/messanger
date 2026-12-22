package com.messenger.api.controller;

import com.messenger.api.dto.MessageResponse;
import com.messenger.api.dto.SendMessageRequest;
import com.messenger.api.security.SecurityUtils;
import com.messenger.api.service.MessageService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/chats/{chatId}/messages")
@RequiredArgsConstructor
public class MessageController {

	private final MessageService messageService;

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public MessageResponse send(
			@PathVariable UUID chatId,
			@Valid @RequestBody SendMessageRequest request
	) {
		return messageService.sendMessage(chatId, request, SecurityUtils.currentUser());
	}

	@PostMapping(value = "/voice", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@ResponseStatus(HttpStatus.CREATED)
	public MessageResponse sendVoice(
			@PathVariable UUID chatId,
			@RequestPart("file") MultipartFile file,
			@RequestParam(value = "durationMs", required = false) Long durationMs
	) {
		return messageService.sendVoiceMessage(chatId, file, durationMs, SecurityUtils.currentUser());
	}

	@GetMapping
	public List<MessageResponse> list(
			@PathVariable UUID chatId,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "50") int size
	) {
		int safeSize = Math.min(Math.max(size, 1), 100);
		int safePage = Math.max(page, 0);
		return messageService.listMessages(chatId, SecurityUtils.currentUser(), safePage, safeSize);
	}
}
