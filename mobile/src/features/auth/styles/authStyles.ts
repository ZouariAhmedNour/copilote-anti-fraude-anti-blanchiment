import { StyleSheet } from "react-native";

import { colors } from "../../../common/theme/colors";
import { spacing } from "../../../common/theme/spacing";

export const authStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },

  header: {
    marginBottom: spacing.xxxl,
  },

  form: {
    width: "100%",
  },

  field: {
    marginBottom: spacing.xl,
  },

  forgotPassword: {
    alignSelf: "flex-end",
    marginTop: -spacing.sm,
    marginBottom: spacing.xxl,
  },

  loginButton: {
    marginTop: spacing.sm,
  },

  footer: {
    alignItems: "center",
    marginTop: spacing.xxl,
  },
});