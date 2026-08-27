package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileHour;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BehaviorProfileHourRepository extends JpaRepository<BehaviorProfileHour, Long> {

    List<BehaviorProfileHour> findByProfileId(Long profileId);

    void deleteByProfileId(Long profileId);
}
