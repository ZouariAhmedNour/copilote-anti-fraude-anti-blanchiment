import React from "react";
import { StyleSheet, View } from "react-native";

import AppText from "../../../common/components/AppText";
import { colors } from "../../../common/theme/colors";
import { spacing } from "../../../common/theme/spacing";

interface WelcomeHeaderProps {
  firstName?: string;
  lastName?: string;
}

export default function WelcomeHeader({ firstName, lastName }: WelcomeHeaderProps) {
  return (
    <View style={styles.container}>
      <AppText variant="body" color={colors.muted}>
        Bienvenue
      </AppText>
      <AppText variant="title" style={styles.name}>
        {firstName ?? ""} {lastName ?? ""}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.xl,
  },
  name: {
    marginTop: spacing.xs,
  },
});