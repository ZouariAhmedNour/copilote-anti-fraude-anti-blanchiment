package com.copilote.antifraud.backend.transaction.service.impl;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.account.enums.AccountStatus;
import com.copilote.antifraud.backend.account.models.Account;
import com.copilote.antifraud.backend.account.repository.AccountRepository;

import com.copilote.antifraud.backend.alert.dto.request.CreateAlertRequestDto;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.service.AlertService;

import com.copilote.antifraud.backend.beneficiary.entity.Beneficiary;
import com.copilote.antifraud.backend.beneficiary.service.BeneficiaryService;

import com.copilote.antifraud.backend.client.models.Client;

import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.risk.service.RiskEngineService;

import com.copilote.antifraud.backend.transaction.dto.request.TransactionRequestDto;
import com.copilote.antifraud.backend.transaction.dto.response.TransactionResponseDto;

import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import com.copilote.antifraud.backend.transaction.enums.TransactionType;

import com.copilote.antifraud.backend.transaction.exception.CurrencyMismatchException;
import com.copilote.antifraud.backend.transaction.exception.InsufficientBalanceException;
import com.copilote.antifraud.backend.transaction.exception.InvalidSwiftCodeException;
import com.copilote.antifraud.backend.transaction.exception.InvalidTransactionException;
import com.copilote.antifraud.backend.transaction.exception.TransactionNotFoundException;

import com.copilote.antifraud.backend.transaction.entity.Transaction;
import com.copilote.antifraud.backend.transaction.repository.TransactionRepository;
import com.copilote.antifraud.backend.transaction.service.TransactionService;
import com.copilote.antifraud.backend.transaction.util.TransactionReferenceGenerator;

