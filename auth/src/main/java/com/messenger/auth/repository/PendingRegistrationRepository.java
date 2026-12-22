package com.messenger.auth.repository;

import com.messenger.auth.entity.PendingRegistration;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PendingRegistrationRepository extends JpaRepository<PendingRegistration, UUID> {

	Optional<PendingRegistration> findByEmailIgnoreCase(String email);

	boolean existsByUsernameIgnoreCase(String username);

	boolean existsByEmailIgnoreCase(String email);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("delete from PendingRegistration p where lower(p.email) = lower(:email)")
	void deleteByEmailIgnoreCase(@Param("email") String email);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("delete from PendingRegistration p where lower(p.username) = lower(:username)")
	void deleteByUsernameIgnoreCase(@Param("username") String username);
}
