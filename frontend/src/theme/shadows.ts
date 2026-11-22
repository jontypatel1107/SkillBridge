import { ViewStyle } from "react-native";
import { ThemeColors } from "./tokens";

export type ShadowPreset = "none" | "sm" | "md" | "lg" | "xl" | "card" | "button" | "float";

export function getShadow(colors: ThemeColors, preset: ShadowPreset): ViewStyle {
  const isDark = colors.background === "#0B0F17";

  if (preset === "none") return {};

  const shadows: Record<ShadowPreset, ViewStyle> = {
    none: {},
    sm: {
      shadowColor: isDark ? "#000000" : "#0F172A",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: isDark ? 0.35 : 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    md: {
      shadowColor: isDark ? "#000000" : "#0F172A",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.45 : 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    lg: {
      shadowColor: isDark ? "#000000" : "#0F172A",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.55 : 0.08,
      shadowRadius: 16,
      elevation: 4,
    },
    xl: {
      shadowColor: isDark ? "#000000" : "#0F172A",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: isDark ? 0.65 : 0.12,
      shadowRadius: 24,
      elevation: 8,
    },
    card: {
      shadowColor: isDark ? "#000000" : "#0F172A",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.35 : 0.04,
      shadowRadius: 8,
      elevation: 2,
    },
    button: {
      shadowColor: isDark ? "#000000" : "#2563EB",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.4 : 0.25,
      shadowRadius: 10,
      elevation: 3,
    },
    float: {
      shadowColor: isDark ? "#1E3A8A" : "#1E40AF",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.3 : 0.12,
      shadowRadius: 18,
      elevation: 6,
    },
  };

  return shadows[preset];
}
