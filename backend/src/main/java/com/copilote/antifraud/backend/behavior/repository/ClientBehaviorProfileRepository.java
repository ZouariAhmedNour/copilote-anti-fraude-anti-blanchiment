package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.behavior.entity.ClientBehaviorProfile;
import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.behavior.repository.projection.BehaviorStatusCount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ClientBehaviorProfileRepository extends JpaRepository<ClientBehaviorProfile, Long> {

    Optional<ClientBehaviorProfile> findByClientId(Long clientId);

    boolean existsByClientId(Long clientId);

    /**
     * Profils des clients demandes, en UNE requete.
     * Le front affiche une page de 10 clients : sans ce {@code in}, c'etait 10
     * appels HTTP et 10 requetes SQL.
     */
    @Query("""
            select p
            from ClientBehaviorProfile p
            where p.client.id in :clientIds
            """)
    List<ClientBehaviorProfile> findAllByClientIdIn(@Param("clientIds") List<Long> clientIds);

    /** Repartition globale des profils par statut, agregee cote base. */
    @Query("""
            select p.behaviorStatus as status, count(p) as total
            from ClientBehaviorProfile p
            group by p.behaviorStatus
            """)
    List<BehaviorStatusCount> countByStatus();

    List<ClientBehaviorProfile> findByBehaviorStatusIn(List<BehaviorStatus> statuses);
}