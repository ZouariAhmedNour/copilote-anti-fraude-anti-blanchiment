package com.copilote.antifraud.backend.client.service.impl;

import com.copilote.antifraud.backend.client.dto.requests.ClientRequestDto;
import com.copilote.antifraud.backend.client.dto.responses.ClientResponseDto;
import com.copilote.antifraud.backend.client.exception.DuplicateResourceException;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.client.models.Client;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.client.service.ClientService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class ClientServiceImpl implements ClientService {

    private final ClientRepository clientRepository;

    @Override
    public ClientResponseDto createClient(ClientRequestDto requestDto) {
        if (clientRepository.existsByEmail(requestDto.getEmail())) {
            throw new DuplicateResourceException("A client with email '" + requestDto.getEmail() + "' already exists");
        }
        if (clientRepository.existsByIdentityNumber(requestDto.getIdentityNumber())) {
            throw new DuplicateResourceException("A client with identity number '" + requestDto.getIdentityNumber() + "' already exists");
        }

        Client client = toEntity(requestDto);
        Client saved = clientRepository.save(client);
        return toResponseDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ClientResponseDto getClientById(Long id) {
        Client client = findClientOrThrow(id);
        return toResponseDto(client);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ClientResponseDto> getAllClients(Pageable pageable) {
        return clientRepository.findAll(pageable).map(this::toResponseDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ClientResponseDto> searchClientsByLastName(String lastName, Pageable pageable) {
        return clientRepository.findByLastNameContainingIgnoreCase(lastName, pageable)
                .map(this::toResponseDto);
    }

    @Override
    public ClientResponseDto updateClient(Long id, ClientRequestDto requestDto) {
        Client client = findClientOrThrow(id);

        clientRepository.findByEmail(requestDto.getEmail())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("A client with email '" + requestDto.getEmail() + "' already exists");
                });

        clientRepository.findByIdentityNumber(requestDto.getIdentityNumber())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("A client with identity number '" + requestDto.getIdentityNumber() + "' already exists");
                });

        updateEntityFromDto(requestDto, client);
        Client updated = clientRepository.save(client);
        return toResponseDto(updated);
    }

    @Override
    public void deleteClient(Long id) {
        Client client = findClientOrThrow(id);
        clientRepository.delete(client);
    }

    private Client findClientOrThrow(Long id) {
        return clientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Client not found with id: " + id));
    }

    // ---------- Mapping manuel (sans MapStruct / mapper) ----------

    private Client toEntity(ClientRequestDto dto) {
        return Client.builder()
                .lastName(dto.getLastName())
                .firstName(dto.getFirstName())
                .dateOfBirth(dto.getDateOfBirth())
                .nationality(dto.getNationality())
                .identityNumber(dto.getIdentityNumber())
                .address(dto.getAddress())
                .phoneNumber(dto.getPhoneNumber())
                .email(dto.getEmail())
                .status(dto.getStatus()) // peut être null -> géré par @PrePersist
                .riskScore(dto.getRiskScore())
                .build();
    }

    private void updateEntityFromDto(ClientRequestDto dto, Client client) {
        client.setLastName(dto.getLastName());
        client.setFirstName(dto.getFirstName());
        client.setDateOfBirth(dto.getDateOfBirth());
        client.setNationality(dto.getNationality());
        client.setIdentityNumber(dto.getIdentityNumber());
        client.setAddress(dto.getAddress());
        client.setPhoneNumber(dto.getPhoneNumber());
        client.setEmail(dto.getEmail());
        if (dto.getStatus() != null) {
            client.setStatus(dto.getStatus());
        }
        client.setRiskScore(dto.getRiskScore());
    }

    private ClientResponseDto toResponseDto(Client client) {
        return ClientResponseDto.builder()
                .id(client.getId())
                .lastName(client.getLastName())
                .firstName(client.getFirstName())
                .dateOfBirth(client.getDateOfBirth())
                .nationality(client.getNationality())
                .identityNumber(client.getIdentityNumber())
                .address(client.getAddress())
                .phoneNumber(client.getPhoneNumber())
                .email(client.getEmail())
                .creationDate(client.getCreationDate())
                .status(client.getStatus())
                .riskScore(client.getRiskScore())
                .build();
    }
}