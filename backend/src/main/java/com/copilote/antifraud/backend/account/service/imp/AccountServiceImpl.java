package com.copilote.antifraud.backend.account.service.imp;

import com.copilote.antifraud.backend.account.dto.requests.AccountRequestDto;
import com.copilote.antifraud.backend.account.dto.responses.AccountResponseDto;
import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.account.enums.AccountStatus;
import com.copilote.antifraud.backend.account.enums.AccountType;
import com.copilote.antifraud.backend.account.models.Account;
import com.copilote.antifraud.backend.account.repository.AccountRepository;
import com.copilote.antifraud.backend.account.service.AccountService;
import com.copilote.antifraud.backend.account.util.AccountNumberGenerator;
import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.client.models.Client;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
@Transactional
@PreAuthorize(SecurityRoles.SUPER_ADMIN)
public class AccountServiceImpl implements AccountService {

    private final AccountRepository accountRepository;
    private final ClientRepository clientRepository;
    private final AccountNumberGenerator accountNumberGenerator;

    @Override
    public AccountResponseDto generateAccountForClient(Long clientId) {
        Client client = findClientOrThrow(clientId);

        Account account = Account.builder()
                .accountNumber(accountNumberGenerator.generate())
                .type(AccountType.COURANT)
                .balance(BigDecimal.ZERO)
                .currency(AccountCurrency.TND)
                .status(AccountStatus.ACTIVE)
                .client(client)
                .build();

        Account saved = accountRepository.save(account);
        return toResponseDto(saved);
    }

    @Override
    public AccountResponseDto createAccount(AccountRequestDto requestDto) {
        Client client = findClientOrThrow(requestDto.getClientId());

        Account account = Account.builder()
                .accountNumber(accountNumberGenerator.generate())
                .type(requestDto.getType() != null ? requestDto.getType() : AccountType.COURANT)
                .balance(requestDto.getInitialBalance() != null ? requestDto.getInitialBalance() : BigDecimal.ZERO)
                .currency(requestDto.getCurrency() != null ? requestDto.getCurrency() : AccountCurrency.TND)
                .status(AccountStatus.ACTIVE)
                .client(client)
                .build();

        Account saved = accountRepository.save(account);
        return toResponseDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AccountResponseDto getAccountById(Long id) {
        return toResponseDto(findAccountOrThrow(id));
    }

    @Override
    @Transactional(readOnly = true)
    public AccountResponseDto getAccountByNumber(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found with number: " + accountNumber));
        return toResponseDto(account);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AccountResponseDto> getAllAccounts(Pageable pageable) {
        return accountRepository.findAll(pageable).map(this::toResponseDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AccountResponseDto> getAccountsByClientId(Long clientId, Pageable pageable) {
        findClientOrThrow(clientId);
        return accountRepository.findByClientId(clientId, pageable).map(this::toResponseDto);
    }

    @Override
    public AccountResponseDto updateAccountStatus(Long id, AccountStatus status) {
        Account account = findAccountOrThrow(id);
        account.setStatus(status);
        Account updated = accountRepository.save(account);
        return toResponseDto(updated);
    }

    @Override
    public void deleteAccount(Long id) {
        Account account = findAccountOrThrow(id);
        accountRepository.delete(account);
    }

    private Account findAccountOrThrow(Long id) {
        return accountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found with id: " + id));
    }

    private Client findClientOrThrow(Long clientId) {
        return clientRepository.findById(clientId)
                .orElseThrow(() -> new ResourceNotFoundException("Client not found with id: " + clientId));
    }

    private AccountResponseDto toResponseDto(Account account) {
        return AccountResponseDto.builder()
                .id(account.getId())
                .accountNumber(account.getAccountNumber())
                .type(account.getType())
                .balance(account.getBalance())
                .currency(account.getCurrency())
                .creationDate(account.getCreationDate())
                .status(account.getStatus())
                .clientId(account.getClient().getId())
                .build();
    }
}
