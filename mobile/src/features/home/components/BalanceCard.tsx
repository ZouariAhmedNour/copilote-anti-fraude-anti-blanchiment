import React from "react";
import { StyleSheet, View } from "react-native";

import AppText from "../../../common/components/AppText";
import { colors } from "../../../common/theme/colors";
import { spacing } from "../../../common/theme/spacing";

interface BalanceCardProps {
  accountNumber?: string;
  balance?: number;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("fr-TN", {
    style: "currency",
    currency: "TND",
  }).format(value);
}

export default function BalanceCard({ accountNumber, balance }: BalanceCardProps) {
  return (
    <View style={styles.card}>
      <AppText variant="label" color={colors.white}>
        Solde disponible
      </AppText>

      <AppText variant="title" color={colors.white} style={styles.balance}>
        {balance !== undefined ? formatCurrency(balance) : "—"}
      </AppText>

      {accountNumber && (
        <AppText variant="muted" color={colors.white}>
          N° {accountNumber}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    borderRadius: 18,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  balance: {
    marginVertical: spacing.sm,
    fontSize: 32,
  },
});