package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileCountry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BehaviorProfileCountryRepository extends JpaRepository<BehaviorProfileCountry, Long> {

    List<BehaviorProfileCountry> findByProfileId(Long profileId);

    void deleteByProfileId(Long profileId);
}
