import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { categoryGradients } from "@/theme/gradients";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Button } from "@/components/Button";
import { Avatar } from "@/components/Avatar";
import { Divider } from "@/components/Divider";
import { useGetSkillQuery } from "@/redux/api/skillsApi";
import { useMentorReviewsQuery } from "@/redux/api/reviewsApi";
import { User } from "@/types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { HomeStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<HomeStackParamList, "SkillDetail">;

export function SkillDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const { skillId } = route.params;
  const { data: skill, isLoading } = useGetSkillQuery(skillId);
  const mentor = skill?.mentor && typeof skill.mentor === "object" ? (skill.mentor as User) : null;
  const { data: reviews } = useMentorReviewsQuery(mentor?.id ?? mentor?._id ?? "", {
    skip: !mentor,
  });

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

  const grad = categoryGradients[skill.category] ?? categoryGradients.development;
  const priceLabel = "$" + skill.hourlyPrice + "/hr";

  const openChat = () => {
    if (!mentor) return;
    const mentorId = mentor.id ?? mentor._id;
    navigation.getParent()?.navigate("ChatTab", {
      screen: "Conversation",
      params: { userId: mentorId, userName: mentor.name },
    });
  };

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="chat" />
      <Animated.View entering={FadeIn.duration(400)} style={styles.flex}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={[styles.topBar, { backgroundColor: colors.background }]}>
            <Pressable onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
              <Feather name="chevron-left" size={24} color={colors.text} />
            </Pressable>
            <Text style={[styles.pageTitle, { color: colors.text }]}>Skill Details</Text>
          </View>

          <LinearGradient
            colors={grad.colors as any}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroContent}>
              <View style={styles.heroTopRow}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>{skill.category}</Text>
                </View>
                <View style={styles.priceBadge}>
                  <Text style={styles.priceText}>{priceLabel.split("/")[0]}</Text>
                  <Text style={styles.priceUnit}>/hr</Text>
                </View>
              </View>
              <Text style={styles.heroTitle}>{skill.title}</Text>
            </View>
          </LinearGradient>

          {mentor ? (
            <View>
              <View style={styles.section}>
                <View style={[styles.mentorCard, getShadow(colors, "md"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.bookingPanel}>
                    <Pressable
                      onPress={openChat}
                      style={({ pressed }) => [
                        styles.bookingButton,
                        styles.darkButton,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderColor: colors.border,
                          opacity: pressed ? 0.9 : 1,
                        },
                      ]}
                    >
                      <Feather name="message-circle" size={18} color={colors.text} />
                      <Text style={[styles.bookingButtonText, { color: colors.text }]}>Message</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => navigation.navigate("BookSession", { skillId })}
                      style={({ pressed }) => [
                        styles.bookingButton,
                        styles.primaryButton,
                        { backgroundColor: colors.primary, opacity: pressed ? 0.92 : 1 },
                      ]}
                    >
                      <Feather name="calendar" size={18} color="#FFFFFF" />
                      <Text style={[styles.bookingButtonText, { color: "#FFFFFF" }]}>Book Session</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          ) : null}

          <View>
            <View style={styles.section}>
              <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.md }]}>About this skill</Text>
              <Text style={[typography.body, { color: colors.textMuted, lineHeight: 24 }]}>{skill.description}</Text>
            </View>
          </View>

          {skill.tags && skill.tags.length > 0 ? (
            <View>
              <View style={styles.section}>
                <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.md }]}>Topics covered</Text>
                <View style={styles.tagsContainer}>
                  {skill.tags.map((tag) => (
                    <View key={tag} style={[styles.tag, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          ) : null}

          <View>
            <View style={styles.section}>
              <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.md }]}>{"Reviews " + (reviews ? "(" + reviews.length + ")" : "")}</Text>
              {reviews && reviews.length > 0 ? (
                reviews.slice(0, 5).map((r) => (
                  <View key={r._id} style={[styles.reviewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.reviewHeader}>
                      <View style={styles.starsRow}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Feather key={s} name="star" size={14} color={s <= r.rating ? colors.warning : colors.border} style={{ marginRight: 2 }} />
                        ))}
                      </View>
                      <Text style={[typography.tiny, { color: colors.textMuted }]}>{new Date(r.createdAt).toLocaleDateString()}</Text>
                    </View>
                    {r.comment ? (
                      <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: spacing.sm }]}>{r.comment}</Text>
                    ) : null}
                  </View>
                ))
              ) : (
                <Text style={[typography.body, { color: colors.textMuted }]}>No reviews yet. Be the first to book this skill.</Text>
              )}
            </View>
          </View>

          <View style={{ height: 80 }} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function StatItem({ icon, value, label, colors }: { icon: string; value: string; label: string; colors: any }) {
  return (
    <View style={styles.statItem}>
      <Feather name={icon as any} size={16} color={colors.primary} />
      <Text style={[typography.bodyMedium, { color: colors.text, marginTop: 4 }]}>{value}</Text>
      <Text style={[typography.tiny, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scrollContent: { paddingBottom: spacing.xxl },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: {
    ...typography.h3,
    marginLeft: spacing.md,
  },

  hero: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radii.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  heroContent: {},
  priceBadge: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  categoryBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  categoryText: {
    ...typography.small,
    color: "#FFFFFF",
    letterSpacing: 0.8,
    fontWeight: "700",
  },
  priceText: {
    ...typography.h2,
    color: "#FFFFFF",
    fontWeight: "800",
    letterSpacing: -1,
  },
  priceUnit: {
    ...typography.body,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "600",
  },
  heroTitle: {
    ...typography.h1,
    color: "#FFFFFF",
    maxWidth: 300,
    lineHeight: 54,
  },

  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },

  mentorCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  bookingPanel: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  bookingButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  darkButton: {
    borderWidth: 1,
  },
  primaryButton: {
    elevation: 3,
  },
  bookingButtonText: {
    ...typography.bodyMedium,
    fontWeight: "600",
  },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
  },

  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  tag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    borderWidth: 1,
  },

  reviewCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  starsRow: {
    flexDirection: "row",
  },
});
