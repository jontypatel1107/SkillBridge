import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";

interface EmptyStateProps {
  icon?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

const EMOJI_TO_FEATHER: Record<string, keyof typeof Feather.glyphMap> = {
  "💬": "message-circle",
  "📅": "calendar",
  "🔍": "search",
  "🗺️": "map",
  "🏆": "award",
  "🔔": "bell",
  "📦": "layers",
  "⭐": "star",
};

export const EmptyState = React.memo(function EmptyState({
  icon,
  title,
  subtitle,
  action,
}: EmptyStateProps) {
  const { colors } = useTheme();
  const featherName: keyof typeof Feather.glyphMap | null = icon
    ? EMOJI_TO_FEATHER[icon] ??
      (icon in Feather.glyphMap ? (icon as keyof typeof Feather.glyphMap) : null)
    : null;

  return (
    <View style={styles.container} accessibilityRole="none">
      {featherName ? (
        <View style={[styles.iconWrap, { backgroundColor: colors.primaryMuted, borderColor: colors.border }]}>
          <Feather name={featherName} size={26} color={colors.primary} />
        </View>
      ) : icon ? (
        <Text style={styles.icon}>{icon}</Text>
      ) : null}
      <Text style={[typography.h4, { color: colors.text, textAlign: "center" }]}>
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={[
            typography.bodySmall,
            { color: colors.textMuted, textAlign: "center", marginTop: spacing.xs, maxWidth: 280 },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: spacing.lg }}>{action}</View> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  icon: {
    fontSize: 40,
    marginBottom: spacing.md,
  },
});
