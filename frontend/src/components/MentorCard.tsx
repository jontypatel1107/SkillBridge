import React from "react";
import { View, Text, StyleSheet, Pressable, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { Avatar } from "@/components/Avatar";
import type { User } from "@/types";

interface MentorCardProps {
  mentor: User;
  onPress: () => void;
  online?: boolean;
  subtitle?: string;
  style?: ViewStyle;
}

export function MentorCard({ mentor, onPress, online, subtitle, style }: MentorCardProps) {
  const { colors } = useTheme();
  const primarySkill = subtitle ?? (mentor.skills && mentor.skills.length > 0 ? mentor.skills[0] : `@${mentor.username}`);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        getShadow(colors, "sm"),
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.92 : 1,
        },
        style,
      ]}
    >
      <Avatar uri={mentor.avatarUrl} name={mentor.name} size={52} online={online} />

      <View style={styles.nameRow}>
        <Text style={[typography.bodyMedium, { color: colors.text, fontWeight: "600", flexShrink: 1 }]} numberOfLines={1}>
          {mentor.name}
        </Text>
        {mentor.isVerified ? (
          <Feather name="check-circle" size={13} color={colors.primary} />
        ) : null}
      </View>

      <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]} numberOfLines={1}>
        {primarySkill}
      </Text>

      <View style={[styles.ratingPill, { backgroundColor: colors.surfaceMuted }]}>
        {mentor.rating ? (
          <>
            <Feather name="star" size={11} color={colors.warning} />
            <Text style={[typography.small, { color: colors.text }]}>
              {mentor.rating.toFixed(1)}
            </Text>
          </>
        ) : (
          <Text style={[typography.small, { color: colors.primary }]}>New mentor</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 148,
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm + 4,
    alignItems: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: spacing.sm,
    maxWidth: "100%",
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
});
