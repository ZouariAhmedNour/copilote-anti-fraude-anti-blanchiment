package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileBeneficiary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BehaviorProfileBeneficiaryRepository extends JpaRepository<BehaviorProfileBeneficiary, Long> {

    List<BehaviorProfileBeneficiary> findByProfileId(Long profileId);

    void deleteByProfileId(Long profileId);
}
