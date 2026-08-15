package com.copilote.antifraud.backend.auth.service;

import com.copilote.antifraud.backend.auth.dto.LoginRequest;
import com.copilote.antifraud.backend.auth.dto.RefreshTokenRequest;
import com.copilote.antifraud.backend.auth.dto.TokenResponse;

public interface AuthService {

    TokenResponse login(LoginRequest request);

    TokenResponse refresh(RefreshTokenRequest request);
}