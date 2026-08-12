package com.copilote.antifraud.backend.user.dto;

import com.copilote.antifraud.backend.enums.Role;
import com.copilote.antifraud.backend.enums.UserStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(
        name = "UpdateUserRequest",
        description = "Data used to update an existing user"
)
public class UpdateUserRequest {

    @Schema(
            description = "User's first name",
            example = "Heifa"
    )
    @Size(max = 100)
    private String firstName;


    @Schema(
            description = "User's last name",
            example = "Hraiech"
    )
    @Size(max = 100)
    private String lastName;


    @Schema(
            description = "User's email address",
            example = "heifa@example.com"
    )
    @Email(message = "Invalid email formatt")
    private String email;


    @Schema(
            description = "User's phone number",
            example = "+216 20 123 456"
    )
    @Size(max = 30)
    private String phone;


    @Schema(
            description = "User's role",
            example = "ANALYST"
    )
    private Role role;


    @Schema(
            description = "User's current status",
            example = "ACTIVE"
    )
    private UserStatus status;
}