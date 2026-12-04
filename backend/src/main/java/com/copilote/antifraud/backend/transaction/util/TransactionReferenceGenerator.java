package com.copilote.antifraud.backend.transaction.util;

import com.copilote.antifraud.backend.transaction.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
@RequiredArgsConstructor
public class TransactionReferenceGenerator {

    private static final String PREFIX = "TXN";

    private static final SecureRandom RANDOM =
            new SecureRandom();

    private final TransactionRepository transactionRepository;


    public String generate() {

        String candidate;

        do {
            candidate = buildCandidate();
        } while (
                transactionRepository.existsByReference(candidate)
        );

        return candidate;
    }


    private String buildCandidate() {

        long timestamp =
                System.currentTimeMillis();

        int random =
                RANDOM.nextInt(10000);

        return PREFIX
                + "-"
                + timestamp
                + "-"
                + String.format("%04d", random);
    }
}