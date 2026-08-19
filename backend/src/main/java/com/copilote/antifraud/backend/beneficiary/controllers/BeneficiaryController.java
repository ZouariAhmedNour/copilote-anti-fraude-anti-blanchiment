package com.copilote.antifraud.backend.beneficiary.controllers;

import com.copilote.antifraud.backend.beneficiary.dto.requests.BeneficiaryRequestDto;
import com.copilote.antifraud.backend.beneficiary.dto.responses.BeneficiaryResponseDto;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import com.copilote.antifraud.backend.beneficiary.service.BeneficiaryService;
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
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/beneficiaries")
@RequiredArgsConstructor
@Tag(name = "Beneficiaries", description = "Operations for managing client beneficiaries (habituels / nouveaux)")
public class BeneficiaryController {

    private final BeneficiaryService beneficiaryService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a beneficiary to a client's address book")
    @ApiResponse(responseCode = "201", description = "Beneficiary successfully added")
    @ApiResponse(responseCode = "400", description = "Invalid input or duplicate RIB for this client")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public BeneficiaryResponseDto addBeneficiary(@Valid @RequestBody BeneficiaryRequestDto requestDto) {
        return beneficiaryService.addBeneficiary(requestDto);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a beneficiary by id")
    @ApiResponse(responseCode = "200", description = "Beneficiary found")
    @ApiResponse(responseCode = "404", description = "Beneficiary not found")
    public BeneficiaryResponseDto getBeneficiaryById(@Parameter(description = "Beneficiary id") @PathVariable Long id) {
        return beneficiaryService.getBeneficiaryById(id);
    }

    @GetMapping("/client/{clientId}")
    @Operation(summary = "List all beneficiaries of a client (paginated)")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public Page<BeneficiaryResponseDto> getBeneficiariesByClient(
            @Parameter(description = "Owner client id") @PathVariable Long clientId,
            @ParameterObject Pageable pageable) {
        return beneficiaryService.getBeneficiariesByOwner(clientId, pageable);
    }

    @GetMapping("/client/{clientId}/usual")
    @Operation(summary = "List the usual (habituels) beneficiaries of a client")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public Page<BeneficiaryResponseDto> getUsualBeneficiaries(
            @Parameter(description = "Owner client id") @PathVariable Long clientId,
            @ParameterObject Pageable pageable) {
        return beneficiaryService.getUsualBeneficiaries(clientId, pageable);
    }

    @GetMapping("/client/{clientId}/new")
    @Operation(summary = "List the new (nouveaux) beneficiaries of a client")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public Page<BeneficiaryResponseDto> getNewBeneficiaries(
            @Parameter(description = "Owner client id") @PathVariable Long clientId,
            @ParameterObject Pageable pageable) {
        return beneficiaryService.getNewBeneficiaries(clientId, pageable);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update the status of a beneficiary (e.g. block it)")
    @ApiResponse(responseCode = "200", description = "Beneficiary status updated")
    @ApiResponse(responseCode = "404", description = "Beneficiary not found")
    public BeneficiaryResponseDto updateStatus(
            @PathVariable Long id,
            @Parameter(description = "New beneficiary status") @RequestParam BeneficiaryStatus status) {
        return beneficiaryService.updateStatus(id, status);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove a beneficiary from a client's address book")
    @ApiResponse(responseCode = "204", description = "Beneficiary successfully deleted")
    @ApiResponse(responseCode = "404", description = "Beneficiary not found")
    public void deleteBeneficiary(@PathVariable Long id) {
        beneficiaryService.deleteBeneficiary(id);
    }
}
