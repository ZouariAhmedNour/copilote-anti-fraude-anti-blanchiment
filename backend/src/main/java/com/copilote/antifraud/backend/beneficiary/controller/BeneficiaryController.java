//package com.copilote.antifraud.backend.beneficiary.controller;
//
//import com.copilote.antifraud.backend.beneficiary.dto.request.CreateBeneficiaryRequest;
//import com.copilote.antifraud.backend.beneficiary.dto.request.UpdateBeneficiaryRequest;
//import com.copilote.antifraud.backend.beneficiary.dto.response.BeneficiaryResponse;
//import com.copilote.antifraud.backend.beneficiary.service.BeneficiaryService;
//import io.swagger.v3.oas.annotations.Operation;
//import io.swagger.v3.oas.annotations.Parameter;
//import io.swagger.v3.oas.annotations.responses.ApiResponse;
//import io.swagger.v3.oas.annotations.responses.ApiResponses;
//import io.swagger.v3.oas.annotations.security.SecurityRequirement;
//import io.swagger.v3.oas.annotations.tags.Tag;
//import jakarta.validation.Valid;
//import lombok.RequiredArgsConstructor;
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.Pageable;
//import org.springframework.http.HttpStatus;
//import org.springframework.http.ResponseEntity;
//import org.springframework.security.access.prepost.PreAuthorize;
//import org.springframework.web.bind.annotation.*;
//
//@RestController
//@RequestMapping("/api/beneficiaries")
//@RequiredArgsConstructor
//@Tag(
//        name = "Beneficiaries",
//        description = "APIs for managing beneficiaries"
//)
//@SecurityRequirement(name = "bearerAuth")
//public class BeneficiaryController {
//
//    private final BeneficiaryService beneficiaryService;
//
//    @Operation(
//            summary = "Create a new beneficiary",
//            description = "Creates a new beneficiary associated with an existing account. Requires ANALYST or ADMIN role."
//    )
//    @ApiResponses({
//            @ApiResponse(responseCode = "201", description = "Beneficiary successfully created"),
//            @ApiResponse(responseCode = "400", description = "Invalid beneficiary data"),
//            @ApiResponse(responseCode = "401", description = "Authentication required"),
//            @ApiResponse(responseCode = "403", description = "Access denied. ANALYST or ADMIN role required"),
//            @ApiResponse(responseCode = "404", description = "Associated account not found")
//    })
//    @PostMapping
//    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN')")
//    public ResponseEntity<BeneficiaryResponse> create(
//            @Valid @RequestBody CreateBeneficiaryRequest request
//    ) {
//        return ResponseEntity.status(HttpStatus.CREATED).body(beneficiaryService.create(request));
//    }
//
//    @Operation(
//            summary = "Get beneficiary by ID",
//            description = "Retrieves a beneficiary using its unique identifier."
//    )
//    @ApiResponses({
//            @ApiResponse(responseCode = "200", description = "Beneficiary successfully retrieved"),
//            @ApiResponse(responseCode = "401", description = "Authentication required"),
//            @ApiResponse(responseCode = "403", description = "Access denied"),
//            @ApiResponse(responseCode = "404", description = "Beneficiary not found")
//    })
//    @GetMapping("/{id}")
//    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
//    public ResponseEntity<BeneficiaryResponse> getById(
//            @Parameter(
//                    description = "Unique identifier of the beneficiary",
//                    example = "45",
//                    required = true
//            )
//            @PathVariable Long id
//    ) {
//        return ResponseEntity.ok(beneficiaryService.getById(id));
//    }
//
//    @Operation(
//            summary = "Get all beneficiaries",
//            description = "Retrieves a paginated list of all beneficiaries."
//    )
//    @ApiResponses({
//            @ApiResponse(responseCode = "200", description = "Beneficiaries successfully retrieved"),
//            @ApiResponse(responseCode = "401", description = "Authentication required"),
//            @ApiResponse(responseCode = "403", description = "Access denied")
//    })
//    @GetMapping
//    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
//    public ResponseEntity<Page<BeneficiaryResponse>> getAll(
//            @Parameter(description = "Pagination and sorting parameters")
//            Pageable pageable
//    ) {
//        return ResponseEntity.ok(beneficiaryService.getAll(pageable));
//    }
//
//    @Operation(
//            summary = "Get beneficiaries by account",
//            description = "Retrieves a paginated list of beneficiaries associated with a specific account."
//    )
//    @ApiResponses({
//            @ApiResponse(responseCode = "200", description = "Beneficiaries successfully retrieved"),
//            @ApiResponse(responseCode = "401", description = "Authentication required"),
//            @ApiResponse(responseCode = "403", description = "Access denied"),
//            @ApiResponse(responseCode = "404", description = "Account not found")
//    })
//    @GetMapping("/account/{accountId}")
//    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
//    public ResponseEntity<Page<BeneficiaryResponse>> getByAccount(
//            @Parameter(
//                    description = "Unique identifier of the account",
//                    example = "101",
//                    required = true
//            )
//            @PathVariable Long accountId,
//
//            @Parameter(description = "Pagination and sorting parameters")
//            Pageable pageable
//    ) {
//        return ResponseEntity.ok(beneficiaryService.getByAccount(accountId, pageable));
//    }
//
//    @Operation(
//            summary = "Update a beneficiary",
//            description = "Updates the information of an existing beneficiary. Requires ANALYST or ADMIN role."
//    )
//    @ApiResponses({
//            @ApiResponse(responseCode = "200", description = "Beneficiary successfully updated"),
//            @ApiResponse(responseCode = "400", description = "Invalid beneficiary data"),
//            @ApiResponse(responseCode = "401", description = "Authentication required"),
//            @ApiResponse(responseCode = "403", description = "Access denied. ANALYST or ADMIN role required"),
//            @ApiResponse(responseCode = "404", description = "Beneficiary not found")
//    })
//    @PatchMapping("/{id}")
//    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN')")
//    public ResponseEntity<BeneficiaryResponse> update(
//            @Parameter(
//                    description = "Unique identifier of the beneficiary to update",
//                    example = "45",
//                    required = true
//            )
//            @PathVariable Long id,
//
//            @Valid @RequestBody UpdateBeneficiaryRequest request
//    ) {
//        return ResponseEntity.ok(beneficiaryService.update(id, request));
//    }
//
//    @Operation(
//            summary = "Delete a beneficiary",
//            description = "Permanently deletes a beneficiary. Requires ADMIN role."
//    )
//    @ApiResponses({
//            @ApiResponse(responseCode = "204", description = "Beneficiary successfully deleted"),
//            @ApiResponse(responseCode = "401", description = "Authentication required"),
//            @ApiResponse(responseCode = "403", description = "Access denied. ADMIN role required"),
//            @ApiResponse(responseCode = "404", description = "Beneficiary not found")
//    })
//    @DeleteMapping("/{id}")
//    @PreAuthorize("hasRole('ADMIN')")
//    public ResponseEntity<Void> delete(
//            @Parameter(
//                    description = "Unique identifier of the beneficiary to delete",
//                    example = "45",
//                    required = true
//            )
//            @PathVariable Long id
//    ) {
//        beneficiaryService.delete(id);
//        return ResponseEntity.noContent().build();
//    }
//}