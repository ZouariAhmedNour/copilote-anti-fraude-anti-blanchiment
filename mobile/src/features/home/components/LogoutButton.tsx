import React from "react";
import { Pressable, StyleSheet } from "react-native";


import { colors } from "../../../common/theme/colors";
import { useLogout } from "../hooks/useLogout";
import { Ionicons } from "@expo/vector-icons";

export default function LogoutButton() {
  const { logout } = useLogout();

  return (
    <Pressable onPress={logout} hitSlop={10} style={styles.button}>
      <Ionicons name="log-out-outline" size={24} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 4,
  },
});