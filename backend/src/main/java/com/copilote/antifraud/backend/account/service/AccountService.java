package com.copilote.antifraud.backend.account.service;

import com.copilote.antifraud.backend.account.dto.requests.AccountRequestDto;
import com.copilote.antifraud.backend.account.dto.responses.AccountResponseDto;
import com.copilote.antifraud.backend.account.enums.AccountStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;

public interface AccountService {

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    AccountResponseDto generateAccountForClient(Long clientId);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    AccountResponseDto createAccount(AccountRequestDto requestDto);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    AccountResponseDto getAccountById(Long id);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    AccountResponseDto getAccountByNumber(String accountNumber);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    Page<AccountResponseDto> getAllAccounts(Pageable pageable);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    Page<AccountResponseDto> getAccountsByClientId(Long clientId, Pageable pageable);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    AccountResponseDto updateAccountStatus(Long id, AccountStatus status);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    void deleteAccount(Long id);
}
