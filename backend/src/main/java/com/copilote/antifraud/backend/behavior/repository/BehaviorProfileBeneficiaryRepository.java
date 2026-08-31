package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileBeneficiary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BehaviorProfileBeneficiaryRepository extends JpaRepository<BehaviorProfileBeneficiary, Long> {

    @Query("""
            select c
            from BehaviorProfileBeneficiary c
            where c.profile.id = :profileId
            order by c.occurrenceCount desc
            """)
    List<BehaviorProfileBeneficiary> findByProfileId(@Param("profileId") Long profileId);

    /**
     * Purge en UN seul ordre SQL.
     *
     * <p>Un delete derive ({@code void deleteByProfileId(Long)}) fait d'abord
     * un {@code SELECT} de toutes les lignes, les charge dans le contexte de
     * persistance, puis emet un {@code DELETE} par ligne. Sur un profil a
     * 40 creneaux horaires, c'est 41 allers-retours au lieu d'un.</p>
     *
     * <p>{@code clearAutomatically} vide le contexte apres coup : sans lui, les
     * entites supprimees resteraient en cache de premier niveau et la
     * reinsertion qui suit provoquerait un conflit de contrainte unique.</p>
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from BehaviorProfileBeneficiary c where c.profile.id = :profileId")
    int deleteAllByProfileId(@Param("profileId") Long profileId);
}