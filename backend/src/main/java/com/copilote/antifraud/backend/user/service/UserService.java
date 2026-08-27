package com.copilote.antifraud.backend.user.service;

import com.copilote.antifraud.backend.user.dto.CreateUserRequest;
import com.copilote.antifraud.backend.user.dto.UpdateUserRequest;
import com.copilote.antifraud.backend.user.dto.UserResponse;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.UUID;

public interface UserService {

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    UserResponse createUser(CreateUserRequest request);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    UserResponse getUserById(UUID id);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    List<UserResponse> getAllUsers();

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    UserResponse updateUser(UUID id, UpdateUserRequest request);

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    void deleteUser(UUID id);
}