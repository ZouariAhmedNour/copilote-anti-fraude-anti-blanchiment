import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";

import AppButton from "../../../common/components/AppButton";
import AppInput from "../../../common/components/AppInput";
import AppText from "../../../common/components/AppText";

import AuthHeader from "../components/AuthHeader";
import PasswordInput from "../components/PasswordInput";
import { useLogin } from "../hooks/useLogin";

import { authStyles } from "../styles/authStyles";

export default function LoginScreen() {
  const navigation = useNavigation();
  const { login, loading, error } = useLogin();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  const handleLogin = async () => {
    setEmailError(undefined);
    setPasswordError(undefined);

    if (!email.trim()) {
      setEmailError("Veuillez saisir votre email.");
      return;
    }

    if (!password.trim()) {
      setPasswordError("Veuillez saisir votre mot de passe.");
      return;
    }

    console.log("➡️ [Login] Tentative de connexion pour:", email);

    const success = await login(email.trim(), password);

    if (success) {
      console.log("✅ [Login] Connexion réussie, redirection vers Home");
      // @ts-expect-error navigation typing à affiner avec RootStackParamList
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    } else {
      console.log("❌ [Login] Échec de connexion");
    }
  };

  const handleForgotPassword = () => {
    // Navigation vers ForgotPasswordScreen
  };

  return (
    <KeyboardAvoidingView
      style={authStyles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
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
          label="Email"
          placeholder="Entrez votre email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          containerStyle={authStyles.field}
          error={emailError}
        />

        <PasswordInput
          value={password}
          onChangeText={setPassword}
          error={passwordError}
        />

        {error && (
          <AppText variant="muted" style={{ color: "red", marginTop: 8 }}>
            {error}
          </AppText>
        )}

        <Pressable
          style={authStyles.forgotPassword}
          onPress={handleForgotPassword}
        >
          <AppText variant="label" color="#1C2D5A">
            Mot de passe oublié ?
          </AppText>
        </Pressable>

        <AppButton
          title={loading ? "Connexion..." : "Se connecter"}
          onPress={handleLogin}
          disabled={loading}
          style={authStyles.loginButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}