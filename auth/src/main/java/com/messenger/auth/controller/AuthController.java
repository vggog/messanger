package com.messenger.auth.controller;

import com.messenger.auth.dto.LoginRequest;
import com.messenger.auth.dto.PublicUserResponse;
import com.messenger.auth.dto.RefreshRequest;
import com.messenger.auth.dto.RegisterRequest;
import com.messenger.auth.dto.TokenResponse;
import com.messenger.auth.dto.UserResponse;
import com.messenger.auth.service.AuthService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

	private final AuthService authService;

	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	public TokenResponse register(@Valid @RequestBody RegisterRequest request) {
		return authService.register(request);
	}

	@PostMapping("/login")
	public TokenResponse login(@Valid @RequestBody LoginRequest request) {
		return authService.login(request);
	}

	@PostMapping("/refresh")
	public TokenResponse refresh(@Valid @RequestBody RefreshRequest request) {
		return authService.refresh(request.refreshToken());
	}

	@GetMapping("/validate")
	public UserResponse validate(@RequestHeader(value = "Authorization", required = false) String authorization) {
		if (authorization == null || !authorization.startsWith("Bearer ")) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing Bearer token");
		}
		return authService.validateAccessToken(authorization.substring(7));
	}

	@GetMapping("/users")
	public List<PublicUserResponse> listUsers(
			@RequestParam(value = "excludeUserId", required = false) UUID excludeUserId
	) {
		return authService.listUsers(excludeUserId);
	}

	@GetMapping("/users/search")
	public List<PublicUserResponse> searchUsers(@RequestParam("q") String query) {
		return authService.searchUsers(query);
	}

	@GetMapping("/users/{userId}")
	public PublicUserResponse getUser(@PathVariable UUID userId) {
		return authService.getPublicUser(userId);
	}
}
