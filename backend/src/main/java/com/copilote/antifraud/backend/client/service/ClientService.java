package com.copilote.antifraud.backend.client.service;

import com.copilote.antifraud.backend.client.dto.requests.ClientRequestDto;
import com.copilote.antifraud.backend.client.dto.responses.ClientResponseDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Business operations available on Client resources.
 */
public interface ClientService {

    ClientResponseDto createClient(ClientRequestDto requestDto);

    ClientResponseDto getClientById(Long id);

    Page<ClientResponseDto> getAllClients(Pageable pageable);

    Page<ClientResponseDto> searchClientsByLastName(String lastName, Pageable pageable);

    ClientResponseDto updateClient(Long id, ClientRequestDto requestDto);

    void deleteClient(Long id);

    ClientResponseDto getCurrentClient(String keycloakId);
}
