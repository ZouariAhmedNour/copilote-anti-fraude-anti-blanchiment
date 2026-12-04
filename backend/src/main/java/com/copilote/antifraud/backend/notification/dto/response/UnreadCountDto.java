package com.copilote.antifraud.backend.notification.dto.response;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UnreadCountDto {
    private long unreadCount;
}
