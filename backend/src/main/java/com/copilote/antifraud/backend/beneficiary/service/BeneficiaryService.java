package com.copilote.antifraud.backend.beneficiary.service;

import com.copilote.antifraud.backend.beneficiary.dto.request.CreateBeneficiaryRequest;
import com.copilote.antifraud.backend.beneficiary.dto.request.UpdateBeneficiaryRequest;
import com.copilote.antifraud.backend.beneficiary.dto.response.BeneficiaryResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface BeneficiaryService {

    BeneficiaryResponse create(CreateBeneficiaryRequest request);

    BeneficiaryResponse getById(Long id);

    Page<BeneficiaryResponse> getByAccount(Long accountId, Pageable pageable);

    Page<BeneficiaryResponse> getAll(Pageable pageable);

    BeneficiaryResponse update(Long id, UpdateBeneficiaryRequest request);

    void delete(Long id);
}