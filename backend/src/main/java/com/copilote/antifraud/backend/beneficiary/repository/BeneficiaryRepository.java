package com.copilote.antifraud.backend.beneficiary.repository;

import com.copilote.antifraud.backend.beneficiary.entity.Beneficiary;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BeneficiaryRepository extends JpaRepository<Beneficiary, Long> {

    Page<Beneficiary> findByAccountId(Long accountId, Pageable pageable);

    Optional<Beneficiary> findByIbanAndAccountId(String iban, Long accountId);

    boolean existsByIbanAndAccountId(String iban, Long accountId);

    List<Beneficiary> findByAccountIdAndStatus(
            Long accountId,
            BeneficiaryStatus status
    );
}