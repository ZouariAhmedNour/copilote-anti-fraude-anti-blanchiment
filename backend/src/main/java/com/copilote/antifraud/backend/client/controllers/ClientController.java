package com.copilote.antifraud.backend.client.controllers;

import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import com.copilote.antifraud.backend.client.dto.requests.ClientRequestDto;
import com.copilote.antifraud.backend.client.dto.responses.CinOcrResponseDto;
import com.copilote.antifraud.backend.client.dto.responses.ClientResponseDto;
import com.copilote.antifraud.backend.client.service.ClientService;
import com.copilote.antifraud.backend.client.service.OcrClientService;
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
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

/**
 * REST controller exposing CRUD operations for the Client resource.
 */
@RestController
@RequestMapping("/api/v1/clients")
@RequiredArgsConstructor
@Tag(name = "Clients", description = "Operations for managing bank clients")
public class ClientController {

    private final ClientService clientService;
    private final OcrClientService ocrClientService;

    @PreAuthorize(SecurityRoles.AGENT)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new client")
    @ApiResponse(responseCode = "201", description = "Client successfully created")
    @ApiResponse(responseCode = "400", description = "Invalid input")
    @ApiResponse(responseCode = "409", description = "Email or identity number already exists")
    public ClientResponseDto createClient(@Valid @RequestBody ClientRequestDto requestDto) {
        return clientService.createClient(requestDto);
    }

<<<<<<< HEAD
    @PreAuthorize(SecurityRoles.AGENT)
    @PostMapping(value = "/ocr-cin", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
        summary = "Extract identity data from a CIN card image",
        description = "Uploads a Tunisian CIN card photo (JPG/PNG/WEBP) to the AI OCR microservice. " +
                      "Returns extracted fields (CIN number, name, DOB, address) with confidence scores."
    )
    @ApiResponse(responseCode = "200", description = "CIN data successfully extracted")
    @ApiResponse(responseCode = "415", description = "Unsupported file type")
    @ApiResponse(responseCode = "503", description = "OCR service temporarily unavailable")
    public CinOcrResponseDto extractCinData(
            @Parameter(description = "CIN card image (JPG, PNG, WEBP — max 5 MB)")
            @RequestParam("file") MultipartFile file) throws IOException {
        return ocrClientService.extractCinData(file);
    }

    @PreAuthorize(SecurityRoles.AGENT)
=======
    @PreAuthorize(SecurityRoles.STAFF)
>>>>>>> origin/develop
    @GetMapping("/{id}")
    @Operation(summary = "Get a client by id")
    @ApiResponse(responseCode = "200", description = "Client found")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public ClientResponseDto getClientById(@Parameter(description = "Client id") @PathVariable Long id) {
        return clientService.getClientById(id);
    }

    @PreAuthorize(SecurityRoles.STAFF)
    @GetMapping
    @Operation(summary = "List all clients (paginated)")
    public Page<ClientResponseDto> getAllClients(@ParameterObject Pageable pageable) {
        return clientService.getAllClients(pageable);
    }

    @PreAuthorize(SecurityRoles.STAFF)
    @GetMapping("/search")
    @Operation(summary = "Search clients by last name")
    public Page<ClientResponseDto> searchClients(
            @Parameter(description = "Last name fragment to search for") @RequestParam String lastName,
            @ParameterObject Pageable pageable) {
        return clientService.searchClientsByLastName(lastName, pageable);
    }

    @PreAuthorize(SecurityRoles.AGENT)
    @PutMapping("/{id}")
    @Operation(summary = "Update an existing client")
    @ApiResponse(responseCode = "200", description = "Client successfully updated")
    @ApiResponse(responseCode = "404", description = "Client not found")
    @ApiResponse(responseCode = "409", description = "Email or identity number already used by another client")
    public ClientResponseDto updateClient(@PathVariable Long id, @Valid @RequestBody ClientRequestDto requestDto) {
        return clientService.updateClient(id, requestDto);
    }

    @PreAuthorize(SecurityRoles.AGENT)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a client")
    @ApiResponse(responseCode = "204", description = "Client successfully deleted")
    @ApiResponse(responseCode = "404", description = "Client not found")
    public void deleteClient(@PathVariable Long id) {
        clientService.deleteClient(id);
    }

    @PreAuthorize(SecurityRoles.CLIENT)
    @GetMapping("/me")
    @Operation(summary = "Get the currently authenticated client's profile")
    @ApiResponse(responseCode = "200", description = "Client profile returned")
    @ApiResponse(responseCode = "404", description = "No client linked to this account")
    public ClientResponseDto getMe(@AuthenticationPrincipal Jwt jwt) {
        String keycloakId = jwt.getSubject();
        return clientService.getCurrentClient(keycloakId);
    }
}