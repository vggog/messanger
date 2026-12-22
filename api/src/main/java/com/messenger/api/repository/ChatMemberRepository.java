package com.messenger.api.repository;

import com.messenger.api.entity.ChatMember;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatMemberRepository extends JpaRepository<ChatMember, UUID> {

	List<ChatMember> findByChatId(UUID chatId);

	Optional<ChatMember> findByChatIdAndUserId(UUID chatId, UUID userId);

	boolean existsByChatIdAndUserId(UUID chatId, UUID userId);
}
