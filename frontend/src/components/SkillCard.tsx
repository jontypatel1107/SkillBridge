import React, { useCallback } from "react";
import { View, Text, StyleSheet, Pressable, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeProvider";
import { radii, spacing, typography } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { categoryGradients } from "@/theme/gradients";
import { Avatar } from "@/components/Avatar";
import { hapticLight } from "@/utils/haptics";
import type { Skill, SkillCategory, User } from "@/types";

interface SkillCardProps {
  skill?: Skill;
  title?: string;
  category?: SkillCategory;
  price?: number;
  description?: string;
  mentorName?: string;
  mentor?: User | null;
  onPress?: () => void;
  style?: ViewStyle;
}

export const CATEGORY_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  development: "code",
  ai: "cpu",
  design: "pen-tool",
  music: "music",
  fitness: "activity",
  business: "briefcase",
  photography: "camera",
  cooking: "coffee",
  languages: "globe",
};

export const SkillCard = React.memo(function SkillCard({
  skill,
  title: titleProp,
  category: categoryProp,
  price: priceProp,
  description: descriptionProp,
  mentorName: mentorNameProp,
  mentor: mentorProp,
  onPress,
  style,
}: SkillCardProps) {
  const { colors } = useTheme();

  const resolvedTitle = skill?.title ?? titleProp ?? "";
  const resolvedCategory = skill?.category ?? categoryProp ?? "development";
  const resolvedPrice = skill?.hourlyPrice ?? priceProp ?? 0;
  const resolvedDescription = skill?.description ?? descriptionProp;
  const resolvedMentor =
    mentorProp ??
    (skill && typeof skill.mentor === "object" ? (skill.mentor as User) : null);
  const resolvedMentorName = resolvedMentor?.name ?? mentorNameProp;

  const accentColor =
    categoryGradients[resolvedCategory]?.colors[0] ?? colors.primary;
  const iconName = CATEGORY_ICONS[resolvedCategory] ?? "layers";

  const handlePress = useCallback(() => {
    hapticLight();
    onPress?.();
  }, [onPress]);

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        getShadow(colors, "sm"),
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.94 : 1,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${resolvedTitle}, ${resolvedCategory}, $${resolvedPrice} per hour${
        resolvedMentorName ? `, by ${resolvedMentorName}` : ""
      }`}
    >
      <View style={styles.topRow}>
        <View style={[styles.categoryBadge, { backgroundColor: accentColor + "14" }]}>
          <Feather name={iconName} size={12} color={accentColor} />
          <Text style={[typography.small, { color: accentColor, textTransform: "capitalize" }]}>
            {resolvedCategory}
          </Text>
        </View>

        <View style={[styles.priceTag, { backgroundColor: colors.primaryMuted }]}>
          <Text style={[typography.caption, { color: colors.primary, fontWeight: "700" }]}>
            ${resolvedPrice}
          </Text>
          <Text style={[typography.tiny, { color: colors.primary }]}>/hr</Text>
        </View>
      </View>

      <Text style={[typography.h4, { color: colors.text, marginTop: spacing.sm }]} numberOfLines={2}>
        {resolvedTitle}
      </Text>

      {resolvedDescription ? (
        <Text
          style={[typography.bodySmall, { color: colors.textMuted, marginTop: 4 }]}
          numberOfLines={2}
        >
          {resolvedDescription}
        </Text>
      ) : null}

      {resolvedMentor || resolvedMentorName ? (
        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <View style={styles.mentorInfo}>
            <Avatar
              uri={resolvedMentor?.avatarUrl}
              name={resolvedMentorName ?? "M"}
              size={28}
            />
            <Text style={[typography.caption, { color: colors.text, fontWeight: "500" }]} numberOfLines={1}>
              {resolvedMentorName}
            </Text>
            {resolvedMentor?.isVerified ? (
              <Feather name="check-circle" size={12} color={colors.primary} />
            ) : null}
          </View>

          {resolvedMentor?.rating ? (
            <View style={styles.ratingRow}>
              <Feather name="star" size={12} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.text, fontWeight: "600" }]}>
                {resolvedMentor.rating.toFixed(1)}
              </Text>
              {resolvedMentor.ratingCount ? (
                <Text style={[typography.tiny, { color: colors.textMuted }]}>
                  ({resolvedMentor.ratingCount})
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  priceTag: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  mentorInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
    marginRight: spacing.sm,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
