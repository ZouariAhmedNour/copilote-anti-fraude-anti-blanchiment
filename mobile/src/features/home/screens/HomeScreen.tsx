import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import AppText from "../../../common/components/AppText";
import { colors } from "../../../common/theme/colors";
import { spacing } from "../../../common/theme/spacing";

import WelcomeHeader from "../components/WelcomeHeader";
import BalanceCard from "../components/BalanceCard";
import NewTransactionButton from "../components/NewTransactionButton";
import LogoutButton from "../components/LogoutButton";
import { useHomeData } from "../hooks/useHomeData";

export default function HomeScreen() {
  const { client, account, loading, error, refetch } = useHomeData();

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refetch} />
        }
      >
        <View style={styles.topBar}>
          <WelcomeHeader firstName={client?.firstName} lastName={client?.lastName} />
          <LogoutButton />
        </View>

        {error && (
          <AppText variant="muted" style={{ color: colors.danger, marginBottom: spacing.lg }}>
            {error}
          </AppText>
        )}

        <BalanceCard accountNumber={account?.accountNumber} balance={account?.balance} />
      </ScrollView>

      <NewTransactionButton />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxxl,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
});