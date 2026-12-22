package com.messenger.api.repository;

import com.messenger.api.entity.Chat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChatRepository extends JpaRepository<Chat, UUID> {

	@Query("""
			select distinct c from Chat c
			join c.members m
			where m.userId = :userId
			order by c.createdAt desc
			""")
	List<Chat> findAllByMemberUserId(@Param("userId") UUID userId);

	@Query("""
			select c from Chat c
			join c.members m1
			join c.members m2
			where c.type = com.messenger.api.entity.ChatType.DIRECT
			  and m1.userId = :userA
			  and m2.userId = :userB
			""")
	Optional<Chat> findDirectBetween(@Param("userA") UUID userA, @Param("userB") UUID userB);
}
