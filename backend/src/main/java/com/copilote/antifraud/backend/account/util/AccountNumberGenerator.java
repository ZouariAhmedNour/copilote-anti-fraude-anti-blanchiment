package com.copilote.antifraud.backend.account.util;

import com.copilote.antifraud.backend.account.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
@RequiredArgsConstructor
public class AccountNumberGenerator {

    private static final String BANK_CODE = "32";
    private static final String BRANCH_CODE = "001";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AccountRepository accountRepository;

    public String generate() {
        String candidate;
        do {
            candidate = buildCandidate();
        } while (accountRepository.existsByAccountNumber(candidate));
        return candidate;
    }

    private String buildCandidate() {
        StringBuilder body = new StringBuilder();
        for (int i = 0; i < 13; i++) {
            body.append(RANDOM.nextInt(10));
        }
        String base = BANK_CODE + BRANCH_CODE + body;
        String key = computeKey(base);
        return base + key;
    }

    private String computeKey(String base) {
        long numericBase = Long.parseLong(base);
        long remainder = numericBase % 97;
        long key = 97 - remainder;
        return String.format("%02d", key % 100);
    }
}
