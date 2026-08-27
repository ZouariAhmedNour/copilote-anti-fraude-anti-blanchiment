package com.copilote.antifraud.backend.behavior.service;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorProfileResponseDto;

/**
 * Builds and reads the materialized behavioral profile of a client.
 *
 * <p>Rebuild strategy: full recompute over a sliding window (idempotent). No
 * scoring and no alerting happen here.</p>
 */
public interface BehaviorProfileService {

    /**
     * (Re)build the profile of a single client from its settled transaction
     * history over the window. Creates the profile if absent, otherwise updates
     * it in place (habit tables are fully replaced).
     *
     * @param clientId          target client
     * @param windowDaysOverride optional window length; when null, the configured default is used
     * @return the freshly computed profile
     */
    BehaviorProfileResponseDto rebuildProfile(Long clientId, Integer windowDaysOverride);

    /**
     * Rebuild the profile of every client that has at least one settled
     * transaction. Intended for a scheduled/batch run.
     *
     * @return number of profiles rebuilt
     */
    int rebuildAllProfiles(Integer windowDaysOverride);

    /** Read a client's profile or fail if it has never been built. */
    BehaviorProfileResponseDto getProfile(Long clientId);

    /** Read the profile of the client owning the given Keycloak subject id. */
    BehaviorProfileResponseDto getProfileForKeycloakUser(String keycloakId);
}
