package com.copilote.antifraud.backend.beneficiary.repository;

import com.copilote.antifraud.backend.beneficiary.models.Beneficiary;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BeneficiaryRepository extends JpaRepository<Beneficiary, Long> {

    Optional<Beneficiary> findByOwnerIdAndRib(Long ownerId, String rib);

    boolean existsByOwnerIdAndRib(Long ownerId, String rib);

    Page<Beneficiary> findByOwnerId(Long ownerId, Pageable pageable);

    Page<Beneficiary> findByOwnerIdAndUsual(Long ownerId, Boolean usual, Pageable pageable);

    long countByOwnerId(Long ownerId);

    long countByOwnerIdAndUsual(Long ownerId, Boolean usual);
}
