package com.messenger.auth.security;

import com.messenger.auth.config.JwtProperties;
import com.messenger.auth.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

	private final JwtProperties properties;
	private final SecretKey secretKey;

	public JwtService(JwtProperties properties) {
		this.properties = properties;
		this.secretKey = Keys.hmacShaKeyFor(properties.secret().getBytes(StandardCharsets.UTF_8));
	}

	public String generateAccessToken(User user) {
		Instant now = Instant.now();
		Instant expiry = now.plusMillis(properties.accessTokenExpirationMs());
		return Jwts.builder()
				.subject(user.getId().toString())
				.claim("username", user.getUsername())
				.claim("type", "access")
				.issuedAt(Date.from(now))
				.expiration(Date.from(expiry))
				.signWith(secretKey)
				.compact();
	}

	public String generateRefreshToken(User user) {
		Instant now = Instant.now();
		Instant expiry = now.plusMillis(properties.refreshTokenExpirationMs());
		return Jwts.builder()
				.subject(user.getId().toString())
				.claim("type", "refresh")
				.id(UUID.randomUUID().toString())
				.issuedAt(Date.from(now))
				.expiration(Date.from(expiry))
				.signWith(secretKey)
				.compact();
	}

	public Claims parseClaims(String token) {
		return Jwts.parser()
				.verifyWith(secretKey)
				.build()
				.parseSignedClaims(token)
				.getPayload();
	}

	public UUID getUserId(String token) {
		return UUID.fromString(parseClaims(token).getSubject());
	}

	public boolean isAccessToken(String token) {
		return "access".equals(parseClaims(token).get("type", String.class));
	}

	public long getAccessTokenExpirationMs() {
		return properties.accessTokenExpirationMs();
	}

	public long getRefreshTokenExpirationMs() {
		return properties.refreshTokenExpirationMs();
	}
}
