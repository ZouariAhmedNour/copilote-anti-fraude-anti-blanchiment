package com.copilote.antifraud.backend.account.service;

import com.copilote.antifraud.backend.account.dto.requests.AccountRequestDto;
import com.copilote.antifraud.backend.account.dto.responses.AccountResponseDto;
import com.copilote.antifraud.backend.account.enums.AccountStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;

public interface AccountService {


    AccountResponseDto generateAccountForClient(Long clientId);


    AccountResponseDto createAccount(AccountRequestDto requestDto);


    AccountResponseDto getAccountById(Long id);


    AccountResponseDto getAccountByNumber(String accountNumber);


    Page<AccountResponseDto> getAllAccounts(Pageable pageable);


    Page<AccountResponseDto> getAccountsByClientId(Long clientId, Pageable pageable);


    AccountResponseDto updateAccountStatus(Long id, AccountStatus status);


    void deleteAccount(Long id);
}
