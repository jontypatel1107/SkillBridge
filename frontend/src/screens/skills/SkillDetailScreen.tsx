import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { categoryGradients } from "@/theme/gradients";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Button } from "@/components/Button";
import { Avatar } from "@/components/Avatar";
import { CATEGORY_ICONS } from "@/components/SkillCard";
import { useToast } from "@/components/Toast";
import {
  useGetSkillQuery,
  useSavedSkillsQuery,
  useSaveSkillMutation,
  useUnsaveSkillMutation,
} from "@/redux/api/skillsApi";
import { useMentorReviewsQuery } from "@/redux/api/reviewsApi";
import { User } from "@/types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { HomeStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<HomeStackParamList, "SkillDetail">;

export function SkillDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const toast = useToast();
  const { skillId } = route.params;
  const { data: skill, isLoading } = useGetSkillQuery(skillId);
  const { data: savedSkills } = useSavedSkillsQuery();
  const [saveSkill, { isLoading: saving }] = useSaveSkillMutation();
  const [unsaveSkill, { isLoading: unsaving }] = useUnsaveSkillMutation();
  const isSaved = (savedSkills ?? []).some((s) => s._id === skillId);

  const mentor = skill?.mentor && typeof skill.mentor === "object" ? (skill.mentor as User) : null;
  const { data: reviews } = useMentorReviewsQuery(mentor?.id ?? mentor?._id ?? "", {
    skip: !mentor,
  });

  const handleToggleSave = async () => {
    try {
      if (isSaved) {
        await unsaveSkill(skillId).unwrap();
        toast.show("Removed from saved skills", "info");
      } else {
        await saveSkill(skillId).unwrap();
        toast.show("Saved to bookmarks", "success");
      }
    } catch {
      toast.show("Could not update bookmark", "error");
    }
  };

  if (isLoading || !skill) {
    return (
      <View style={styles.flex}>
        <ScreenBackground mood="chat" />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </View>
    );
  }

  const accentColor = categoryGradients[skill.category]?.colors[0] ?? colors.primary;
  const categoryIcon = CATEGORY_ICONS[skill.category] ?? "layers";

  const openChat = () => {
    if (!mentor) return;
    const mentorId = mentor.id ?? mentor._id;
    navigation.getParent()?.navigate("ChatTab", {
      screen: "Conversation",
      params: { userId: mentorId, userName: mentor.name, userAvatar: mentor.avatarUrl },
    });
  };

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="chat" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Summary Header Card */}
          <View
            style={[
              styles.heroCard,
              getShadow(colors, "sm"),
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.heroTopRow}>
              <View style={[styles.categoryBadge, { backgroundColor: accentColor + "14" }]}>
                <Feather name={categoryIcon} size={13} color={accentColor} />
                <Text style={[typography.small, { color: accentColor, textTransform: "capitalize" }]}>
                  {skill.category}
                </Text>
              </View>

              <View style={styles.topRightRow}>
                <View style={[styles.priceBadge, { backgroundColor: colors.primaryMuted }]}>
                  <Text style={[typography.h3, { color: colors.primary }]}>
                    ${skill.hourlyPrice}
                  </Text>
                  <Text style={[typography.caption, { color: colors.primary }]}>/hr</Text>
                </View>

                <Pressable
                  onPress={handleToggleSave}
                  disabled={saving || unsaving}
                  accessibilityRole="button"
                  accessibilityLabel={isSaved ? "Remove bookmark" : "Save skill"}
                  style={({ pressed }) => [
                    styles.bookmarkBtn,
                    {
                      backgroundColor: isSaved ? colors.primaryMuted : colors.surfaceMuted,
                      borderColor: isSaved ? colors.primary : colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Feather
                    name="bookmark"
                    size={17}
                    color={isSaved ? colors.primary : colors.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            <Text style={[typography.h1, { color: colors.text, marginTop: spacing.md }]}>
              {skill.title}
            </Text>

            {mentor ? (
              <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
                <Button
                  label="Message"
                  variant="outline"
                  onPress={openChat}
                  icon={<Feather name="message-circle" size={17} color={colors.primary} />}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Book Session"
                  onPress={() => navigation.navigate("BookSession", { skillId })}
                  icon={<Feather name="calendar" size={17} color="#FFFFFF" />}
                  style={{ flex: 1.2 }}
                />
              </View>
            ) : null}
          </View>

          {/* Mentor Trust Card */}
          {mentor ? (
            <Pressable
              onPress={() =>
                navigation.navigate("MentorDetail", {
                  username: mentor.username,
                  mentor,
                })
              }
              style={({ pressed }) => [
                styles.sectionCard,
                getShadow(colors, "sm"),
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.94 : 1,
                },
              ]}
            >
              <View style={styles.mentorHeader}>
                <Avatar uri={mentor.avatarUrl} name={mentor.name} size={48} />
                <View style={styles.mentorMeta}>
                  <View style={styles.mentorNameRow}>
                    <Text style={[typography.h4, { color: colors.text }]} numberOfLines={1}>
                      {mentor.name}
                    </Text>
                    {mentor.isVerified ? (
                      <Feather name="check-circle" size={14} color={colors.primary} />
                    ) : null}
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    @{mentor.username}
                  </Text>
                </View>

                {mentor.rating ? (
                  <View style={[styles.ratingChip, { backgroundColor: colors.surfaceMuted }]}>
                    <Feather name="star" size={13} color={colors.warning} />
                    <Text style={[typography.caption, { color: colors.text, fontWeight: "700" }]}>
                      {mentor.rating.toFixed(1)}
                    </Text>
                    {mentor.ratingCount ? (
                      <Text style={[typography.tiny, { color: colors.textMuted }]}>
                        ({mentor.ratingCount})
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                <Feather name="chevron-right" size={18} color={colors.textMuted} />
              </View>
            </Pressable>
          ) : null}

          {/* About */}
          <View
            style={[
              styles.sectionCard,
              getShadow(colors, "sm"),
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.sm }]}>
              About this skill
            </Text>
            <Text style={[typography.body, { color: colors.textMuted, lineHeight: 23 }]}>
              {skill.description}
            </Text>

            {skill.tags && skill.tags.length > 0 ? (
              <View style={styles.tagsWrap}>
                {skill.tags.map((tag) => (
                  <View
                    key={tag}
                    style={[styles.tag, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
                  >
                    <Text style={[typography.caption, { color: colors.textMuted }]}>{tag}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          {/* Reviews */}
          <View style={styles.reviewsSection}>
            <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.md }]}>
              {"Reviews" + (reviews ? ` (${reviews.length})` : "")}
            </Text>
            {reviews && reviews.length > 0 ? (
              reviews.slice(0, 5).map((r) => (
                <View
                  key={r._id}
                  style={[
                    styles.reviewCard,
                    getShadow(colors, "sm"),
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.reviewHeader}>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Feather
                          key={s}
                          name="star"
                          size={14}
                          color={s <= r.rating ? colors.warning : colors.border}
                          style={{ marginRight: 2 }}
                        />
                      ))}
                    </View>
                    <Text style={[typography.tiny, { color: colors.textMuted }]}>
                      {new Date(r.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  {r.comment ? (
                    <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: spacing.sm }]}>
                      {r.comment}
                    </Text>
                  ) : null}
                </View>
              ))
            ) : (
              <View style={[styles.emptyReviews, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
                  No reviews yet. Be the first to book this skill.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  priceBadge: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  topRightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  bookmarkBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  actionsRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sectionCard: {
    marginTop: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  mentorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  mentorMeta: {
    flex: 1,
  },
  mentorNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  ratingChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    marginTop: spacing.md,
  },
  tag: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  reviewsSection: {
    marginTop: spacing.lg,
  },
  reviewCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  starsRow: {
    flexDirection: "row",
  },
  emptyReviews: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: "center",
  },
});
