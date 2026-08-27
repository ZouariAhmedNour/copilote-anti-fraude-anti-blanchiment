package com.copilote.antifraud.backend.behavior.dto.response;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Full view of a client's materialized behavioral profile, including its habit
 * tables (countries, beneficiaries, hours).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Profil comportemental materialise d'un client")
public class BehaviorProfileResponseDto {

    private Long id;

    @Schema(example = "17")
    private Long clientId;

    @Schema(description = "Etat comportemental global", example = "STABLE")
    private BehaviorStatus behaviorStatus;

    // --- Amount statistics ---
    private BigDecimal averageAmount;
    private BigDecimal medianAmount;
    private BigDecimal standardDeviation;
    private BigDecimal minAmount;
    private BigDecimal maxAmount;
    private BigDecimal percentile95;
    private BigDecimal percentile99;
    private BigDecimal totalAmount;
    private BigDecimal coefficientVariation;

    // --- Rhythm ---
    private Integer transactionCount;
    private BigDecimal transactionCountMonth;
    private BigDecimal avgIntervalHours;
    private Integer maxDailyCount;

    // --- Window metadata ---
    private Integer windowDays;
    private LocalDateTime windowStart;
    private LocalDateTime windowEnd;
    private Integer sampleSize;
    private LocalDateTime lastUpdated;

    // --- Habits ---
    private List<UsualCountryDto> usualCountries;
    private List<UsualBeneficiaryDto> usualBeneficiaries;
    private List<UsualHourDto> usualHours;
}
