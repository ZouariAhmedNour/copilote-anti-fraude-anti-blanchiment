package com.copilote.antifraud.backend.account.repository;

import com.copilote.antifraud.backend.account.models.Account;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {

    Optional<Account> findByAccountNumber(String accountNumber);

    boolean existsByAccountNumber(String accountNumber);

    Page<Account> findByClientId(Long clientId, Pageable pageable);

    long countByClientId(Long clientId);
}
