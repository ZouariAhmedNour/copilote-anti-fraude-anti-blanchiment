import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Plus } from "lucide-react-native";

import { colors } from "../../../common/theme/colors";

export default function NewTransactionButton() {
  const navigation = useNavigation();

  const handlePress = () => {
    // @ts-expect-error à typer avec RootStackParamList une fois l'écran créé
    navigation.navigate("NewTransaction");
  };

  return (
    <Pressable style={styles.fab} onPress={handlePress} hitSlop={10}>
      <Plus color={colors.white} size={28} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    bottom: 32,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
});