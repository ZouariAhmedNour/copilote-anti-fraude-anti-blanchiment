package com.copilote.antifraud.backend.user.dto;

import com.copilote.antifraud.backend.enums.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import lombok.*;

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
            description = "Initial password for the Keycloak account",
            example = "P@ssw0rd123",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;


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