import jakarta.persistence.EntityNotFoundException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class TransactionServiceImpl
        implements TransactionService {


    private final TransactionRepository transactionRepository;

    private final AccountRepository accountRepository;

    private final BeneficiaryService beneficiaryService;

    private final TransactionReferenceGenerator referenceGenerator;

    private final RiskEngineService riskEngineService;

    private final AlertService alertService;


    // ============================================================
    // CREATE TRANSACTION
    // ============================================================

    @Override
    public TransactionResponseDto createTransaction(
            TransactionRequestDto requestDto
    ) {

        if (requestDto == null) {
            throw new InvalidTransactionException(
                    "Transaction request cannot be null"
            );
        }


        // --------------------------------------------------------
        // 1. Account source
        // --------------------------------------------------------

        Account sourceAccount =
                findAccountOrThrow(
                        requestDto.getSourceAccountId()
                );


        // --------------------------------------------------------
        // 2. Account status
        // --------------------------------------------------------

        if (sourceAccount.getStatus() != AccountStatus.ACTIVE) {

            throw new InvalidTransactionException(
                    "Source account "
                            + sourceAccount.getAccountNumber()
                            + " is not ACTIVE"
            );
        }


        // --------------------------------------------------------
        // 3. Amount
        // --------------------------------------------------------

        BigDecimal amount =
                requestDto.getAmount();

        if (amount == null
                || amount.compareTo(BigDecimal.ZERO) <= 0) {

            throw new InvalidTransactionException(
                    "Transaction amount must be greater than zero"
            );
        }


        // --------------------------------------------------------
        // 4. Currency
        // --------------------------------------------------------

        AccountCurrency sourceCurrency =
                sourceAccount.getCurrency();

        AccountCurrency transactionCurrency =
                requestDto.getCurrency();

        if (transactionCurrency == null) {
            transactionCurrency = sourceCurrency;
        }

        if (sourceCurrency != transactionCurrency) {

            throw new CurrencyMismatchException(
                    "Transaction currency "
                            + transactionCurrency
                            + " does not match source account currency "
                            + sourceCurrency
            );
        }


        // --------------------------------------------------------
        // 5. Transaction type
        // --------------------------------------------------------

        TransactionType transactionType =
                requestDto.getType() != null
                        ? requestDto.getType()
                        : TransactionType.STANDARD;


        // --------------------------------------------------------
        // 6. Beneficiary country
        // --------------------------------------------------------

        String beneficiaryCountry =
                normalize(
                        requestDto.getBeneficiaryCountry()
                );

        if (beneficiaryCountry == null) {

            throw new InvalidTransactionException(
                    "Beneficiary country is required"
            );
        }


        boolean internationalByCountry =
                !isTunisia(beneficiaryCountry);

        boolean internationalByType =
                transactionType ==
                        TransactionType.INTERNATIONAL;

        boolean international =
                internationalByCountry
                        || internationalByType;


        // --------------------------------------------------------
        // 7. SWIFT
        // --------------------------------------------------------

        String swiftCode = null;

        if (international) {

            if (requestDto.getSwiftCode() == null
                    || requestDto.getSwiftCode().isBlank()) {

                throw new InvalidSwiftCodeException(
                        "SWIFT/BIC code is required for international transactions"
                );
            }

            swiftCode =
                    requestDto.getSwiftCode()
                            .trim()
                            .toUpperCase(Locale.ROOT);

            if (!isValidSwift(swiftCode)) {

                throw new InvalidSwiftCodeException(
                        "Invalid SWIFT/BIC code: "
                                + requestDto.getSwiftCode()
                );
            }

            transactionType =
                    TransactionType.INTERNATIONAL;

        } else {

            /*
             * Une transaction locale ne doit pas avoir
             * INTERNATIONAL comme type.
             */
            if (transactionType ==
                    TransactionType.INTERNATIONAL) {

                throw new InvalidTransactionException(
                        "INTERNATIONAL transaction requires a foreign beneficiary country or valid international data"
                );
            }
        }


        // --------------------------------------------------------
        // 8. RIB
        // --------------------------------------------------------

        String beneficiaryRib =
                normalize(
                        requestDto.getBeneficiaryRib()
                );

        if (beneficiaryRib == null) {

            throw new InvalidTransactionException(
                    "Beneficiary RIB is required"
            );
        }


        // --------------------------------------------------------
        // 9. Prevent self transfer
        // --------------------------------------------------------

        if (sourceAccount.getAccountNumber()
                .equalsIgnoreCase(beneficiaryRib)) {

            throw new InvalidTransactionException(
                    "Cannot transfer to the source account itself"
            );
        }


        // --------------------------------------------------------
        // 10. Balance
        // --------------------------------------------------------

        if (sourceAccount.getBalance() == null) {

            throw new InvalidTransactionException(
                    "Source account balance is not available"
            );
        }

        if (sourceAccount.getBalance()
                .compareTo(amount) < 0) {

            throw new InsufficientBalanceException(
                    "Insufficient balance on account "
                            + sourceAccount.getAccountNumber()
            );
        }


        // --------------------------------------------------------
        // 11. Client owner
        // --------------------------------------------------------

        Client owner =
                sourceAccount.getClient();

        if (owner == null) {

            throw new InvalidTransactionException(
                    "Source account has no owner"
            );
        }


        // --------------------------------------------------------
        // 12. Resolve beneficiary
        // --------------------------------------------------------

        Beneficiary beneficiary =
                beneficiaryService.resolveForTransaction(
                        owner,
                        beneficiaryRib,
                        beneficiaryCountry,
                        requestDto.getBeneficiaryFullName(),
                        requestDto.getBeneficiaryBankName()
                );

        if (beneficiary == null) {

            throw new InvalidTransactionException(
                    "Unable to resolve beneficiary"
            );
        }


        // --------------------------------------------------------
        // 13. New beneficiary
        // --------------------------------------------------------

        boolean newBeneficiary =
                Boolean.TRUE.equals(
                        beneficiary.isBrandNew()
                );


        // --------------------------------------------------------
        // 14. New country
        // --------------------------------------------------------

        boolean newCountry =
                !transactionRepository
                        .existsBySourceAccount_Client_IdAndBeneficiary_CountryIgnoreCaseAndStatus(
                                owner.getId(),
                                beneficiary.getCountry(),
                                TransactionStatus.COMPLETED
                        );


        // --------------------------------------------------------
        // 15. Debit account
        // --------------------------------------------------------

        sourceAccount.setBalance(
                sourceAccount
                        .getBalance()
                        .subtract(amount)
        );

        accountRepository.save(sourceAccount);


        // --------------------------------------------------------
        // 16. Create transaction
        // --------------------------------------------------------

        Transaction transaction =
                Transaction.builder()
                        .reference(
                                referenceGenerator.generate()
                        )
                        .sourceAccount(sourceAccount)
                        .beneficiary(beneficiary)
                        .amount(amount)
                        .currency(transactionCurrency)
                        .swiftCode(swiftCode)
                        .motif(
                                requestDto
                                        .getMotif()
                                        .trim()
                        )
                        .type(transactionType)
                        .status(TransactionStatus.COMPLETED)
                        .newBeneficiary(newBeneficiary)
                        .newCountry(newCountry)
                        .build();


        // --------------------------------------------------------
        // 17. Save transaction
        // --------------------------------------------------------

        Transaction saved =
                transactionRepository.save(transaction);


        // --------------------------------------------------------
        // 18. Register beneficiary usage
        // --------------------------------------------------------

        beneficiaryService.registerUsage(
                beneficiary
        );

        transactionRepository.flush();


        // --------------------------------------------------------
        // 19. Automatic Risk Evaluation & Alert Triggering
        // --------------------------------------------------------

        triggerRiskEvaluationAndAlert(saved);


        // --------------------------------------------------------
        // 20. Response
        // --------------------------------------------------------

        return toResponseDto(saved);
    }


    // ============================================================
    // GET BY ID
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public TransactionResponseDto getTransactionById(
            Long id
    ) {

        return toResponseDto(
                findTransactionOrThrow(id)
        );
    }


    // ============================================================
    // GET BY REFERENCE
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public TransactionResponseDto getTransactionByReference(
            String reference
    ) {

        if (reference == null
                || reference.isBlank()) {

            throw new TransactionNotFoundException(
                    "Reference is empty"
            );
        }

        Transaction transaction =
                transactionRepository
                        .findByReference(
                                reference.trim()
                        )
                        .orElseThrow(
                                () ->
                                        new TransactionNotFoundException(
                                                reference
                                        )
                        );

        return toResponseDto(transaction);
    }


    // ============================================================
    // GET ALL
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponseDto> getAllTransactions(
            Pageable pageable
    ) {

        return transactionRepository
                .findAll(pageable)
                .map(this::toResponseDto);
    }


    // ============================================================
    // GET BY ACCOUNT
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponseDto> getTransactionsByAccount(
            Long accountId,
            Pageable pageable
    ) {

        findAccountOrThrow(accountId);

        return transactionRepository
                .findBySourceAccountId(
                        accountId,
                        pageable
                )
                .map(this::toResponseDto);
    }


    // ============================================================
    // GET BY CLIENT
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponseDto> getTransactionsByClient(
            Long clientId,
            Pageable pageable
    ) {

        return transactionRepository
                .findBySourceAccount_Client_Id(
                        clientId,
                        pageable
                )
                .map(this::toResponseDto);
    }


    // ============================================================
    // GET BY BENEFICIARY
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponseDto> getTransactionsByBeneficiary(
            Long beneficiaryId,
            Pageable pageable
    ) {

        return transactionRepository
                .findByBeneficiaryId(
                        beneficiaryId,
                        pageable
                )
                .map(this::toResponseDto);
    }


    // ============================================================
    // DELETE
    // ============================================================

    @Override
    public void deleteTransaction(Long id) {

        Transaction transaction =
                findTransactionOrThrow(id);

        transactionRepository.delete(transaction);
    }


    // ============================================================
    // FIND ACCOUNT
    // ============================================================

    private Account findAccountOrThrow(
            Long id
    ) {

        if (id == null) {

            throw new InvalidTransactionException(
                    "Account id is required"
            );
        }

        return accountRepository
                .findById(id)
                .orElseThrow(
                        () ->
                                new EntityNotFoundException(
                                        "Account not found with id: "
                                                + id
                                )
                );
    }

    // ============================================================
    // OWNERSHIP CHECK
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public void assertAccountOwnedBy(
            Long accountId,
            UUID keycloakUserId
    ) {

        Account account =
                findAccountOrThrow(accountId);

        Client owner =
                account.getClient();

        // Adapte String.valueOf si keycloakId est déjà un UUID dans Client
        boolean owned =
                owner != null
                        && owner.getKeycloakId() != null
                        && String.valueOf(owner.getKeycloakId())
                        .equals(keycloakUserId.toString());

        if (!owned) {

            throw new AccessDeniedException(
                    "Ce compte ne vous appartient pas"
            );
        }
    }


    // ============================================================
    // FIND TRANSACTION
    // ============================================================

    private Transaction findTransactionOrThrow(
            Long id
    ) {

        if (id == null) {

            throw new TransactionNotFoundException(
                    0L
            );
        }

        return transactionRepository
                .findById(id)
                .orElseThrow(
                        () ->
                                new TransactionNotFoundException(
                                        id
                                )
                );
    }


    // ============================================================
    // NORMALIZE
    // ============================================================

    private String normalize(
            String value
    ) {

        if (value == null) {
            return null;
        }

        String result =
                value.trim();

        return result.isEmpty()
                ? null
                : result;
    }


    // ============================================================
    // IS TUNISIA
    // ============================================================

    private boolean isTunisia(
            String country
    ) {

        if (country == null) {
            return false;
        }

        String normalized =
                country
                        .trim()
                        .toLowerCase(Locale.ROOT);

        return normalized.equals("tunisie")
                || normalized.equals("tunisia")
                || normalized.equals("tn");
    }


    // ============================================================
    // SWIFT VALIDATION
    // ============================================================

    private boolean isValidSwift(
            String swiftCode
    ) {

        return swiftCode != null
                && swiftCode.matches(
                "^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$"
        );
    }


    // ============================================================
    // ENTITY -> DTO
    // ============================================================

    private TransactionResponseDto toResponseDto(
            Transaction transaction
    ) {

        if (transaction == null) {
            return null;
        }

        Beneficiary beneficiary =
                transaction.getBeneficiary();

        Account sourceAccount =
                transaction.getSourceAccount();


        return TransactionResponseDto.builder()

                .id(
                        transaction.getId()
                )

                .reference(
                        transaction.getReference()
                )

                .sourceAccountId(
                        sourceAccount != null
                                ? sourceAccount.getId()
                                : null
                )

                .sourceAccountNumber(
                        sourceAccount != null
                                ? sourceAccount.getAccountNumber()
                                : null
                )

                .beneficiaryId(
                        beneficiary != null
                                ? beneficiary.getId()
                                : null
                )

                .beneficiaryRib(
                        beneficiary != null
                                ? beneficiary.getRib()
                                : null
                )

                .beneficiaryFullName(
                        beneficiary != null
                                ? beneficiary.getFullName()
                                : null
                )

                .beneficiaryCountry(
                        beneficiary != null
                                ? beneficiary.getCountry()
                                : null
                )

                .swiftCode(
                        transaction.getSwiftCode()
                )

                .amount(
                        transaction.getAmount()
                )

                .currency(
                        transaction.getCurrency()
                )

                .motif(
                        transaction.getMotif()
                )

                .type(
                        transaction.getType()
                )

                .status(
                        transaction.getStatus()
                )

                .newBeneficiary(
                        transaction.getNewBeneficiary()
                )

                .newCountry(
                        transaction.getNewCountry()
                )

                .transactionDate(
                        transaction.getTransactionDate()
                )

                .creationDate(
                        transaction.getCreationDate()
                )

                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponseDto> getTransactionsReceivedByAccount(
            Long accountId,
            Pageable pageable
    ) {

        Account account =
                findAccountOrThrow(accountId);

        return transactionRepository
                .findByBeneficiary_RibIgnoreCase(
                        account.getAccountNumber(),
                        pageable
                )
                .map(this::toResponseDto);
    }


    // ============================================================
    // AUTOMATIC RISK EVALUATION & ALERT TRIGGERING
    // ============================================================

    private void triggerRiskEvaluationAndAlert(Transaction transaction) {
        try {
            RiskAssessmentResponseDto assessment = riskEngineService.evaluateTransaction(transaction.getId());

            if (Boolean.TRUE.equals(assessment.getAlertTriggered())) {
                AlertSeverity severity = mapRiskLevelToAlertSeverity(assessment.getRiskLevel());

                CreateAlertRequestDto alertDto = CreateAlertRequestDto.builder()
                        .title("Alerte Fraude : " + (assessment.getRiskLevel() != null ? assessment.getRiskLevel().getLabel() : "Suspicion détectée"))
                        .description(assessment.getAlertReason() != null ? assessment.getAlertReason()
                                : "Anomalie comportementale détectée automatiquement (Score: " + assessment.getTotalScore() + "/100)")
                        .severity(severity)
                        .riskScore(assessment.getTotalScore() != null ? BigDecimal.valueOf(assessment.getTotalScore()) : BigDecimal.valueOf(70))
                        .clientId(transaction.getSourceAccount() != null && transaction.getSourceAccount().getClient() != null
                                ? transaction.getSourceAccount().getClient().getId() : null)
                        .transactionId(transaction.getId())
                        .build();

                alertService.create(alertDto);
                log.warn("Alerte de fraude automatique créée pour transaction {} (client {}) - Score: {}, Sévérité: {}",
                        transaction.getId(), alertDto.getClientId(), assessment.getTotalScore(), severity);
            } else {
                log.info("Transaction {} évaluée conforme par le moteur de risque (Score: {})",
                        transaction.getId(), assessment.getTotalScore());
            }
        } catch (Exception ex) {
            log.error("Erreur lors de l'évaluation automatique du risque pour la transaction {}: {}",
                    transaction.getId(), ex.getMessage(), ex);
        }
    }

    private AlertSeverity mapRiskLevelToAlertSeverity(RiskLevel level) {
        if (level == null) {
            return AlertSeverity.MEDIUM;
        }
        return switch (level) {
            case CRITICAL -> AlertSeverity.CRITICAL;
            case HIGH -> AlertSeverity.HIGH;
            case MEDIUM -> AlertSeverity.MEDIUM;
            case NORMAL -> AlertSeverity.LOW;
        };
    }
}