package com.copilote.antifraud.backend.notification.service.impl;

import com.copilote.antifraud.backend.alert.entity.Alert;
import com.copilote.antifraud.backend.alert.repository.AlertRepository;
import com.copilote.antifraud.backend.notification.dto.request.CreateNotificationDto;
import com.copilote.antifraud.backend.notification.dto.response.NotificationResponseDto;
import com.copilote.antifraud.backend.notification.entity.Notification;
import com.copilote.antifraud.backend.notification.enums.NotificationType;
import com.copilote.antifraud.backend.notification.exception.NotificationNotFoundException;
import com.copilote.antifraud.backend.notification.mapper.NotificationMapper;
import com.copilote.antifraud.backend.notification.repository.NotificationRepository;
import com.copilote.antifraud.backend.notification.service.NotificationService;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AlertRepository alertRepository;
    private final NotificationMapper notificationMapper;

    @Override
    public NotificationResponseDto create(CreateNotificationDto dto) {
        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable : " + dto.getUserId()));

        Alert alert = null;
        if (dto.getAlertId() != null) {
            alert = alertRepository.findById(dto.getAlertId())
                    .orElseThrow(() -> new EntityNotFoundException("Alerte introuvable : " + dto.getAlertId()));
        }

        Notification notification = Notification.builder()
                .title(dto.getTitle())
                .message(dto.getMessage())
                .type(dto.getType())
                .isRead(false)
                .user(user)
                .alert(alert)
                .build();

        Notification saved = notificationRepository.save(notification);
        log.info("Notification créée id={} pour user={}", saved.getId(), user.getEmail());
        return notificationMapper.toDto(saved);
    }

    @Override
    public NotificationResponseDto sendNotification(User user, Alert alert, NotificationType type, String title, String message) {
        Notification notification = Notification.builder()
                .title(title)
                .message(message)
                .type(type)
                .isRead(false)
                .user(user)
                .alert(alert)
                .build();

        Notification saved = notificationRepository.save(notification);
        log.info("Notification envoyée id={} type={} pour user={}", saved.getId(), type, user.getEmail());
        return notificationMapper.toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponseDto> getForUser(UUID userId, Pageable pageable) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                .map(notificationMapper::toDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponseDto> getUnreadForUser(UUID userId, Pageable pageable) {
        return notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId, pageable)
                .map(notificationMapper::toDto);
    }

    @Override
    @Transactional(readOnly = true)
    public long countUnread(UUID userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Override
    public NotificationResponseDto markAsRead(UUID notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new NotificationNotFoundException(notificationId));
        notification.setRead(true);
        return notificationMapper.toDto(notification);
    }

    @Override
    public void markAllAsRead(UUID userId) {
        notificationRepository.markAllAsReadForUser(userId);
    }

    @Override
    public void delete(UUID notificationId) {
        if (!notificationRepository.existsById(notificationId)) {
            throw new NotificationNotFoundException(notificationId);
        }
        notificationRepository.deleteById(notificationId);
    }
}
