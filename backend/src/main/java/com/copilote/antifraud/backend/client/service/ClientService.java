package com.copilote.antifraud.backend.client.service;

import com.copilote.antifraud.backend.client.dto.requests.ClientRequestDto;
import com.copilote.antifraud.backend.client.dto.responses.ClientResponseDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Business operations available on Client resources.
 */
public interface ClientService {

    @PreAuthorize("hasRole('AGENT')")
    ClientResponseDto createClient(ClientRequestDto requestDto);

    @PreAuthorize("hasRole('AGENT')")
    ClientResponseDto getClientById(Long id);

    @PreAuthorize("hasRole('AGENT')")
    Page<ClientResponseDto> getAllClients(Pageable pageable);

    @PreAuthorize("hasRole('AGENT')")
    Page<ClientResponseDto> searchClientsByLastName(String lastName, Pageable pageable);

    @PreAuthorize("hasRole('AGENT')")
    ClientResponseDto updateClient(Long id, ClientRequestDto requestDto);

    @PreAuthorize("hasRole('AGENT')")
    void deleteClient(Long id);

    ClientResponseDto getCurrentClient(String keycloakId);
}