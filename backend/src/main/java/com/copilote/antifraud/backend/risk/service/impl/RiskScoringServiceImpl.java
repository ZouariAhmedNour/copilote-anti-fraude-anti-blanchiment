package com.copilote.antifraud.backend.risk.service.impl;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorSignalDto;
import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import com.copilote.antifraud.backend.risk.config.RiskProperties;
import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import com.copilote.antifraud.backend.risk.entity.RiskRule;
import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.enums.RiskSeverity;
import com.copilote.antifraud.backend.risk.repository.RiskRuleRepository;
import com.copilote.antifraud.backend.risk.scoring.RiskClassification;
import com.copilote.antifraud.backend.risk.scoring.RiskScoringResult;
import com.copilote.antifraud.backend.risk.scoring.RuleParameters;
import com.copilote.antifraud.backend.risk.service.RiskScoringService;
import com.copilote.antifraud.backend.risk.service.RiskThresholdService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * Implementation of {@link RiskScoringService}.
 *
 * <h2>Formule : rendements decroissants</h2>
 *
 * <p>Chaque signal recoit d'abord un prix nominal :</p>
 * <pre>
 *   rawPoints(signal) = round(rule.weight * multiplier(signal.severity))
 * </pre>
 *
 * <p>Les signaux sont ensuite tries du plus cher au moins cher, et se partagent
 * le risque restant sous {@code maxScore} :</p>
 * <pre>
 *   total    = baseScore                                   // plancher, pleine valeur
 *   residu   = maxScore - total
 *
 *   rang 0   : points = min(rawPoints, residu)             // dominant : pleine valeur
 *   rang &gt; 0 : points = min(rawPoints, round(residu * rawPoints / saturationScale))
 *
 *   total += points ; residu -= points
 * </pre>
 *
 * <h2>Pourquoi ce n'est plus une simple addition</h2>
 *
 * <p>L'addition pure saturait : {@code 25 + 30*1.25 + 20*1.25 + 18*1.25 = 110},
 * borne a 100. Une attaque a 4 signaux et une attaque a 6 signaux rendaient donc
 * exactement le meme score, et la file de supervision devenait intriable. Avec
 * cette agregation, les memes scenarios rendent 92 et 97.</p>
 *
 * <h2>Proprietes garanties</h2>
 * <ul>
 *   <li><b>Reconstituable a la main</b> : {@code baseScore + somme(points) == totalScore},
 *       exactement, arrondis compris. L'analyste peut refaire l'addition depuis
 *       les lignes {@code risk_factor}.</li>
 *   <li><b>Le facteur dominant garde son poids nominal</b> : « montant fortement
 *       inhabituel = 30 points » reste litteralement vrai.</li>
 *   <li><b>Aucun facteur ne rapporte plus que son poids nominal</b>, jamais.</li>
 *   <li><b>Monotone</b> : ajouter un signal ne peut pas faire baisser le score.</li>
 *   <li><b>Jamais plus severe que l'ancienne formule</b> : le nouveau score est
 *       toujours inferieur ou egal a l'ancien, donc le changement n'introduit
 *       aucun faux positif.</li>
 * </ul>
 *
 * <p>Un signal sans regle active n'ajoute rien : desactiver une regle suffit a
 * retirer un facteur du score, sans toucher au module behavior. Tout ce qui a
 * ete applique (poids, multiplicateur, prix nominal, residu disponible) est
 * ecrit dans l'{@code evidence} du facteur (rapport section 12).</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class RiskScoringServiceImpl implements RiskScoringService {

    private final RiskRuleRepository ruleRepository;
    private final RiskThresholdService thresholdService;
    private final RiskProperties properties;

    @Override
    public RiskScoringResult score(BehaviorAnalysisResponseDto analysis) {
        Map<RiskRuleType, RiskRule> activeRules = loadActiveRules();

        int baseScore = resolveBaseScore(activeRules);
        int total = clamp(baseScore);
        int headroom = properties.getMaxScore() - total;

        List<RiskFactor> factors = new ArrayList<>();

        // ---- Score de base : plancher applique a pleine valeur -------------
        RiskRule baseRule = activeRules.get(RiskRuleType.BASE_SCORE);
        if (baseRule != null && total > 0) {
            factors.add(RiskFactor.builder()
                    .ruleId(baseRule.getId())
                    .type(RiskRuleType.BASE_SCORE)
                    .description("Score de base applique a toute transaction evaluee")
                    .points(total)
                    .evidence("rule=" + baseRule.getName()
                            + ";weight=" + baseRule.getWeight()
                            + ";points=" + total
                            + ";allocation=plancher")
                    .severity(baseRule.getSeverity())
                    .build());
        }

        // ---- Tarification nominale de chaque signal ------------------------
        List<PricedSignal> priced = priceSignals(analysis, activeRules);

        // Tri deterministe : prix decroissant, puis nom du type pour departager
        // deux facteurs de meme prix. Sans ce second critere, deux evaluations de
        // la meme transaction pourraient repartir les points differemment selon
        // l'ordre de la liste renvoyee par le detecteur (section 12 :
        // reproductibilite).
        priced.sort(Comparator.comparingInt(PricedSignal::rawPoints).reversed()
                .thenComparing(p -> p.ruleType().name()));

        double scale = properties.effectiveSaturationScale();

        for (int rank = 0; rank < priced.size(); rank++) {
            PricedSignal p = priced.get(rank);
            int points = allocate(p.rawPoints(), headroom, rank, scale);

            factors.add(RiskFactor.builder()
                    .ruleId(p.rule().getId())
                    .type(p.ruleType())
                    .description(truncate(describe(p), 500))
                    .points(points)
                    .evidence(truncate(buildEvidence(p, headroom, points, scale, rank), 1000))
                    .severity(mapSeverity(p.signal().getSeverity()))
                    .build());

            total += points;
            headroom -= points;
        }

        int bounded = clamp(total);
        RiskClassification classification = thresholdService.classify(bounded);

        boolean alertTriggered = classification.alertTrigger();
        boolean unscorable = !analysis.isProfileAvailable();

        // Defaut d'ouverture : sans baseline, la liste de signaux est vide, donc
        // le score retombe au score de base et la transaction ressort NORMAL.
        // Ce n'est pas « normale », c'est « non jugeable ». On le dit toujours, et
        // on peut choisir d'alerter quand meme.
        if (unscorable && properties.isAlertOnUnscorable()) {
            alertTriggered = true;
        }

        String reason = buildAlertReason(bounded, classification, alertTriggered, unscorable, analysis, factors);

        if (unscorable) {
            log.warn("Transaction {} scoree sans reference comportementale : score {} ({}), alerte {}",
                    analysis.getTransactionId(), bounded, classification.level(), alertTriggered);
        } else {
            log.debug("Transaction {} : score {} ({}), {} facteur(s), alerte {}",
                    analysis.getTransactionId(), bounded, classification.level(), factors.size(), alertTriggered);
        }

        return RiskScoringResult.builder()
                .baseScore(clamp(baseScore))
                .totalScore(bounded)
                .riskLevel(classification.level())
                .alertTriggered(alertTriggered)
                .alertReason(truncate(reason, 500))
                .factors(factors)
                .build();
    }

    // ------------------------------------------------------------------
    // Allocation : le coeur de l'agregation
    // ------------------------------------------------------------------

    /**
     * Points reellement attribues a un facteur.
     *
     * @param rawPoints prix nominal du signal
     * @param headroom  risque encore disponible sous maxScore
     * @param rank      0 pour le facteur dominant
     * @param scale     echelle de saturation
     */
    private int allocate(int rawPoints, int headroom, int rank, double scale) {
        if (headroom <= 0 || rawPoints <= 0) {
            return 0;
        }
        if (rank == 0) {
            // Le facteur dominant vaut son poids nominal, quel que soit le score
            // de base choisi par l'admin. C'est ce qui rend le libelle « poids 30 »
            // vrai dans l'interface d'administration.
            return Math.min(rawPoints, headroom);
        }
        double ratio = Math.max(0d, Math.min(1d, rawPoints / scale));
        int share = (int) Math.round(headroom * ratio);
        // Double plafond : ni plus que le poids nominal, ni plus que le residu.
        return Math.min(Math.min(share, rawPoints), headroom);
    }

    private int clamp(int score) {
        return Math.max(properties.getMinScore(), Math.min(properties.getMaxScore(), score));
    }

    // ------------------------------------------------------------------
    // Tarification
    // ------------------------------------------------------------------

    private List<PricedSignal> priceSignals(BehaviorAnalysisResponseDto analysis,
                                            Map<RiskRuleType, RiskRule> activeRules) {

        List<BehaviorSignalDto> signals = analysis.getSignals() != null ? analysis.getSignals() : List.of();
        List<PricedSignal> priced = new ArrayList<>(signals.size());

        for (BehaviorSignalDto signal : signals) {
            if (signal.getType() == null) {
                continue;
            }
            RiskRuleType ruleType = RiskRuleType.fromDeviation(signal.getType());
            RiskRule rule = activeRules.get(ruleType);
            if (rule == null) {
                log.debug("Signal {} ignore : aucune regle active de type {}", signal.getType(), ruleType);
                continue;
            }

            RuleParameters params = RuleParameters.parse(rule.getParameters());
            if (isBelowMinSeverity(signal.getSeverity(), params)) {
                log.debug("Signal {} ignore : gravite {} sous le minimum de la regle {}",
                        signal.getType(), signal.getSeverity(), rule.getName());
                continue;
            }

            double multiplier = multiplierFor(signal.getSeverity(), params);
            int weight = rule.getWeight() != null ? rule.getWeight() : 0;
            int rawPoints = (int) Math.round(weight * multiplier);

            priced.add(new PricedSignal(signal, rule, ruleType, multiplier, rawPoints));
        }
        return priced;
    }

    /** Un signal tarife, avant repartition du risque restant. */
    private record PricedSignal(BehaviorSignalDto signal,
                                RiskRule rule,
                                RiskRuleType ruleType,
                                double multiplier,
                                int rawPoints) { }

    // ------------------------------------------------------------------
    // Rules
    // ------------------------------------------------------------------

    /**
     * Active rules indexed by type. If the database ever holds two active rules
     * of the same type (invariant broken outside the service layer), the first
     * one wins and a warning is logged rather than failing the evaluation.
     */
    private Map<RiskRuleType, RiskRule> loadActiveRules() {
        Map<RiskRuleType, RiskRule> byType = new EnumMap<>(RiskRuleType.class);
        for (RiskRule rule : ruleRepository.findByActiveTrueOrderByTypeAsc()) {
            RiskRule previous = byType.putIfAbsent(rule.getType(), rule);
            if (previous != null) {
                log.warn("Plusieurs regles actives de type {} : '{}' ignoree, '{}' conservee",
                        rule.getType(), rule.getName(), previous.getName());
            }
        }
        return byType;
    }

    private int resolveBaseScore(Map<RiskRuleType, RiskRule> activeRules) {
        RiskRule base = activeRules.get(RiskRuleType.BASE_SCORE);
        return base != null && base.getWeight() != null ? base.getWeight() : 0;
    }

    // ------------------------------------------------------------------
    // Severity handling
    // ------------------------------------------------------------------

    /** Per-rule override first, global default otherwise. */
    private double multiplierFor(DeviationSeverity severity, RuleParameters params) {
        if (severity == null) {
            return params.getDouble("multiplier_medium", properties.getMultiplierMedium());
        }
        return switch (severity) {
            case CRITICAL -> params.getDouble("multiplier_critical", properties.getMultiplierCritical());
            case HIGH -> params.getDouble("multiplier_high", properties.getMultiplierHigh());
            case MEDIUM -> params.getDouble("multiplier_medium", properties.getMultiplierMedium());
            case LOW, NONE -> params.getDouble("multiplier_low", properties.getMultiplierLow());
        };
    }

    /**
     * True when the signal is weaker than the rule's {@code min_severity}.
     * Relies on the declaration order of {@link DeviationSeverity}
     * (NONE, LOW, MEDIUM, HIGH, CRITICAL).
     */
    private boolean isBelowMinSeverity(DeviationSeverity severity, RuleParameters params) {
        DeviationSeverity min = params.getMinSeverity();
        if (min == null) {
            return false;
        }
        DeviationSeverity actual = severity != null ? severity : DeviationSeverity.NONE;
        return actual.ordinal() < min.ordinal();
    }

    private RiskSeverity mapSeverity(DeviationSeverity severity) {
        if (severity == null) {
            return RiskSeverity.MEDIUM;
        }
        return switch (severity) {
            case CRITICAL -> RiskSeverity.CRITICAL;
            case HIGH -> RiskSeverity.HIGH;
            case MEDIUM -> RiskSeverity.MEDIUM;
            case LOW, NONE -> RiskSeverity.LOW;
        };
    }

    // ------------------------------------------------------------------
    // Redaction
    // ------------------------------------------------------------------

    /**
     * `description` est NOT NULL en base : on ne peut pas se contenter du message
     * du signal, qui peut etre absent. On retombe sur le nom de la regle, qui
     * reste lisible pour l'analyste.
     */
    private String describe(PricedSignal p) {
        String message = p.signal().getMessage();
        if (message != null && !message.isBlank()) {
            return message;
        }
        return p.rule().getName() + " (aucun detail fourni par le detecteur)";
    }

    /** Keeps the behavior evidence and appends everything the engine applied. */
    private String buildEvidence(PricedSignal p, int headroomBefore, int points, double scale, int rank) {
        StringBuilder sb = new StringBuilder();
        String signalEvidence = p.signal().getEvidence();
        if (signalEvidence != null && !signalEvidence.isBlank()) {
            sb.append(signalEvidence);
            if (!signalEvidence.endsWith(";")) {
                sb.append(';');
            }
        }
        sb.append("signal_severity=").append(p.signal().getSeverity())
                .append(";signal_score=").append(fmt(p.signal().getScore()))
                .append(";rule=").append(p.rule().getName())
                .append(";weight=").append(p.rule().getWeight())
                .append(";multiplier=").append(fmt(p.multiplier()))
                .append(";raw_points=").append(p.rawPoints())
                .append(";rank=").append(rank)
                .append(";headroom_before=").append(headroomBefore)
                .append(";saturation_scale=").append(fmt(scale))
                .append(";points=").append(points);
        if (points < p.rawPoints()) {
            sb.append(";damped=true");
        }
        return sb.toString();
    }

    /**
     * Justification lisible de la decision, dans les deux sens. Une alerte sans
     * motif est inexploitable, et une NON-alerte sans motif est pire : l'analyste
     * ne sait pas s'il a ete rassure ou simplement ignore.
     */
    private String buildAlertReason(int score,
                                    RiskClassification classification,
                                    boolean alertTriggered,
                                    boolean unscorable,
                                    BehaviorAnalysisResponseDto analysis,
                                    List<RiskFactor> factors) {

        StringBuilder sb = new StringBuilder();

        if (unscorable) {
            sb.append("Aucune reference comportementale exploitable");
            if (analysis.getUnavailableReason() != null && !analysis.getUnavailableReason().isBlank()) {
                sb.append(" (").append(analysis.getUnavailableReason()).append(')');
            }
            sb.append(" : le score de ").append(score)
                    .append("/100 ne reflete que le score de base et ne juge pas l'operation. ");
            sb.append(alertTriggered
                    ? "Alerte levee par prudence (risk.alert-on-unscorable=true)."
                    : "Aucune alerte levee : a qualifier manuellement.");
            return sb.toString();
        }

        sb.append("Score ").append(score).append("/100 classe ")
                .append(classification.level().getLabel());

        if (classification.fallback()) {
            sb.append(" [niveau de repli : aucun seuil ne couvre ce score]");
        }

        if (alertTriggered) {
            sb.append(" : au-dessus du seuil d'alerte configure.");
            factors.stream()
                    .filter(f -> f.getType() != RiskRuleType.BASE_SCORE)
                    .max(Comparator.comparingInt(RiskFactor::getPoints))
                    .ifPresent(top -> sb.append(" Facteur dominant : ")
                            .append(top.getDescription())
                            .append(" (").append(top.getPoints()).append(" pts)."));
        } else {
            sb.append(" : sous le seuil d'alerte configure, aucune action requise.");
        }
        return sb.toString();
    }

    private String fmt(Double v) {
        return v == null ? "n/a" : fmt(v.doubleValue());
    }

    private String fmt(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private String truncate(String value, int max) {
        if (value == null) {
            return "";
        }
        return value.length() <= max ? value : value.substring(0, max - 3) + "...";
    }
}