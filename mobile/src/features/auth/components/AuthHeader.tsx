import React from "react";
import { StyleSheet, View } from "react-native";

import AppText from "../../../common/components/AppText";
import { colors } from "../../../common/theme/colors";
import { spacing } from "../../../common/theme/spacing";

interface AuthHeaderProps {
  title: string;
  subtitle?: string;
}

export default function AuthHeader({
  title,
  subtitle,
}: AuthHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.logo}>
        <AppText
          variant="sectionTitle"
          color={colors.white}
        >
          TG
        </AppText>
      </View>

      <AppText
        variant="title"
        style={styles.title}
      >
        {title}
      </AppText>

      {subtitle && (
        <AppText
          variant="body"
          color={colors.muted}
          style={styles.subtitle}
        >
          {subtitle}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },

  logo: {
    width: 64,
    height: 64,
    borderRadius: 18,

    backgroundColor: colors.primary,

    alignItems: "center",
    justifyContent: "center",

    marginBottom: spacing.xl,
  },

  title: {
    textAlign: "center",
    marginBottom: spacing.sm,
  },

  subtitle: {
    textAlign: "center",
  },
});