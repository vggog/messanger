package com.messenger.api.service;

import com.messenger.api.dto.AddMembersRequest;
import com.messenger.api.dto.ChatMemberResponse;
import com.messenger.api.dto.ChatResponse;
import com.messenger.api.dto.CreateChatRequest;
import com.messenger.api.entity.Chat;
import com.messenger.api.entity.ChatMember;
import com.messenger.api.entity.ChatType;
import com.messenger.api.entity.MemberRole;
import com.messenger.api.repository.ChatMemberRepository;
import com.messenger.api.repository.ChatRepository;
import com.messenger.api.security.UserPrincipal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class ChatService {

	private final ChatRepository chatRepository;
	private final ChatMemberRepository chatMemberRepository;

	@Transactional
	public ChatResponse createChat(CreateChatRequest request, UserPrincipal currentUser) {
		List<CreateChatRequest.MemberRef> members = request.members() == null
				? new ArrayList<>()
				: new ArrayList<>(request.members());

		boolean selfIncluded = members.stream().anyMatch(m -> m.userId().equals(currentUser.id()));
		if (!selfIncluded) {
			members.add(new CreateChatRequest.MemberRef(currentUser.id(), currentUser.username()));
		}

		Set<UUID> memberIds = new HashSet<>();
		for (CreateChatRequest.MemberRef member : members) {
			if (!memberIds.add(member.userId())) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duplicate members are not allowed");
			}
		}

		ChatType type = request.type();
		String title = request.title() == null ? null : request.title().trim();
		String description = request.description() == null ? null : request.description().trim();

		if (type == ChatType.DIRECT) {
			if (memberIds.size() != 2) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Direct chat must have exactly 2 members");
			}
			UUID otherUserId = members.stream()
					.map(CreateChatRequest.MemberRef::userId)
					.filter(id -> !id.equals(currentUser.id()))
					.findFirst()
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Direct chat needs another user"));
			var existing = chatRepository.findDirectBetween(currentUser.id(), otherUserId);
			if (existing.isPresent()) {
				return getChat(existing.get().getId(), currentUser);
			}
			title = null;
			description = null;
		} else if (type == ChatType.GROUP) {
			if (title == null || title.isBlank()) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Group title is required");
			}
			if (memberIds.size() < 2) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Group chat must have at least 2 members");
			}
		} else if (type == ChatType.CHANNEL) {
			if (title == null || title.isBlank()) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Channel title is required");
			}
		} else {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported chat type");
		}

		Chat chat = Chat.builder()
				.type(type)
				.title(title)
				.description(description)
				.build();
		chatRepository.save(chat);

		for (CreateChatRequest.MemberRef member : members) {
			MemberRole role = resolveCreateRole(type, member.userId(), currentUser.id());
			chatMemberRepository.save(ChatMember.builder()
					.chat(chat)
					.userId(member.userId())
					.username(member.username())
					.role(role)
					.build());
		}

		return getChat(chat.getId(), currentUser);
	}

	@Transactional
	public ChatResponse addMembers(UUID chatId, AddMembersRequest request, UserPrincipal currentUser) {
		Chat chat = chatRepository.findById(chatId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Chat not found"));

		ChatMember actor = requireMember(chatId, currentUser.id());
		if (chat.getType() == ChatType.DIRECT) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot add members to direct chat");
		}
		if (chat.getType() == ChatType.CHANNEL && actor.getRole() != MemberRole.OWNER && actor.getRole() != MemberRole.ADMIN) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only channel admins can add subscribers");
		}
		if (chat.getType() == ChatType.GROUP && actor.getRole() != MemberRole.OWNER && actor.getRole() != MemberRole.ADMIN) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only group admins can add members");
		}

		for (AddMembersRequest.MemberRef member : request.members()) {
			if (chatMemberRepository.existsByChatIdAndUserId(chatId, member.userId())) {
				continue;
			}
			MemberRole role = chat.getType() == ChatType.CHANNEL ? MemberRole.SUBSCRIBER : MemberRole.MEMBER;
			chatMemberRepository.save(ChatMember.builder()
					.chat(chat)
					.userId(member.userId())
					.username(member.username())
					.role(role)
					.build());
		}

		return getChat(chatId, currentUser);
	}

	@Transactional(readOnly = true)
	public List<ChatResponse> listChats(UserPrincipal currentUser) {
		return chatRepository.findAllByMemberUserId(currentUser.id()).stream()
				.map(this::toResponse)
				.toList();
	}

	@Transactional(readOnly = true)
	public ChatResponse getChat(UUID chatId, UserPrincipal currentUser) {
		ensureMember(chatId, currentUser.id());
		Chat chat = chatRepository.findById(chatId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Chat not found"));
		return toResponse(chat);
	}

	public void ensureMember(UUID chatId, UUID userId) {
		requireMember(chatId, userId);
	}

	public ChatMember requireMember(UUID chatId, UUID userId) {
		return chatMemberRepository.findByChatIdAndUserId(chatId, userId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Not a chat member"));
	}

	public void ensureCanPost(UUID chatId, UUID userId) {
		Chat chat = chatRepository.findById(chatId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Chat not found"));
		ChatMember member = requireMember(chatId, userId);
		if (chat.getType() == ChatType.CHANNEL
				&& member.getRole() != MemberRole.OWNER
				&& member.getRole() != MemberRole.ADMIN) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only channel admins can post");
		}
	}

	private MemberRole resolveCreateRole(ChatType type, UUID memberId, UUID ownerId) {
		if (memberId.equals(ownerId)) {
			return MemberRole.OWNER;
		}
		return type == ChatType.CHANNEL ? MemberRole.SUBSCRIBER : MemberRole.MEMBER;
	}

	private ChatResponse toResponse(Chat chat) {
		List<ChatMemberResponse> members = chatMemberRepository.findByChatId(chat.getId()).stream()
				.map(m -> new ChatMemberResponse(m.getUserId(), m.getUsername(), m.getRole(), m.getJoinedAt()))
				.toList();
		return new ChatResponse(
				chat.getId(),
				chat.getTitle(),
				chat.getDescription(),
				chat.getType(),
				chat.getCreatedAt(),
				members
		);
	}
}
