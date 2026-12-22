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
import java.time.Instant;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "messages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Message {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "chat_id", nullable = false)
	private Chat chat;

	@Column(nullable = false)
	private UUID senderId;

	@Column(nullable = false, length = 64)
	private String senderUsername;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 32, columnDefinition = "varchar(32) default 'TEXT'")
	@Builder.Default
	private MessageType type = MessageType.TEXT;

	@Column(columnDefinition = "TEXT default ''")
	@Builder.Default
	private String content = "";

	@Column(length = 512)
	private String mediaPath;

	@Column(length = 128)
	private String mediaMimeType;

	private Long mediaDurationMs;

	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@PrePersist
	void onCreate() {
		if (createdAt == null) {
			createdAt = Instant.now();
		}
		if (type == null) {
			type = MessageType.TEXT;
		}
		if (content == null) {
			content = "";
		}
	}
}
