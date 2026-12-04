package com.copilote.antifraud.backend.investigation.service;

import com.copilote.antifraud.backend.investigation.dto.request.AlertVerdictRequestDto;
import com.copilote.antifraud.backend.investigation.dto.request.CaseAssignRequestDto;
import com.copilote.antifraud.backend.investigation.dto.request.CaseStatusUpdateRequestDto;
import com.copilote.antifraud.backend.investigation.dto.response.CaseAlertResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.InvestigationCaseResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.InvestigationCaseSummaryDto;
import com.copilote.antifraud.backend.investigation.port.AlertSnapshot;

import java.util.List;

/** Cycle de vie des dossiers d'investigation. */
public interface InvestigationCaseService {

    /**
     * Ce qu'a produit le rattachement d'une alerte, pour journalisation.
     *
     * <p>Les trois cas possibles se lisent sur les deux drapeaux :
     * dossier cree ({@code caseCreated}), alerte rattachee a un dossier existant
     * ({@code alertLinked} seul), ou rejeu sans effet (aucun des deux).</p>
     */
    record RegistrationOutcome(
            Long caseId,
            String reference,
            boolean caseCreated,
            boolean alertLinked
    ) { }

    /**
     * Rattache une alerte : au dossier vivant du client s'il en a un, a un
     * dossier neuf sinon. Idempotent.
     */
    RegistrationOutcome registerAlert(AlertSnapshot alert);

    InvestigationCaseResponseDto getCase(Long caseId);

    InvestigationCaseResponseDto getCaseByReference(String reference);

    /** File de travail : dossiers vivants, l'activite la plus grave d'abord. */
    List<InvestigationCaseSummaryDto> getQueue(int limit);

    List<InvestigationCaseSummaryDto> getClientCases(Long clientId);

    List<InvestigationCaseSummaryDto> getAssignedTo(String username);

    InvestigationCaseResponseDto assign(Long caseId, CaseAssignRequestDto request, String actor);

    InvestigationCaseResponseDto updateStatus(Long caseId, CaseStatusUpdateRequestDto request, String actor);

    CaseAlertResponseDto setVerdict(Long caseId, Long linkId, AlertVerdictRequestDto request, String actor);
}
