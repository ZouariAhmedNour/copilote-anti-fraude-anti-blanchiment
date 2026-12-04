import React from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
} from "react-native";

import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

type AppTextVariant =
  | "title"
  | "screenTitle"
  | "sectionTitle"
  | "label"
  | "body"
  | "button"
  | "muted";

interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  color?: string;
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export default function AppText({
  variant = "body",
  color,
  children,
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      style={[
        styles.base,
        typography[variant === "muted" ? "body" : variant],
        variant === "muted" && styles.muted,
        color ? { color } : undefined,
        style,
      ]}
      {...props}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    color: colors.text,
  },

  muted: {
    color: colors.muted,
  },
});