import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "@/theme/ThemeProvider";

type Mood = "home" | "explore" | "profile" | "auth" | "chat";

interface ScreenBackgroundProps {
  mood?: Mood;
  style?: ViewStyle;
}

export function ScreenBackground({ style }: ScreenBackgroundProps) {
  const { colors } = useTheme();

  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <LinearGradient
        colors={[
          colors.primary + "0A",
          colors.primaryMuted + "30",
          colors.background,
        ]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.35 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
