package com.copilote.antifraud.backend.beneficiary.service.impl;

import com.copilote.antifraud.backend.account.models.Account;
import com.copilote.antifraud.backend.account.repository.AccountRepository;
import com.copilote.antifraud.backend.beneficiary.dto.requests.BeneficiaryRequestDto;
import com.copilote.antifraud.backend.beneficiary.dto.responses.BeneficiaryResponseDto;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryType;
import com.copilote.antifraud.backend.beneficiary.models.Beneficiary;
import com.copilote.antifraud.backend.beneficiary.repository.BeneficiaryRepository;
import com.copilote.antifraud.backend.beneficiary.service.BeneficiaryService;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.client.models.Client;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.common.config.BusinessRuleException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class BeneficiaryServiceImpl implements BeneficiaryService {

    private final BeneficiaryRepository beneficiaryRepository;
    private final ClientRepository clientRepository;
    private final AccountRepository accountRepository;

    @Override
    public BeneficiaryResponseDto addBeneficiary(BeneficiaryRequestDto requestDto) {
        Client owner = findClientOrThrow(requestDto.getOwnerClientId());

        if (beneficiaryRepository.existsByOwnerIdAndRib(owner.getId(), requestDto.getRib())) {
            throw new BusinessRuleException(
                    "Beneficiary with RIB '" + requestDto.getRib() + "' already exists for this client");
        }

        Beneficiary beneficiary = resolveForTransaction(
                owner,
                requestDto.getRib(),
                requestDto.getCountry(),
                requestDto.getFullName(),
                requestDto.getBankName());

        return toResponseDto(beneficiary);
    }

    @Override
    @Transactional(readOnly = true)
    public BeneficiaryResponseDto getBeneficiaryById(Long id) {
        return toResponseDto(findBeneficiaryOrThrow(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<BeneficiaryResponseDto> getBeneficiariesByOwner(Long ownerClientId, Pageable pageable) {
        findClientOrThrow(ownerClientId);
        return beneficiaryRepository.findByOwnerId(ownerClientId, pageable).map(this::toResponseDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<BeneficiaryResponseDto> getUsualBeneficiaries(Long ownerClientId, Pageable pageable) {
        findClientOrThrow(ownerClientId);
        return beneficiaryRepository.findByOwnerIdAndUsual(ownerClientId, true, pageable).map(this::toResponseDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<BeneficiaryResponseDto> getNewBeneficiaries(Long ownerClientId, Pageable pageable) {
        findClientOrThrow(ownerClientId);
        return beneficiaryRepository.findByOwnerIdAndUsual(ownerClientId, false, pageable).map(this::toResponseDto);
    }

    @Override
    public BeneficiaryResponseDto updateStatus(Long id, BeneficiaryStatus status) {
        Beneficiary beneficiary = findBeneficiaryOrThrow(id);
        beneficiary.setStatus(status);
        Beneficiary updated = beneficiaryRepository.save(beneficiary);
        return toResponseDto(updated);
    }

    @Override
    public void deleteBeneficiary(Long id) {
        Beneficiary beneficiary = findBeneficiaryOrThrow(id);
        beneficiaryRepository.delete(beneficiary);
    }

    @Override
    public Beneficiary resolveForTransaction(Client owner, String rib, String country, String fullName, String bankName) {
        Optional<Beneficiary> existing = beneficiaryRepository.findByOwnerIdAndRib(owner.getId(), rib);
        if (existing.isPresent()) {
            return existing.get();
        }

        Optional<Account> linkedAccount = accountRepository.findByAccountNumber(rib);
        Client linkedClient = linkedAccount.map(Account::getClient).orElse(null);

        String resolvedFullName;
        if (linkedClient != null) {
            resolvedFullName = linkedClient.getFirstName() + " " + linkedClient.getLastName();
        } else {
            if (fullName == null || fullName.isBlank()) {
                throw new BusinessRuleException(
                        "Beneficiary full name is required for a new external beneficiary");
            }
            resolvedFullName = fullName;
        }

        Beneficiary beneficiary = Beneficiary.builder()
                .owner(owner)
                .linkedClient(linkedClient)
                .rib(rib)
                .fullName(resolvedFullName)
                .country(country)
                .bankName(bankName)
                .type(linkedClient != null ? BeneficiaryType.INTERNAL : BeneficiaryType.EXTERNAL)
                .status(BeneficiaryStatus.ACTIVE)
                .usageCount(0)
                .usual(false)
                .build();

        return beneficiaryRepository.save(beneficiary);
    }

    @Override
    public void registerUsage(Beneficiary beneficiary) {
        beneficiary.registerSuccessfulUsage();
        beneficiaryRepository.save(beneficiary);
    }

    private Beneficiary findBeneficiaryOrThrow(Long id) {
        return beneficiaryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Beneficiary not found with id: " + id));
    }

    private Client findClientOrThrow(Long clientId) {
        return clientRepository.findById(clientId)
                .orElseThrow(() -> new ResourceNotFoundException("Client not found with id: " + clientId));
    }

    private BeneficiaryResponseDto toResponseDto(Beneficiary beneficiary) {
        return BeneficiaryResponseDto.builder()
                .id(beneficiary.getId())
                .ownerClientId(beneficiary.getOwner().getId())
                .linkedClientId(beneficiary.getLinkedClient() != null ? beneficiary.getLinkedClient().getId() : null)
                .rib(beneficiary.getRib())
                .fullName(beneficiary.getFullName())
                .country(beneficiary.getCountry())
                .bankName(beneficiary.getBankName())
                .type(beneficiary.getType())
                .status(beneficiary.getStatus())
                .usageCount(beneficiary.getUsageCount())
                .usual(beneficiary.getUsual())
                .firstUsedAt(beneficiary.getFirstUsedAt())
                .lastUsedAt(beneficiary.getLastUsedAt())
                .creationDate(beneficiary.getCreationDate())
                .build();
    }
}
