package com.copilote.antifraud.backend.user.dto;

import com.copilote.antifraud.backend.enums.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import lombok.*;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(
        name = "CreateUserRequest",
        description = "Data required to create a new user"
)
public class CreateUserRequest {

    @Schema(
            description = "User's first name",
            example = "Heifa",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "First name is required")
    @Size(max = 100)
    private String firstName;


    @Schema(
            description = "User's last name",
            example = "Hraiech",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "Last name is required")
    @Size(max = 100)
    private String lastName;


    @Schema(
            description = "User's email address",
            example = "heifa@example.com",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;


    @Schema(
            description = "Keycloak user ID (sub claim) of the already-created Keycloak account",
            example = "f47ac10b-58cc-4372-a567-0e02b2c3d479",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotNull(message = "Keycloak user ID is required")
    private UUID keycloakUserId;


    @Schema(
            description = "User's phone number",
            example = "+216 20 123 456"
    )
    @Size(max = 30)
    private String phone;


    @Schema(
            description = "User's role in the system",
            example = "ANALYST",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotNull(message = "Role is required")
    private Role role;
}