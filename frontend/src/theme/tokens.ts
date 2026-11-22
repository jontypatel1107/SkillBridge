export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryMuted: string;
  accent: string;
  accentMuted: string;
  plum: string;
  cyan: string;
  success: string;
  danger: string;
  warning: string;
  card: string;
  overlay: string;
}

export const colors: { light: ThemeColors; dark: ThemeColors } = {
  light: {
    background: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceMuted: "#F1F5F9",
    text: "#0F172A",
    textMuted: "#64748B",
    border: "#E2E8F0",
    primary: "#2563EB",
    primaryMuted: "#EFF6FF",
    accent: "#0284C7",
    accentMuted: "#E0F2FE",
    plum: "#4F46E5",
    cyan: "#0EA5E9",
    success: "#10B981",
    danger: "#EF4444",
    warning: "#F59E0B",
    card: "#FFFFFF",
    overlay: "rgba(15, 23, 42, 0.45)",
  },
  dark: {
    background: "#0B0F17",
    surface: "#111827",
    surfaceMuted: "#1E293B",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    border: "#1E293B",
    primary: "#3B82F6",
    primaryMuted: "#1E3A8A",
    accent: "#38BDF8",
    accentMuted: "#0C4A6E",
    plum: "#6366F1",
    cyan: "#38BDF8",
    success: "#34D399",
    danger: "#F87171",
    warning: "#FBBF24",
    card: "#111827",
    overlay: "rgba(0, 0, 0, 0.75)",
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  section: 60,
  screen: 80,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const typography = {
  h1: { fontFamily: "Inter_700Bold", fontSize: 28, letterSpacing: -0.6, lineHeight: 34 },
  h2: { fontFamily: "Inter_700Bold", fontSize: 22, letterSpacing: -0.4, lineHeight: 28 },
  h3: { fontFamily: "Inter_600SemiBold", fontSize: 18, letterSpacing: -0.2, lineHeight: 24 },
  h4: { fontFamily: "Inter_600SemiBold", fontSize: 16, letterSpacing: -0.1, lineHeight: 22 },
  body: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: "Inter_500Medium", fontSize: 15, lineHeight: 22 },
  bodySmall: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: "Inter_500Medium", fontSize: 12, lineHeight: 16 },
  small: { fontFamily: "Inter_600SemiBold", fontSize: 11, lineHeight: 14 },
  tiny: { fontFamily: "Inter_600SemiBold", fontSize: 10, lineHeight: 13 },
};

export type ThemeMode = "light" | "dark";
