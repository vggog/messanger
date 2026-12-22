package com.messenger.api.controller;

import com.messenger.api.dto.AddMembersRequest;
import com.messenger.api.dto.ChatResponse;
import com.messenger.api.dto.CreateChatRequest;
import com.messenger.api.security.SecurityUtils;
import com.messenger.api.service.ChatService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chats")
@RequiredArgsConstructor
public class ChatController {

	private final ChatService chatService;

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public ChatResponse create(@Valid @RequestBody CreateChatRequest request) {
		return chatService.createChat(request, SecurityUtils.currentUser());
	}

	@GetMapping
	public List<ChatResponse> list() {
		return chatService.listChats(SecurityUtils.currentUser());
	}

	@GetMapping("/{chatId}")
	public ChatResponse get(@PathVariable UUID chatId) {
		return chatService.getChat(chatId, SecurityUtils.currentUser());
	}

	@PostMapping("/{chatId}/members")
	public ChatResponse addMembers(
			@PathVariable UUID chatId,
			@Valid @RequestBody AddMembersRequest request
	) {
		return chatService.addMembers(chatId, request, SecurityUtils.currentUser());
	}
}
