package com.copilote.antifraud.backend.client.service;

import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import com.copilote.antifraud.backend.client.dto.requests.ClientRequestDto;
import com.copilote.antifraud.backend.client.dto.responses.ClientResponseDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;

public interface ClientService {

    @PreAuthorize(SecurityRoles.AGENT)
    ClientResponseDto createClient(ClientRequestDto requestDto);

    @PreAuthorize(SecurityRoles.STAFF)   //
    ClientResponseDto getClientById(Long id);

    @PreAuthorize(SecurityRoles.STAFF)   // ✅
    Page<ClientResponseDto> getAllClients(Pageable pageable);

    @PreAuthorize(SecurityRoles.STAFF)   // ✅
    Page<ClientResponseDto> searchClientsByLastName(String lastName, Pageable pageable);

    @PreAuthorize(SecurityRoles.AGENT)
    ClientResponseDto updateClient(Long id, ClientRequestDto requestDto);

    @PreAuthorize(SecurityRoles.AGENT)
    void deleteClient(Long id);

    ClientResponseDto getCurrentClient(String keycloakId);
}