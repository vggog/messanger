package com.messenger.api.service;

import com.messenger.api.config.MediaProperties;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MediaStorageService {

	private static final Set<String> ALLOWED_VOICE_TYPES = Set.of(
			"audio/webm",
			"audio/ogg",
			"audio/mpeg",
			"audio/mp4",
			"audio/wav",
			"audio/x-wav",
			"audio/wave"
	);

	private final Path storageDir;
	private final long maxVoiceBytes;

	public MediaStorageService(MediaProperties properties) throws IOException {
		this.storageDir = Path.of(properties.storageDir()).toAbsolutePath().normalize();
		this.maxVoiceBytes = properties.maxVoiceBytes();
		Files.createDirectories(this.storageDir);
	}

	public StoredMedia storeVoice(MultipartFile file) {
		if (file == null || file.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Voice file is required");
		}
		if (file.getSize() > maxVoiceBytes) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Voice file is too large");
		}

		String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
		if (!ALLOWED_VOICE_TYPES.contains(contentType) && !contentType.startsWith("audio/")) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported audio type");
		}

		String extension = extensionFor(contentType, file.getOriginalFilename());
		String filename = UUID.randomUUID() + extension;
		Path target = storageDir.resolve(filename).normalize();
		if (!target.startsWith(storageDir)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid media path");
		}

		try (InputStream inputStream = file.getInputStream()) {
			Files.copy(inputStream, target, StandardCopyOption.REPLACE_EXISTING);
		} catch (IOException ex) {
			throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store media");
		}

		return new StoredMedia(filename, contentType.isBlank() ? "audio/webm" : contentType);
	}

	public Path resolve(String mediaPath) {
		if (mediaPath == null || mediaPath.isBlank() || mediaPath.contains("..") || mediaPath.contains("/") || mediaPath.contains("\\")) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found");
		}
		Path target = storageDir.resolve(mediaPath).normalize();
		if (!target.startsWith(storageDir) || !Files.exists(target)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found");
		}
		return target;
	}

	private String extensionFor(String contentType, String originalFilename) {
		if (originalFilename != null) {
			int dot = originalFilename.lastIndexOf('.');
			if (dot >= 0 && dot < originalFilename.length() - 1) {
				return originalFilename.substring(dot).toLowerCase();
			}
		}
		return switch (contentType) {
			case "audio/ogg" -> ".ogg";
			case "audio/mpeg" -> ".mp3";
			case "audio/mp4" -> ".m4a";
			case "audio/wav", "audio/x-wav", "audio/wave" -> ".wav";
			default -> ".webm";
		};
	}

	public record StoredMedia(String path, String mimeType) {
	}
}
