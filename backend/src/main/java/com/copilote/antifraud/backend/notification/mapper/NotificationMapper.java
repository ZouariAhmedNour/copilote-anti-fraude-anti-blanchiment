package com.copilote.antifraud.backend.notification.mapper;

import com.copilote.antifraud.backend.notification.dto.response.NotificationResponseDto;
import com.copilote.antifraud.backend.notification.entity.Notification;
import org.springframework.stereotype.Component;

@Component
public class NotificationMapper {

    public NotificationResponseDto toDto(Notification notification) {
        if (notification == null) {
            return null;
        }
        return NotificationResponseDto.builder()
                .id(notification.getId())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .type(notification.getType())
                .isRead(notification.isRead())
                .createdAt(notification.getCreatedAt())
                .userId(notification.getUser() != null ? notification.getUser().getId() : null)
                .alertId(notification.getAlert() != null ? notification.getAlert().getId() : null)
                .alertReference(notification.getAlert() != null ? notification.getAlert().getReference() : null)
                .build();
    }
}
