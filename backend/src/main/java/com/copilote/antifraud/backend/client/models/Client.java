package com.copilote.antifraud.backend.client.models;

import com.copilote.antifraud.backend.client.models.enums.ClientStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "client")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Client {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Last name is required")
    @Size(max = 100, message = "Last name must not exceed 100 characters")
    @Column(name = "last_name", nullable = false, length = 100)
    private String lastName;

    @NotBlank(message = "First name is required")
    @Size(max = 100, message = "First name must not exceed 100 characters")
    @Column(name = "first_name", nullable = false, length = 100)
    private String firstName;

    @NotNull(message = "Date of birth is required")
    @Past(message = "Date of birth must be in the past")
    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @NotBlank(message = "Nationality is required")
    @Column(name = "nationality", nullable = false, length = 100)
    private String nationality;

    @NotBlank(message = "Identity number is required")
    @Size(max = 50, message = "Identity number must not exceed 50 characters")
    @Column(name = "identity_number", nullable = false, unique = true, length = 50)
    private String identityNumber;

    @NotBlank(message = "Address is required")
    @Column(name = "address", nullable = false)
    private String address;

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^\\+?[0-9\\-\\s]{6,20}$", message = "Invalid phone number format")
    @Column(name = "phone_number", nullable = false, length = 20)
    private String phoneNumber;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @Column(name = "email", nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "creation_date", nullable = false, updatable = false)
    private LocalDate creationDate;

    @NotNull(message = "Status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ClientStatus status;

    @NotNull(message = "Risk score is required")
    @DecimalMin(value = "0.0", message = "Risk score must be at least 0")
    @DecimalMax(value = "100.0", message = "Risk score must not exceed 100")
    @Column(name = "risk_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal riskScore;

    @NotBlank
    @Column(name = "keycloak_id", nullable = false, unique = true, updatable = false, length = 36)
    private String keycloakId;

    @PrePersist
    protected void onCreate() {
        this.creationDate = LocalDate.now();
        if (this.status == null) {
            this.status = ClientStatus.ACTIVE;
        }
    }
}
