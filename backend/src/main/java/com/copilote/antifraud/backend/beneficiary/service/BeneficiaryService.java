//package com.copilote.antifraud.backend.beneficiary.service;
//
//import com.copilote.antifraud.backend.beneficiary.dto.request.CreateBeneficiaryRequest;
//import com.copilote.antifraud.backend.beneficiary.dto.response.BeneficiaryResponse;
//import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
//import com.copilote.antifraud.backend.beneficiary.entity.Beneficiary;
//import com.copilote.antifraud.backend.client.models.Client;
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.Pageable;
//
//public interface BeneficiaryService {
//
//    BeneficiaryResponse addBeneficiary(CreateBeneficiaryRequest requestDto);
//
//    BeneficiaryResponse getBeneficiaryById(Long id);
//
//    Page<BeneficiaryResponse> getBeneficiariesByOwner(Long ownerClientId, Pageable pageable);
//
//    Page<BeneficiaryResponse> getUsualBeneficiaries(Long ownerClientId, Pageable pageable);
//
//    Page<BeneficiaryResponse> getNewBeneficiaries(Long ownerClientId, Pageable pageable);
//
//    BeneficiaryResponse updateStatus(Long id, BeneficiaryStatus status);
//
//    void deleteBeneficiary(Long id);
//
//    Beneficiary resolveForTransaction(Client owner, String rib, String country, String fullName, String bankName);
//
//    void registerUsage(Beneficiary beneficiary);
//}