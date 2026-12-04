package com.copilote.antifraud.backend.user.service;

import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import com.copilote.antifraud.backend.user.dto.CreateUserRequest;
import com.copilote.antifraud.backend.user.dto.UpdateUserRequest;
import com.copilote.antifraud.backend.user.dto.UserResponse;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.UUID;

public interface UserService {

    @PreAuthorize(SecurityRoles.ADMIN_OR_SUPER_ADMIN)
    UserResponse createUser(CreateUserRequest request);

    @PreAuthorize(SecurityRoles.ADMIN_OR_SUPER_ADMIN)
    UserResponse getUserById(UUID id);

    @PreAuthorize(SecurityRoles.ADMIN_OR_SUPER_ADMIN)
    List<UserResponse> getAllUsers();

    @PreAuthorize(SecurityRoles.ADMIN_OR_SUPER_ADMIN)
    UserResponse updateUser(UUID id, UpdateUserRequest request);

    @PreAuthorize(SecurityRoles.ADMIN_OR_SUPER_ADMIN)
    void deleteUser(UUID id);
}