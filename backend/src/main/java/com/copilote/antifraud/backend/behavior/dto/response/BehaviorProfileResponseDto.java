package com.copilote.antifraud.backend.behavior.dto.response;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Profil comportemental expose au front.
 *
 * <p>Toutes les statistiques portent sur la <b>baseline</b>
 * {@code [baselineStart, baselineEnd[}. Les champs {@code recent*} decrivent la
 * zone des {@code maturityDays} derniers jours, qui est jugee contre cette
 * baseline sans jamais y etre integree.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Snapshot comportemental d'un client")
public class BehaviorProfileResponseDto {

    private Long id;

    @Schema(example = "4")
    private Long clientId;

    @Schema(description = "Statut derive de la comparaison baseline / zone recente", example = "HIGH_RISK")
    private BehaviorStatus behaviorStatus;

    // ------------------------------------------------------------------
    // Montants - baseline
    // ------------------------------------------------------------------

    private BigDecimal averageAmount;
    private BigDecimal medianAmount;
    private BigDecimal standardDeviation;

    @Schema(description = "Median Absolute Deviation : dispersion resistante aux valeurs extremes",
            example = "40.00")
    private BigDecimal madAmount;

    private BigDecimal minAmount;
    private BigDecimal maxAmount;
    private BigDecimal percentile95;
    private BigDecimal percentile99;
    private BigDecimal totalAmount;

    @Schema(description = "Ecart-type divise par la moyenne : mesure de regularite", example = "0.3120")
    private BigDecimal coefficientVariation;

    // ------------------------------------------------------------------
    // Rythme - baseline
    // ------------------------------------------------------------------

    @Schema(description = "Nombre de transactions de la baseline", example = "9")
    private Integer transactionCount;

    @Schema(description = "Nombre de transactions extrapole sur 30 jours", example = "3.25")
    private BigDecimal transactionCountMonth;

    private BigDecimal avgIntervalHours;

    @Schema(description = "Pic journalier observe sur la baseline", example = "2")
    private Integer maxDailyCount;

    @Schema(description = "Jours calendaires distincts avec au moins une transaction", example = "8")
    private Integer observedDays;

    // ------------------------------------------------------------------
    // Diversite et repartition - baseline
    // ------------------------------------------------------------------

    private Integer distinctCountryCount;
    private Integer distinctBeneficiaryCount;

    @Schema(description = "Part des transactions nocturnes, entre 0 et 1", example = "0.0000")
    private BigDecimal nightShare;

    @Schema(description = "Part des transactions du week-end, entre 0 et 1", example = "0.1111")
    private BigDecimal weekendShare;

    // ------------------------------------------------------------------
    // Zone recente
    // ------------------------------------------------------------------

    @Schema(description = "Transactions des maturityDays derniers jours", example = "5")
    private Integer recentTransactionCount;

    private BigDecimal recentAverageAmount;
    private BigDecimal recentMaxAmount;

    @Schema(description = "Plus fort ecart comportemental observe dans la zone recente, sur 100",
            example = "99.40")
    private BigDecimal recentMaxDeviationScore;

    @Schema(description = "Transaction recente la plus deviante, pour aller droit au fait", example = "1042")
    private Long recentTopTransactionId;

    // ------------------------------------------------------------------
    // Fenetre
    // ------------------------------------------------------------------

    @Schema(example = "90")
    private Integer windowDays;

    @Schema(description = "Duree de la zone recente exclue de la baseline", example = "7")
    private Integer maturityDays;

    private LocalDateTime windowStart;
    private LocalDateTime windowEnd;
    private LocalDateTime baselineStart;

    @Schema(description = "Borne haute EXCLUE de la baseline")
    private LocalDateTime baselineEnd;

    @Schema(description = "Taille de l'echantillon de baseline", example = "9")
    private Integer sampleSize;

    @Schema(description = "Faux si la baseline est trop pauvre pour servir de reference", example = "true")
    private Boolean baselineMature;

    private LocalDateTime lastUpdated;

    // ------------------------------------------------------------------
    // Habitudes
    // ------------------------------------------------------------------

    private List<UsualCountryDto> usualCountries;
    private List<UsualBeneficiaryDto> usualBeneficiaries;
    private List<UsualHourDto> usualHours;
}