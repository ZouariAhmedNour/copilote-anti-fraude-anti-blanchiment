package com.copilote.antifraud.backend.beneficiary.service;

import com.copilote.antifraud.backend.beneficiary.dto.requests.BeneficiaryRequestDto;
import com.copilote.antifraud.backend.beneficiary.dto.responses.BeneficiaryResponseDto;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import com.copilote.antifraud.backend.beneficiary.models.Beneficiary;
import com.copilote.antifraud.backend.client.models.Client;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface BeneficiaryService {

    BeneficiaryResponseDto addBeneficiary(BeneficiaryRequestDto requestDto);

    BeneficiaryResponseDto getBeneficiaryById(Long id);

    Page<BeneficiaryResponseDto> getBeneficiariesByOwner(Long ownerClientId, Pageable pageable);

    Page<BeneficiaryResponseDto> getUsualBeneficiaries(Long ownerClientId, Pageable pageable);

    Page<BeneficiaryResponseDto> getNewBeneficiaries(Long ownerClientId, Pageable pageable);

    BeneficiaryResponseDto updateStatus(Long id, BeneficiaryStatus status);

    void deleteBeneficiary(Long id);

    Beneficiary resolveForTransaction(Client owner, String rib, String country, String fullName, String bankName);

    void registerUsage(Beneficiary beneficiary);
}