import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";

type Mood = "home" | "explore" | "profile" | "auth" | "chat";

interface ScreenBackgroundProps {
  mood?: Mood;
  style?: ViewStyle;
}

export function ScreenBackground({ style }: ScreenBackgroundProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, style]}
      pointerEvents="none"
    />
  );
}
