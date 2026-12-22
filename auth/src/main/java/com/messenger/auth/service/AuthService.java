package com.messenger.auth.service;

import com.messenger.auth.config.MailProperties;
import com.messenger.auth.dto.LoginRequest;
import com.messenger.auth.dto.PublicUserResponse;
import com.messenger.auth.dto.RegisterRequest;
import com.messenger.auth.dto.RegisterStartedResponse;
import com.messenger.auth.dto.TokenResponse;
import com.messenger.auth.dto.UserResponse;
import com.messenger.auth.entity.PendingRegistration;
import com.messenger.auth.entity.RefreshToken;
import com.messenger.auth.entity.User;
import com.messenger.auth.repository.PendingRegistrationRepository;
import com.messenger.auth.repository.RefreshTokenRepository;
import com.messenger.auth.repository.UserRepository;
import com.messenger.auth.security.JwtService;
import io.jsonwebtoken.JwtException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {

	private final UserRepository userRepository;
	private final PendingRegistrationRepository pendingRegistrationRepository;
	private final RefreshTokenRepository refreshTokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final EmailService emailService;
	private final MailProperties mailProperties;
	private final SecureRandom secureRandom = new SecureRandom();

	@Transactional
	public TokenResponse register(RegisterRequest request) {
		String username = request.username().trim();
		String email = request.email().trim().toLowerCase();

		if (userRepository.existsByUsername(username)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already taken");
		}
		if (userRepository.existsByEmail(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
		}

		pendingRegistrationRepository.deleteByEmailIgnoreCase(email);
		pendingRegistrationRepository.deleteByUsernameIgnoreCase(username);

		User user = User.builder()
				.username(username)
				.email(email)
				.passwordHash(passwordEncoder.encode(request.password()))
				.build();
		userRepository.save(user);
		return issueTokens(user);
	}

	@Transactional
	public TokenResponse verifyRegistration(String emailRaw, String code) {
		String email = emailRaw.trim().toLowerCase();
		PendingRegistration pending = pendingRegistrationRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No pending registration for this email"));

		if (pending.getExpiresAt().isBefore(Instant.now())) {
			pendingRegistrationRepository.delete(pending);
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification code expired");
		}

		if (pending.getAttempts() >= mailProperties.maxAttempts()) {
			pendingRegistrationRepository.delete(pending);
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Too many invalid attempts");
		}

		if (!pending.getCode().equals(code.trim())) {
			pending.setAttempts(pending.getAttempts() + 1);
			pendingRegistrationRepository.save(pending);
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid verification code");
		}

		if (userRepository.existsByUsername(pending.getUsername()) || userRepository.existsByEmail(pending.getEmail())) {
			pendingRegistrationRepository.delete(pending);
			throw new ResponseStatusException(HttpStatus.CONFLICT, "User already registered");
		}

		User user = User.builder()
				.username(pending.getUsername())
				.email(pending.getEmail())
				.passwordHash(pending.getPasswordHash())
				.build();
		userRepository.save(user);
		pendingRegistrationRepository.delete(pending);
		return issueTokens(user);
	}

	@Transactional
	public RegisterStartedResponse resendCode(String emailRaw) {
		String email = emailRaw.trim().toLowerCase();
		PendingRegistration pending = pendingRegistrationRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No pending registration for this email"));

		String code = generateCode();
		pending.setCode(code);
		pending.setExpiresAt(Instant.now().plusMillis(mailProperties.codeExpirationMs()));
		pending.setAttempts(0);
		pendingRegistrationRepository.save(pending);
		emailService.sendVerificationCode(email, code);

		return new RegisterStartedResponse(
				email,
				"Verification code resent",
				mailProperties.codeExpirationMs() / 1000
		);
	}

	@Transactional
	public TokenResponse login(LoginRequest request) {
		User user = userRepository.findByUsername(request.username())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));

		if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
		}

		return issueTokens(user);
	}

	@Transactional
	public TokenResponse refresh(String refreshTokenValue) {
		RefreshToken stored = refreshTokenRepository.findByToken(refreshTokenValue)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

		if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired or revoked");
		}

		try {
			jwtService.parseClaims(refreshTokenValue);
		} catch (JwtException ex) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token");
		}

		stored.setRevoked(true);
		refreshTokenRepository.save(stored);

		return issueTokens(stored.getUser());
	}

	@Transactional(readOnly = true)
	public UserResponse validateAccessToken(String accessToken) {
		try {
			if (!jwtService.isAccessToken(accessToken)) {
				throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not an access token");
			}
			UUID userId = jwtService.getUserId(accessToken);
			User user = userRepository.findById(userId)
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
			return new UserResponse(user.getId(), user.getUsername(), user.getEmail());
		} catch (JwtException | IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid access token");
		}
	}

	@Transactional(readOnly = true)
	public PublicUserResponse getPublicUser(UUID userId) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
		return toPublicUser(user);
	}

	@Transactional(readOnly = true)
	public List<PublicUserResponse> listUsers(UUID excludeUserId) {
		List<User> users = excludeUserId == null
				? userRepository.findAllByOrderByUsernameAsc(PageRequest.of(0, 200))
				: userRepository.findByIdNotOrderByUsernameAsc(excludeUserId, PageRequest.of(0, 200));
		return users.stream().map(this::toPublicUser).toList();
	}

	@Transactional(readOnly = true)
	public List<PublicUserResponse> searchUsers(String rawQuery) {
		String query = rawQuery == null ? "" : rawQuery.trim();
		if (query.length() < 2) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Query must be at least 2 characters");
		}

		Map<UUID, PublicUserResponse> results = new LinkedHashMap<>();

		try {
			UUID exactId = UUID.fromString(query);
			userRepository.findById(exactId).ifPresent(user -> results.put(user.getId(), toPublicUser(user)));
		} catch (IllegalArgumentException ignored) {
			// not a full UUID
		}

		userRepository.findByUsernameContainingIgnoreCaseOrderByUsernameAsc(query, PageRequest.of(0, 20))
				.forEach(user -> results.putIfAbsent(user.getId(), toPublicUser(user)));

		return new ArrayList<>(results.values()).stream().limit(20).toList();
	}

	private PublicUserResponse toPublicUser(User user) {
		return new PublicUserResponse(user.getId(), user.getUsername());
	}

	private String generateCode() {
		int value = secureRandom.nextInt(1_000_000);
		return String.format("%06d", value);
	}

	private TokenResponse issueTokens(User user) {
		String accessToken = jwtService.generateAccessToken(user);
		String refreshTokenValue = jwtService.generateRefreshToken(user);

		RefreshToken refreshToken = RefreshToken.builder()
				.user(user)
				.token(refreshTokenValue)
				.expiresAt(Instant.now().plusMillis(jwtService.getRefreshTokenExpirationMs()))
				.revoked(false)
				.build();
		refreshTokenRepository.save(refreshToken);

		return new TokenResponse(
				accessToken,
				refreshTokenValue,
				"Bearer",
				jwtService.getAccessTokenExpirationMs() / 1000,
				user.getId(),
				user.getUsername()
		);
	}
}
