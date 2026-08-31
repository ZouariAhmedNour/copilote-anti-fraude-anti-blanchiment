package com.copilote.antifraud.backend.client.dto.responses;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;
import java.util.List;

/**
 * Response DTO returned by the OCR microservice (and proxied by Spring Boot to the frontend).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
@Schema(description = "Extracted identity fields from a Tunisian CIN card image")
public class CinOcrResponseDto {

    @Schema(description = "8-digit Tunisian CIN number", example = "08123456")
    private String identityNumber;

    @Schema(description = "First name extracted from card", example = "Mohamed")
    private String firstName;

    @Schema(description = "Last name extracted from card", example = "Trabelsi")
    private String lastName;

    @Schema(description = "Date of birth in ISO format (YYYY-MM-DD)", example = "1992-05-14")
    private String dateOfBirth;

    @Schema(description = "Nationality", example = "Tunisienne")
    private String nationality;

    @Schema(description = "Home address", example = "15 Rue de Palestine, 1002 Tunis")
    private String address;

    @Schema(description = "Overall OCR confidence score (0.0 to 1.0)", example = "0.97")
    private Double overallConfidence;

    @Schema(description = "Per-field confidence details")
    private List<FieldConfidence> fieldConfidences;

    @Schema(description = "Total processing time in milliseconds", example = "1450")
    private Integer processingTimeMs;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Confidence score for an individual extracted field")
    public static class FieldConfidence {
        private String field;
        private String label;
        private String value;
        private Double confidence;
    }
}
