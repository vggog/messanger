package com.messenger.auth.repository;

import com.messenger.auth.entity.User;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {

	Optional<User> findByUsername(String username);

	Optional<User> findByEmail(String email);

	boolean existsByUsername(String username);

	boolean existsByEmail(String email);

	List<User> findByUsernameContainingIgnoreCaseOrderByUsernameAsc(String username, Pageable pageable);

	List<User> findAllByOrderByUsernameAsc(Pageable pageable);

	List<User> findByIdNotOrderByUsernameAsc(UUID userId, Pageable pageable);
}
