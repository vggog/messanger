package com.messenger.api.websocket;

import com.messenger.api.security.JwtService;
import com.messenger.api.security.UserPrincipal;
import io.jsonwebtoken.JwtException;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AuthChannelInterceptor implements ChannelInterceptor {

	private final JwtService jwtService;

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
		if (accessor == null) {
			return message;
		}

		if (StompCommand.CONNECT.equals(accessor.getCommand())) {
			String authHeader = firstNativeHeader(accessor, "Authorization");
			if (authHeader == null) {
				authHeader = firstNativeHeader(accessor, "authorization");
			}
			if (authHeader == null || !authHeader.startsWith("Bearer ")) {
				throw new IllegalArgumentException("Missing Bearer token for WebSocket connection");
			}

			String token = authHeader.substring(7);
			try {
				if (!jwtService.isAccessToken(token)) {
					throw new IllegalArgumentException("Invalid access token");
				}
				UUID userId = jwtService.getUserId(token);
				String username = jwtService.getUsername(token);
				UserPrincipal principal = new UserPrincipal(userId, username);
				UsernamePasswordAuthenticationToken authentication =
						new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
				accessor.setUser(authentication);
			} catch (JwtException | IllegalArgumentException ex) {
				throw new IllegalArgumentException("Invalid JWT for WebSocket connection");
			}
		}

		return message;
	}

	private String firstNativeHeader(StompHeaderAccessor accessor, String name) {
		List<String> values = accessor.getNativeHeader(name);
		if (values == null || values.isEmpty()) {
			return null;
		}
		return values.getFirst();
	}
}
