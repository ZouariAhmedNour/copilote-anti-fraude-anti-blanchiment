package com.copilote.antifraud.backend.user.service.impl;

import com.copilote.antifraud.backend.auth.security.CurrentUser;
import com.copilote.antifraud.backend.auth.service.KeycloakAdminService;
import com.copilote.antifraud.backend.user.dto.CreateUserRequest;
import com.copilote.antifraud.backend.user.dto.UpdateUserRequest;
import com.copilote.antifraud.backend.user.dto.UserResponse;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.exception.EmailAlreadyExistsException;
import com.copilote.antifraud.backend.user.exception.UserNotFoundException;
import com.copilote.antifraud.backend.user.repository.UserRepository;
import com.copilote.antifraud.backend.user.service.UserService;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final KeycloakAdminService keycloakAdminService;


    @Override
    public UserResponse createUser(CreateUserRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException(request.getEmail());
        }

        UUID keycloakUserId = keycloakAdminService.createKeycloakUser(request);

        User user = new User();

        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEmail(request.getEmail());
        user.setKeycloakUserId(keycloakUserId);
        user.setPhone(request.getPhone());
        user.setRole(request.getRole());
        user.setCreatedBy(currentUserEmail());

        User savedUser = userRepository.save(user);

        return toResponse(savedUser);
    }


    @Override
    public UserResponse getUserById(UUID id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));

        return toResponse(user);
    }


    @Override
    public List<UserResponse> getAllUsers() {

        List<User> users = userRepository.findAll();

        return users.stream()
                .map(this::toResponse)
                .toList();
    }


    @Override
    public UserResponse updateUser(UUID id, UpdateUserRequest request) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));

        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setRole(request.getRole());
        user.setStatus(request.getStatus());

        User updatedUser = userRepository.save(user);

        return toResponse(updatedUser);
    }


    @Override
    public void deleteUser(UUID id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));

        userRepository.delete(user);
    }


    private String currentUserEmail() {

        Jwt jwt = (Jwt) SecurityContextHolder.getContext()
                .getAuthentication()
                .getPrincipal();

        return CurrentUser.from(jwt).email();
    }

    private UserResponse toResponse(User user) {

        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .keycloakUserId(user.getKeycloakUserId())
                .phone(user.getPhone())
                .role(user.getRole())
                .status(user.getStatus())
                .createdBy(user.getCreatedBy())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .lastLogin(user.getLastLogin())
                .build();
    }

}