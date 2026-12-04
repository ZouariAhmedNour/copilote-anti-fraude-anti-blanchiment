package com.copilote.antifraud.backend.alert.dto.response;

import com.copilote.antifraud.backend.enums.Role;

import java.util.UUID;

/** Utilisateur a qui une alerte peut etre assignee (liste de la fenetre d'assignation). */
public record AssignableUserDto(
        UUID id,
        String firstName,
        String lastName,
        String email,
        Role role
) {
}
