package com.copilote.antifraud.backend.notification.dto.response;

import com.copilote.antifraud.backend.notification.enums.NotificationType;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponseDto {
    private UUID id;
    private String title;
    private String message;
    private NotificationType type;
    /**
     * Sans @JsonProperty, Lombok genere isRead() et Jackson serialise le champ
     * sous le nom "read" : le front lit "isRead" et voit toujours undefined.
     */
    @JsonProperty("isRead")
    private boolean isRead;
    private LocalDateTime createdAt;
    private UUID userId;
    private UUID alertId;
    private String alertReference;
}
