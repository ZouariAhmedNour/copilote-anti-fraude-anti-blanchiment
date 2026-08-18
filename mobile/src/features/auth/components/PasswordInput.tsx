import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import AppText from "../../../common/components/AppText";
import { colors } from "../../../common/theme/colors";
import { spacing } from "../../../common/theme/spacing";

interface PasswordInputProps {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
}

export default function PasswordInput({
  label = "Mot de passe",
  value,
  onChangeText,
  error,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View>
      <AppText
        variant="label"
        style={styles.label}
      >
        {label}
      </AppText>

      <View
        style={[
          styles.container,
          error && styles.errorBorder,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          placeholder="Entrez votre mot de passe"
          placeholderTextColor={colors.mutedLight}
          autoCapitalize="none"
          style={styles.input}
        />

        <Pressable
          onPress={() => setVisible((value) => !value)}
          hitSlop={10}
        >
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={22}
            color={colors.muted}
          />
        </Pressable>
      </View>

      {error && (
        <AppText
          variant="muted"
          style={styles.error}
        >
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: spacing.sm,
  },

  container: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",

    backgroundColor: colors.inputBackground,

    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,

    paddingHorizontal: spacing.lg,
  },

  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    marginRight: spacing.sm,
  },

  errorBorder: {
    borderColor: colors.danger,
  },

  error: {
    color: colors.danger,
    fontSize: 12,
    marginTop: spacing.xs,
  },
});