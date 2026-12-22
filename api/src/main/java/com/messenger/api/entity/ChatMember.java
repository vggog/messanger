package com.messenger.api.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
		name = "chat_members",
		uniqueConstraints = @UniqueConstraint(columnNames = {"chat_id", "user_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMember {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "chat_id", nullable = false)
	private Chat chat;

	@Column(name = "user_id", nullable = false)
	private UUID userId;

	@Column(nullable = false, length = 64)
	private String username;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 32, columnDefinition = "varchar(32) default 'MEMBER'")
	@Builder.Default
	private MemberRole role = MemberRole.MEMBER;

	@Column(nullable = false, updatable = false)
	private Instant joinedAt;

	@PrePersist
	void onCreate() {
		if (joinedAt == null) {
			joinedAt = Instant.now();
		}
		if (role == null) {
			role = MemberRole.MEMBER;
		}
	}
}
