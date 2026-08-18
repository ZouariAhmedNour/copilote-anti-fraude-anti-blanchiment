import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
} from "react-native";

import AppButton from "../../../common/components/AppButton";
import AppInput from "../../../common/components/AppInput";
import AppText from "../../../common/components/AppText";

import AuthHeader from "../components/AuthHeader";
import PasswordInput from "../components/PasswordInput";

import { authStyles } from "../styles/authStyles";

export default function LoginScreen() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");

  const [loginError, setLoginError] =
    useState<string | undefined>();

  const [passwordError, setPasswordError] =
    useState<string | undefined>();

  const handleLogin = async () => {
    setLoginError(undefined);
    setPasswordError(undefined);

    if (!login.trim()) {
      setLoginError("Veuillez saisir votre login.");
      return;
    }

    if (!password.trim()) {
      setPasswordError(
        "Veuillez saisir votre mot de passe."
      );
      return;
    }

    // Ici nous brancherons Keycloak.
  };

  const handleForgotPassword = () => {
    // Navigation vers ForgotPasswordScreen
  };

  return (
    <KeyboardAvoidingView
      style={authStyles.screen}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={authStyles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthHeader
          title="Bienvenue"
          subtitle="Connectez-vous à votre espace TrustGuard"
        />

        <AppInput
          label="Login"
          placeholder="Entrez votre login"
          value={login}
          onChangeText={setLogin}
          autoCapitalize="none"
          autoCorrect={false}
          containerStyle={authStyles.field}
          error={loginError}
        />

        <PasswordInput
          value={password}
          onChangeText={setPassword}
          error={passwordError}
        />

        <Pressable
          style={authStyles.forgotPassword}
          onPress={handleForgotPassword}
        >
          <AppText
            variant="label"
            color="#1C2D5A"
          >
            Mot de passe oublié ?
          </AppText>
        </Pressable>

        <AppButton
          title="Se connecter"
          onPress={handleLogin}
          style={authStyles.loginButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}