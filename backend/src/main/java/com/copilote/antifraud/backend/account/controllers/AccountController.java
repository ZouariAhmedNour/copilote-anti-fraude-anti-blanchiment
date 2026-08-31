package com.copilote.antifraud.backend.account.controllers;

import com.copilote.antifraud.backend.account.dto.requests.AccountRequestDto;
import com.copilote.antifraud.backend.account.dto.responses.AccountResponseDto;
import com.copilote.antifraud.backend.account.enums.AccountStatus;
import com.copilote.antifraud.backend.account.service.AccountService;
import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/accounts")
@RequiredArgsConstructor
@Tag(name = "Accounts", description = "Operations for managing client bank accounts")
@PreAuthorize(SecurityRoles.SUPER_ADMIN)
public class AccountController {

    private final AccountService accountService;

    @PreAuthorize(SecurityRoles.SUPER_ADMIN )
    @PostMapping("/generate/{clientId}")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Generate a default (COURANT) account for a client")
    @ApiResponse(responseCode = "201", description = "Account successfully generated")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public AccountResponseDto generateAccount(
            @Parameter(description = "Client id") @PathVariable Long clientId) {
        return accountService.generateAccountForClient(clientId);
    }

    @PreAuthorize(SecurityRoles.SUPER_ADMIN )
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new account with custom parameters")
    @ApiResponse(responseCode = "201", description = "Account successfully created")
    @ApiResponse(responseCode = "400", description = "Invalid input")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public AccountResponseDto createAccount(@Valid @RequestBody AccountRequestDto requestDto) {
        return accountService.createAccount(requestDto);
    }

    @PreAuthorize(SecurityRoles.SUPER_ADMIN )
    @GetMapping("/{id}")
    @Operation(summary = "Get an account by id")
    @ApiResponse(responseCode = "200", description = "Account found")
    @ApiResponse(responseCode = "404", description = "Account not found")
    public AccountResponseDto getAccountById(@Parameter(description = "Account id") @PathVariable Long id) {
        return accountService.getAccountById(id);
    }

    @PreAuthorize(SecurityRoles.SUPER_ADMIN )
    @GetMapping("/number/{accountNumber}")
    @Operation(summary = "Get an account by its account number (RIB)")
    @ApiResponse(responseCode = "200", description = "Account found")
    @ApiResponse(responseCode = "404", description = "Account not found")
    public AccountResponseDto getAccountByNumber(
            @Parameter(description = "Account number (RIB)") @PathVariable String accountNumber) {
        return accountService.getAccountByNumber(accountNumber);
    }

    @PreAuthorize(SecurityRoles.SUPER_ADMIN )
    @GetMapping
    @Operation(summary = "List all accounts (paginated)")
    public Page<AccountResponseDto> getAllAccounts(@ParameterObject Pageable pageable) {
        return accountService.getAllAccounts(pageable);
    }

    @PreAuthorize("hasAnyRole('CLIENT','ANALYST','ADMIN','AUDITOR','SUPERVISOR','COMPLIANCE_OFFICER')")
    @GetMapping("/client/{clientId}")
    @Operation(summary = "List all accounts belonging to a client (paginated)")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public Page<AccountResponseDto> getAccountsByClientId(
            @Parameter(description = "Client id") @PathVariable Long clientId,
            @ParameterObject Pageable pageable) {
        return accountService.getAccountsByClientId(clientId, pageable);
    }

    @PreAuthorize(SecurityRoles.SUPER_ADMIN )
    @PatchMapping("/{id}/status")
    @Operation(summary = "Update the status of an account")
    @ApiResponse(responseCode = "200", description = "Account status updated")
    @ApiResponse(responseCode = "404", description = "Account not found")
    public AccountResponseDto updateAccountStatus(
            @PathVariable Long id,
            @Parameter(description = "New account status") @RequestParam AccountStatus status) {
        return accountService.updateAccountStatus(id, status);
    }

    @PreAuthorize(SecurityRoles.SUPER_ADMIN )
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete an account")
    @ApiResponse(responseCode = "204", description = "Account successfully deleted")
    @ApiResponse(responseCode = "404", description = "Account not found")
    public void deleteAccount(@PathVariable Long id) {
        accountService.deleteAccount(id);
    }
}
