package com.copilote.antifraud.backend.transaction.service.impl;

import com.copilote.antifraud.backend.account.models.Account;
import com.copilote.antifraud.backend.account.repository.AccountRepository;
import com.copilote.antifraud.backend.beneficiary.entity.Beneficiary;
import com.copilote.antifraud.backend.beneficiary.repository.BeneficiaryRepository;
import com.copilote.antifraud.backend.client.models.Client;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.transaction.dto.request.CreateTransactionRequest;
import com.copilote.antifraud.backend.transaction.dto.request.UpdateTransactionRequest;
import com.copilote.antifraud.backend.transaction.dto.response.TransactionResponse;
import com.copilote.antifraud.backend.transaction.exception.InvalidTransactionException;
import com.copilote.antifraud.backend.transaction.exception.TransactionNotFoundException;
import com.copilote.antifraud.backend.transaction.models.Transaction;
import com.copilote.antifraud.backend.transaction.repository.TransactionRepository;
import com.copilote.antifraud.backend.transaction.service.TransactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final ClientRepository clientRepository;
    private final BeneficiaryRepository beneficiaryRepository;

    @Override
    public TransactionResponse create(CreateTransactionRequest request) {

        Account source = accountRepository.findById(request.getSourceAccountId())
                .orElseThrow(() -> new InvalidTransactionException(
                        "Compte source introuvable : " + request.getSourceAccountId()));

        Account destination = null;
        if (request.getDestinationAccountId() != null) {
            destination = accountRepository.findById(request.getDestinationAccountId())
                    .orElseThrow(() -> new InvalidTransactionException(
                            "Compte destination introuvable : " + request.getDestinationAccountId()));

            if (source.getId().equals(destination.getId())) {
                throw new InvalidTransactionException("Le compte source et destination doivent être différents");
            }
        }

        Beneficiary beneficiary = null;
        if (request.getBeneficiaryId() != null) {
            beneficiary = beneficiaryRepository.findById(request.getBeneficiaryId())
                    .orElseThrow(() -> new InvalidTransactionException(
                            "Bénéficiaire introuvable : " + request.getBeneficiaryId()));
        }

        Client client = clientRepository.findById(request.getClientId())
                .orElseThrow(() -> new InvalidTransactionException(
                        "Client introuvable : " + request.getClientId()));

        Transaction transaction = Transaction.builder()
                .reference(generateReference())
                .type(request.getType())
                .amount(request.getAmount())
                .currency(request.getCurrency())
                .description(request.getDescription())
                .channel(request.getChannel())
                .source(source)
                .destination(destination)
                .beneficiary(beneficiary)
                .client(client)
                .build();

        Transaction saved = transactionRepository.save(transaction);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public TransactionResponse getById(Long id) {
        return transactionRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new TransactionNotFoundException(id));
    }

    @Override
    @Transactional(readOnly = true)
    public TransactionResponse getByReference(String reference) {
        return transactionRepository.findByReference(reference)
                .map(this::toResponse)
                .orElseThrow(() -> new TransactionNotFoundException(reference));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponse> getAll(Pageable pageable) {
        return transactionRepository.findAll(pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponse> getByClient(Long clientId, Pageable pageable) {
        return transactionRepository.findByClientId(clientId, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionResponse> getByAccount(Long accountId, Pageable pageable) {
        return transactionRepository.findBySourceIdOrDestinationId(accountId, accountId, pageable)
                .map(this::toResponse);
    }

    @Override
    public TransactionResponse update(Long id, UpdateTransactionRequest request) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new TransactionNotFoundException(id));

        if (request.getDescription() != null) {
            transaction.setDescription(request.getDescription());
        }
        if (request.getStatus() != null) {
            transaction.setStatus(request.getStatus());
        }

        return toResponse(transactionRepository.save(transaction));
    }

    @Override
    public void delete(Long id) {
        if (!transactionRepository.existsById(id)) {
            throw new TransactionNotFoundException(id);
        }
        transactionRepository.deleteById(id);
    }

    private String generateReference() {
        String ref;
        do {
            ref = "TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (transactionRepository.existsByReference(ref));
        return ref;
    }

    private TransactionResponse toResponse(Transaction t) {
        return TransactionResponse.builder()
                .id(t.getId())
                .reference(t.getReference())
                .type(t.getType())
                .amount(t.getAmount())
                .currency(t.getCurrency())
                .dateTime(t.getDateTime())
                .description(t.getDescription())
                .channel(t.getChannel())
                .status(t.getStatus())
                .sourceAccountId(t.getSource().getId())
                .sourceAccountNumber(t.getSource().getAccountNumber())
                .destinationAccountId(t.getDestination() != null ? t.getDestination().getId() : null)
                .destinationAccountNumber(t.getDestination() != null ? t.getDestination().getAccountNumber() : null)
                .beneficiaryId(t.getBeneficiary() != null ? t.getBeneficiary().getId() : null)
                .beneficiaryName(t.getBeneficiary() != null ? t.getBeneficiary().getName() : null)
                .clientId(t.getClient().getId())
                .clientFullName(t.getClient().getFirstName() + " " + t.getClient().getLastName())
                .build();
    }
}