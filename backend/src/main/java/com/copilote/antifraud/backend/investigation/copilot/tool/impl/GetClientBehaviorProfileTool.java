package com.copilote.antifraud.backend.investigation.copilot.tool.impl;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorProfileResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.UsualBeneficiaryDto;
import com.copilote.antifraud.backend.behavior.dto.response.UsualCountryDto;
import com.copilote.antifraud.backend.behavior.dto.response.UsualHourDto;
import com.copilote.antifraud.backend.behavior.exception.ProfileNotAvailableException;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileService;
import com.copilote.antifraud.backend.common.groq.dto.GroqTool;
import com.copilote.antifraud.backend.investigation.copilot.tool.CopilotTool;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCase;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseRepository;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.StringJoiner;

/**
 * Outil {@code get_client_behavior_profile} : les habitudes du client du dossier.
 *
 * <h2>Pourquoi cet outil est le plus utile des cinq</h2>
 * <p>Les quatre autres outils decrivent des FAITS (une transaction, un score,
 * une alerte). Celui-ci fournit la NORME a laquelle ces faits doivent etre
 * compares. Sans lui, le modele ne peut dire que « virement de 40 000 vers la
 * Russie » ; avec lui, il peut dire « 40 000 alors que la mediane du client est
 * a 350, vers un pays jamais vu en 180 jours d'historique ».</p>
 *
 * <h2>Aucun parametre, et c'est une decision de securite</h2>
 * <p>Le {@code clientId} n'est PAS un parametre expose au modele. Il est resolu
 * cote serveur depuis le {@code caseId}, lui-meme impose par l'URL et deja
 * autorise par Spring Security.</p>
 *
 * <p>Si le modele pouvait passer un {@code client_id}, une simple phrase glissee
 * dans un champ libre (le {@code motif} d'une transaction est saisi par le
 * client, donc hostile par defaut) suffirait a lui faire lire le profil
 * comportemental d'un client sans aucun rapport avec le dossier ouvert. Ce
 * serait une elevation de privilege horizontale, invisible dans les logs
 * d'acces puisque l'appel HTTP resterait celui d'un dossier legitime. Le
 * perimetre du copilote est donc structurellement borne au dossier : ce n'est
 * pas une consigne du prompt systeme — qu'un texte injecte peut contredire —
 * mais une absence de parametre, qu'aucun texte ne peut creer.</p>
 *
 * <h2>Lecture seule stricte</h2>
 * <p>On appelle {@link BehaviorProfileService#getProfile(Long)} et jamais
 * {@code rebuildProfile(...)}. Un outil declenchable par un modele ne doit
 * ecrire nulle part : le recalcul est une operation couteuse et datante, et
 * la laisser a portee du modele reviendrait a laisser une conversation modifier
 * la reference qui sert ensuite a juger le dossier.</p>
 *
 * <h2>Pseudonymisation</h2>
 * <p>{@link UsualBeneficiaryDto} porte un {@code beneficiaryName} : il est
 * volontairement OMIS de la sortie. C'est le seul champ de tout le module
 * behavior qui soit une donnee nominative, et c'est precisement pour lui que
 * cette classe ne fait pas un simple dump du DTO. L'analyste voit les noms dans
 * son interface — il interroge son propre systeme ; le modele, lui, est un
 * tiers externe et ne recoit que des identifiants.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class GetClientBehaviorProfileTool implements CopilotTool {

    /**
     * Plafonds de sortie des listes d'habitudes.
     *
     * <p>Un client actif peut avoir des dizaines de beneficiaires recurrents.
     * Les envoyer tous consommerait le budget de contexte en pure perte : au
     * dela des premiers rangs, la part de chacun devient negligeable et
     * n'eclaire aucune decision. On trie par part decroissante et on coupe.</p>
     */
    private static final int MAX_COUNTRIES = 8;
    private static final int MAX_BENEFICIARIES = 8;
    private static final int MAX_HOURS = 6;

    private final InvestigationCaseRepository caseRepository;
    private final BehaviorProfileService behaviorProfileService;

    @Override
    public String name() {
        return "get_client_behavior_profile";
    }

    @Override
    public GroqTool definition() {
        return GroqTool.function(
                name(),
                """
                Profil comportemental du client de ce dossier : statut de son \
                comportement, montants habituels (moyenne, mediane, percentiles), \
                rythme d'activite, pays habituels, beneficiaires habituels, \
                creneaux horaires habituels, et ecarts constates sur la periode \
                recente. Utilise cet outil pour juger si une transaction du \
                dossier est NORMALE ou ANORMALE pour ce client precis, au lieu de \
                raisonner sur des seuils generaux. \
                Aucun parametre : le client est celui du dossier en cours, impose \
                par le serveur. Les beneficiaires sont identifies par leur \
                identifiant numerique, jamais par leur nom.""",
                GroqTool.noParameters()
        );
    }

    @Override
    public String execute(Long caseId, JsonNode arguments) {

        Optional<InvestigationCase> found = caseRepository.findById(caseId);
        if (found.isEmpty()) {
            return "Erreur : dossier introuvable.";
        }
        Long clientId = found.get().getClientId();
        if (clientId == null) {
            return "Erreur : ce dossier n'est rattache a aucun client.";
        }

        BehaviorProfileResponseDto profile;
        try {
            profile = behaviorProfileService.getProfile(clientId);
        } catch (ProfileNotAvailableException ex) {
            /*
             * Cas parfaitement normal, pas une panne : un client trop recent n'a
             * pas encore de baseline exploitable. On le dit au modele en clair
             * plutot que de laisser remonter le 404 porte par le @ResponseStatus
             * de cette exception, qui ferait echouer tout le tour de
             * conversation pour une information simplement absente.
             */
            return "Aucun profil comportemental disponible pour le client " + clientId
                    + " : historique insuffisant pour etablir une baseline. "
                    + "Tu ne peux donc PAS qualifier une transaction d'habituelle ou "
                    + "d'inhabituelle pour ce client ; dis-le explicitement plutot que "
                    + "de supposer.";
        } catch (RuntimeException ex) {
            log.error("Copilote : echec de lecture du profil comportemental du client {}", clientId, ex);
            return "Erreur : le profil comportemental du client " + clientId
                    + " n'a pas pu etre lu.";
        }

        StringJoiner out = new StringJoiner("\n");

        out.add("client_id: " + clientId);
        out.add("statut_comportemental: " + name(profile.getBehaviorStatus()));
        out.add("baseline_mature: " + bool(profile.getBaselineMature()));
        out.add("taille_echantillon_baseline: " + text(profile.getSampleSize()));
        out.add("jours_observes: " + text(profile.getObservedDays()));
        out.add("profil_calcule_le: " + text(profile.getLastUpdated()));

        out.add("");
        out.add("-- fenetres d'analyse --");
        out.add("baseline: " + text(profile.getBaselineStart()) + " -> " + text(profile.getBaselineEnd()));
        out.add("zone_recente: " + text(profile.getWindowStart()) + " -> " + text(profile.getWindowEnd()));
        out.add("duree_zone_recente_jours: " + text(profile.getWindowDays()));
        out.add("maturite_requise_jours: " + text(profile.getMaturityDays()));

        out.add("");
        out.add("-- montants habituels (baseline) --");
        out.add("nombre_transactions: " + text(profile.getTransactionCount()));
        out.add("montant_moyen: " + text(profile.getAverageAmount()));
        out.add("montant_median: " + text(profile.getMedianAmount()));
        out.add("montant_min: " + text(profile.getMinAmount()));
        out.add("montant_max: " + text(profile.getMaxAmount()));
        out.add("percentile_95: " + text(profile.getPercentile95()));
        out.add("percentile_99: " + text(profile.getPercentile99()));
        out.add("ecart_type: " + text(profile.getStandardDeviation()));
        out.add("mad: " + text(profile.getMadAmount()));
        out.add("coefficient_variation: " + text(profile.getCoefficientVariation()));
        out.add("montant_cumule: " + text(profile.getTotalAmount()));

        out.add("");
        out.add("-- rythme et diversite --");
        out.add("transactions_par_mois: " + text(profile.getTransactionCountMonth()));
        out.add("intervalle_moyen_heures: " + text(profile.getAvgIntervalHours()));
        out.add("max_transactions_par_jour: " + text(profile.getMaxDailyCount()));
        out.add("pays_distincts: " + text(profile.getDistinctCountryCount()));
        out.add("beneficiaires_distincts: " + text(profile.getDistinctBeneficiaryCount()));
        out.add("part_nuit: " + text(profile.getNightShare()));
        out.add("part_weekend: " + text(profile.getWeekendShare()));

        out.add("");
        out.add("-- zone recente (a comparer a la baseline ci-dessus) --");
        out.add("nombre_transactions_recentes: " + text(profile.getRecentTransactionCount()));
        out.add("montant_moyen_recent: " + text(profile.getRecentAverageAmount()));
        out.add("montant_max_recent: " + text(profile.getRecentMaxAmount()));
        out.add("score_ecart_max_recent: " + text(profile.getRecentMaxDeviationScore()));
        out.add("transaction_la_plus_deviante: " + text(profile.getRecentTopTransactionId()));

        appendCountries(out, profile.getUsualCountries());
        appendBeneficiaries(out, profile.getUsualBeneficiaries());
        appendHours(out, profile.getUsualHours());

        return out.toString();
    }

    // ==================================================================
    // Listes d'habitudes
    // ==================================================================

    private void appendCountries(StringJoiner out, List<UsualCountryDto> countries) {
        out.add("");
        out.add("-- pays --");
        if (countries == null || countries.isEmpty()) {
            out.add("aucun pays enregistre");
            return;
        }
        countries.stream()
                .sorted(Comparator.comparingDouble(
                        (UsualCountryDto c) -> share(c.getShare())).reversed())
                .limit(MAX_COUNTRIES)
                .forEach(c -> out.add(
                        c.getCountry()
                                + " | habituel=" + bool(c.getUsual())
                                + " | occurrences=" + text(c.getOccurrenceCount())
                                + " | jours=" + text(c.getDistinctDays())
                                + " | part=" + text(c.getShare())
                                + " | vu_de=" + text(c.getFirstSeen())
                                + " | vu_a=" + text(c.getLastSeen())));
        overflow(out, countries.size(), MAX_COUNTRIES, "pays");
    }

    private void appendBeneficiaries(StringJoiner out, List<UsualBeneficiaryDto> beneficiaries) {
        out.add("");
        out.add("-- beneficiaires (identifiants uniquement) --");
        if (beneficiaries == null || beneficiaries.isEmpty()) {
            out.add("aucun beneficiaire enregistre");
            return;
        }
        beneficiaries.stream()
                .sorted(Comparator.comparingDouble(
                        (UsualBeneficiaryDto b) -> share(b.getShare())).reversed())
                .limit(MAX_BENEFICIARIES)
                /*
                 * getBeneficiaryName() n'est PAS lu ici. Voir le javadoc de
                 * classe : c'est la seule donnee nominative du module behavior,
                 * et son omission est la raison d'etre de ce mapping manuel.
                 */
                .forEach(b -> out.add(
                        "beneficiaire_id=" + text(b.getBeneficiaryId())
                                + " | habituel=" + bool(b.getUsual())
                                + " | occurrences=" + text(b.getOccurrenceCount())
                                + " | jours=" + text(b.getDistinctDays())
                                + " | part=" + text(b.getShare())
                                + " | montant_cumule=" + text(b.getTotalAmount())
                                + " | vu_de=" + text(b.getFirstSeen())
                                + " | vu_a=" + text(b.getLastSeen())));
        overflow(out, beneficiaries.size(), MAX_BENEFICIARIES, "beneficiaires");
    }

    private void appendHours(StringJoiner out, List<UsualHourDto> hours) {
        out.add("");
        out.add("-- creneaux horaires --");
        if (hours == null || hours.isEmpty()) {
            out.add("aucun creneau enregistre");
            return;
        }
        hours.stream()
                .sorted(Comparator.comparingDouble(
                        (UsualHourDto h) -> share(h.getShare())).reversed())
                .limit(MAX_HOURS)
                .forEach(h -> out.add(
                        "heure=" + text(h.getHour())
                                + " | habituel=" + bool(h.getUsual())
                                + " | occurrences=" + text(h.getOccurrenceCount())
                                + " | jours=" + text(h.getDistinctDays())
                                + " | part=" + text(h.getShare())));
        overflow(out, hours.size(), MAX_HOURS, "creneaux");
    }

    /**
     * Signale une troncature au modele.
     *
     * <p>Sans cette ligne, un profil coupe a 8 beneficiaires est indiscernable
     * d'un profil qui n'en compte que 8 : le modele conclurait a tort que le
     * client n'a pas d'autre habitude.</p>
     */
    private void overflow(StringJoiner out, int total, int shown, String label) {
        if (total > shown) {
            out.add("(" + (total - shown) + " " + label + " supplementaires non affiches, "
                    + "parts individuelles plus faibles)");
        }
    }

    // ==================================================================
    // Rendu
    // ==================================================================

    /** {@code null} devient explicite : le modele ne doit pas lire une absence comme un zero. */
    private String text(Object value) {
        return value == null ? "inconnu" : value.toString();
    }

    private String bool(Boolean value) {
        return value == null ? "inconnu" : (value ? "oui" : "non");
    }

    private String name(Enum<?> value) {
        return value == null ? "inconnu" : value.name();
    }

    /** Part nulle traitee comme 0 pour le seul besoin du tri. */
    private double share(Double value) {
        return value == null ? 0d : value;
    }
}
