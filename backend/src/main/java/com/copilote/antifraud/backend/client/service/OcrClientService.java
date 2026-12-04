package com.copilote.antifraud.backend.client.service;

import com.copilote.antifraud.backend.client.dto.responses.CinOcrResponseDto;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageConversionException;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

/**
 * OcrClientService — Proxies image uploads to the Python FastAPI OCR microservice.
 *
 * Architecture:
 *   Browser -> POST /api/v1/clients/ocr-cin (Spring Boot, authenticated)
 *           -> POST http://ocr-service:8000/ocr/cin (internal, no auth)
 *           <- CinOcrResponseDto JSON
 */
@Slf4j
@Service
public class OcrClientService {

    @Value("${ocr.service.url:http://localhost:8000}")
    private String ocrServiceUrl;

    private RestClient restClient;

    @PostConstruct
    void init() {
        org.springframework.http.client.SimpleClientHttpRequestFactory requestFactory =
                new org.springframework.http.client.SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(java.time.Duration.ofSeconds(10));
        requestFactory.setReadTimeout(java.time.Duration.ofSeconds(60));

        this.restClient = RestClient.builder()
                .baseUrl(ocrServiceUrl)
                .requestFactory(requestFactory)
                .build();
        log.info("OcrClientService initialised with 60s timeout — OCR endpoint: {}", ocrServiceUrl);
    }

    /**
     * Sends the uploaded CIN image to the OCR microservice and returns structured results.
     *
     * @param file Multipart image from the agent's browser
     * @return Extracted identity fields with confidence scores
     */
    public CinOcrResponseDto extractCinData(MultipartFile file) throws IOException {
        log.info("Forwarding CIN image '{}' ({} bytes) to OCR service at {}",
                file.getOriginalFilename(), file.getSize(), ocrServiceUrl);

        ByteArrayResource fileResource = new ByteArrayResource(file.getBytes()) {
            @Override
            public String getFilename() {
                return file.getOriginalFilename();
            }
        };

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", fileResource);

        try {
            CinOcrResponseDto response = restClient.post()
                    .uri("/ocr/cin")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(CinOcrResponseDto.class);

            log.info("OCR result: CIN={}, Name={} {}, Confidence={}",
                    response != null ? response.getIdentityNumber() : "null",
                    response != null ? response.getFirstName() : "null",
                    response != null ? response.getLastName() : "null",
                    response != null ? response.getOverallConfidence() : "null");

            return response;

        } catch (ResourceAccessException ex) {
            log.error("OCR service unreachable at {}: {}", ocrServiceUrl, ex.getMessage());
            throw new IllegalStateException(
                    "Le service de détection CIN est temporairement indisponible. Veuillez réessayer ou saisir les données manuellement.", ex);

        } catch (RestClientResponseException ex) {
            // OCR service returned a non-2xx status (e.g. 500 from Python side)
            log.error("OCR service returned {} for '{}': {}",
                    ex.getStatusCode(), file.getOriginalFilename(), ex.getResponseBodyAsString());
            throw new IllegalStateException(
                    "Le service OCR a retourné une erreur (" + ex.getStatusCode() + "). Veuillez réessayer ou saisir les données manuellement.", ex);

        } catch (HttpMessageConversionException ex) {
            // JSON deserialization failure (unexpected schema change)
            log.error("Failed to deserialize OCR response for '{}': {}",
                    file.getOriginalFilename(), ex.getMessage());
            throw new IllegalStateException(
                    "Erreur lors du traitement de la réponse OCR. Veuillez réessayer.", ex);
        }
    }
}
