package com.copilote.antifraud.backend.beneficiary.service.impl;

import com.copilote.antifraud.backend.account.models.Account;
import com.copilote.antifraud.backend.account.repository.AccountRepository;
import com.copilote.antifraud.backend.beneficiary.dto.request.CreateBeneficiaryRequest;
import com.copilote.antifraud.backend.beneficiary.dto.request.UpdateBeneficiaryRequest;
import com.copilote.antifraud.backend.beneficiary.dto.response.BeneficiaryResponse;
import com.copilote.antifraud.backend.beneficiary.exception.BeneficiaryNotFoundException;
import com.copilote.antifraud.backend.beneficiary.exception.InvalidBeneficiaryException;
import com.copilote.antifraud.backend.beneficiary.entity.Beneficiary;
import com.copilote.antifraud.backend.beneficiary.repository.BeneficiaryRepository;
import com.copilote.antifraud.backend.beneficiary.service.BeneficiaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class BeneficiaryServiceImpl implements BeneficiaryService {

    private final BeneficiaryRepository beneficiaryRepository;
    private final AccountRepository accountRepository;

    @Override
    public BeneficiaryResponse create(CreateBeneficiaryRequest request) {

        Account account = accountRepository.findById(request.getAccountId())
                .orElseThrow(() -> new InvalidBeneficiaryException(
                        "Compte introuvable : " + request.getAccountId()));

        if (request.getIban() != null &&
                beneficiaryRepository.existsByIbanAndAccountId(request.getIban(), account.getId())) {
            throw new InvalidBeneficiaryException(
                    "Ce bénéficiaire (IBAN) est déjà enregistré pour ce compte");
        }

        Beneficiary beneficiary = Beneficiary.builder()
                .name(request.getName())
                .accountNumber(request.getAccountNumber())
                .iban(request.getIban())
                .bankName(request.getBankName())
                .country(request.getCountry())
                .swiftBic(request.getSwiftBic())
                .account(account)
                .build();

        Beneficiary saved = beneficiaryRepository.save(beneficiary);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public BeneficiaryResponse getById(Long id) {
        return beneficiaryRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new BeneficiaryNotFoundException(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<BeneficiaryResponse> getByAccount(Long accountId, Pageable pageable) {
        return beneficiaryRepository.findByAccountId(accountId, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<BeneficiaryResponse> getAll(Pageable pageable) {
        return beneficiaryRepository.findAll(pageable).map(this::toResponse);
    }

    @Override
    public BeneficiaryResponse update(Long id, UpdateBeneficiaryRequest request) {
        Beneficiary beneficiary = beneficiaryRepository.findById(id)
                .orElseThrow(() -> new BeneficiaryNotFoundException(id));

        if (request.getName() != null) beneficiary.setName(request.getName());
        if (request.getBankName() != null) beneficiary.setBankName(request.getBankName());
        if (request.getCountry() != null) beneficiary.setCountry(request.getCountry());
        if (request.getSwiftBic() != null) beneficiary.setSwiftBic(request.getSwiftBic());
        if (request.getStatus() != null) beneficiary.setStatus(request.getStatus());

        return toResponse(beneficiaryRepository.save(beneficiary));
    }

    @Override
    public void delete(Long id) {
        if (!beneficiaryRepository.existsById(id)) {
            throw new BeneficiaryNotFoundException(id);
        }
        beneficiaryRepository.deleteById(id);
    }

    private BeneficiaryResponse toResponse(Beneficiary b) {
        return BeneficiaryResponse.builder()
                .id(b.getId())
                .name(b.getName())
                .accountNumber(b.getAccountNumber())
                .iban(b.getIban())
                .bankName(b.getBankName())
                .country(b.getCountry())
                .swiftBic(b.getSwiftBic())
                .status(b.getStatus())
                .createdAt(b.getCreatedAt())
                .accountId(b.getAccount().getId())
                .accountNumberOwner(b.getAccount().getAccountNumber())
                .build();
    }
}