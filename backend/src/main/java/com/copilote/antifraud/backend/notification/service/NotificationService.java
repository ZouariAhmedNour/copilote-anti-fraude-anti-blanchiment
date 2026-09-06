package com.copilote.antifraud.backend.notification.service;

import com.copilote.antifraud.backend.alert.entity.Alert;
import com.copilote.antifraud.backend.notification.dto.request.CreateNotificationDto;
import com.copilote.antifraud.backend.notification.dto.response.NotificationResponseDto;
import com.copilote.antifraud.backend.notification.enums.NotificationType;
import com.copilote.antifraud.backend.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface NotificationService {

    NotificationResponseDto create(CreateNotificationDto dto);

    NotificationResponseDto sendNotification(User user, Alert alert, NotificationType type, String title, String message);

    Page<NotificationResponseDto> getForUser(UUID userId, Pageable pageable);

    Page<NotificationResponseDto> getUnreadForUser(UUID userId, Pageable pageable);

    long countUnread(UUID userId);

    NotificationResponseDto markAsRead(UUID notificationId);

    void markAllAsRead(UUID userId);

    void delete(UUID notificationId);
}
