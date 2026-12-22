package com.messenger.auth.service;

import com.messenger.auth.config.MailProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {

	private final JavaMailSender mailSender;
	private final MailProperties mailProperties;

	public void sendVerificationCode(String toEmail, String code) {
		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(mailProperties.from());
		message.setTo(toEmail);
		message.setSubject("Messenger verification code");
		message.setText("""
				Your verification code is: %s

				It expires in a few minutes.
				If you did not request this, ignore this email.
				""".formatted(code));
		mailSender.send(message);
	}
}
