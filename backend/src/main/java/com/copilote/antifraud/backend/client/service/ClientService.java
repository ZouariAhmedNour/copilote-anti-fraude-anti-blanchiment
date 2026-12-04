package com.copilote.antifraud.backend.client.service;

import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import com.copilote.antifraud.backend.client.dto.requests.ClientRequestDto;
import com.copilote.antifraud.backend.client.dto.responses.ClientResponseDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;

public interface ClientService {

    ClientResponseDto createClient(ClientRequestDto requestDto);

    ClientResponseDto getClientById(Long id);

    Page<ClientResponseDto> getAllClients(Pageable pageable);

    Page<ClientResponseDto> searchClientsByLastName(String lastName, Pageable pageable);

    ClientResponseDto updateClient(Long id, ClientRequestDto requestDto);

    void deleteClient(Long id);

    ClientResponseDto getCurrentClient(String keycloakId);
}