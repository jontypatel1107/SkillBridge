import React, { useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  Pressable,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { categoryGradients } from "@/theme/gradients";
import { useSearchSkillsQuery } from "@/redux/api/skillsApi";
import { useRecommendedMentorsQuery, useSuggestedSkillsQuery } from "@/redux/api/aiApi";
import { useMyNotificationsQuery } from "@/redux/api/notificationsApi";
import { useAppSelector } from "@/hooks/redux";
import { usePresence } from "@/hooks/usePresence";
import { SkillCategory } from "@/types";
import { Avatar } from "@/components/Avatar";
import { Badge } from "@/components/Badge";
import { MentorCard } from "@/components/MentorCard";
import { SkillCard } from "@/components/SkillCard";
import { SectionHeader } from "@/components/SectionHeader";
import { SkeletonCard, SkeletonMentorCard } from "@/components/Skeleton";
import { ScreenBackground } from "@/components/ScreenBackground";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { HomeStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<HomeStackParamList, "HomeFeed">;

const CATEGORIES: { label: string; icon: keyof typeof Feather.glyphMap; key: SkillCategory }[] = [
  { label: "Coding", icon: "code", key: "development" },
  { label: "Design", icon: "pen-tool", key: "design" },
  { label: "Music", icon: "music", key: "music" },
  { label: "Fitness", icon: "activity", key: "fitness" },
  { label: "AI / ML", icon: "cpu", key: "ai" },
  { label: "Languages", icon: "globe", key: "languages" },
  { label: "Business", icon: "briefcase", key: "business" },
  { label: "Photo", icon: "camera", key: "photography" },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function HomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAppSelector((s) => s.auth.user);
  const { isOnline } = usePresence();

  const { data, isLoading, isFetching, refetch } = useSearchSkillsQuery({ sort: "newest" });
  const { data: recommended, isLoading: mentorsLoading } = useRecommendedMentorsQuery();
  const { data: suggested, isLoading: suggestionsLoading } = useSuggestedSkillsQuery();
  const { data: notifData, refetch: refetchNotifs } = useMyNotificationsQuery(undefined, {
    pollingInterval: 30000,
  });
  const unreadNotifs = notifData?.unreadCount ?? 0;

  const skills = useMemo(() => data?.skills ?? [], [data]);

  const mentors = useMemo(() => {
    const currentUserId = user?.id ?? user?._id;
    return (recommended ?? []).filter((mentor) => (mentor.id ?? mentor._id) !== currentUserId);
  }, [recommended, user]);
  const suggestedSkills = useMemo(() => suggested ?? [], [suggested]);

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="home" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={() => {
                refetch();
                refetchNotifs();
              }}
            />
          }
        >
          {/* Top App Bar */}
          <View
            style={[
              styles.header,
              {
                paddingTop: Math.max(insets.top, spacing.md) + spacing.sm,
                backgroundColor: colors.surface,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <View style={styles.topRow}>
              <View style={styles.greetingWrap}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {getGreeting()}
                </Text>
                <Text style={[typography.h2, { color: colors.text, marginTop: 2 }]} numberOfLines={1}>
                  {user?.name?.split(" ")[0] ?? "Welcome"}
                </Text>
              </View>

              <View style={styles.headerActions}>
                <Pressable
                  onPress={() =>
                    navigation.getParent()?.navigate("ProfileTab", {
                      screen: "Notifications",
                      initial: false,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  style={({ pressed }) => [
                    styles.iconBtn,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Feather name="bell" size={18} color={colors.text} />
                  {unreadNotifs > 0 ? (
                    <Badge count={unreadNotifs} style={styles.bellBadge} />
                  ) : null}
                </Pressable>

                <Pressable
                  onPress={() => navigation.getParent()?.navigate("ProfileTab")}
                  accessibilityRole="button"
                  accessibilityLabel="Open your profile"
                  style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
                >
                  <Avatar uri={user?.avatarUrl} name={user?.name ?? "U"} size={40} />
                </Pressable>
              </View>
            </View>

            {/* Quick Search */}
            <Pressable
              onPress={() => navigation.getParent()?.navigate("ExploreTab")}
              style={({ pressed }) => [
                styles.searchTrigger,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Search skills and mentors"
            >
              <Feather name="search" size={17} color={colors.textMuted} />
              <Text style={[typography.body, { color: colors.textMuted, flex: 1 }]}>
                Search skills, mentors, or topics...
              </Text>
              <View style={[styles.searchBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Feather name="sliders" size={13} color={colors.primary} />
              </View>
            </Pressable>
          </View>

          {/* Categories */}
          <View style={styles.sectionBlock}>
            <SectionHeader
              style={styles.sectionHeader}
              title="Browse categories"
              action="See all"
              onAction={() => navigation.getParent()?.navigate("ExploreTab")}
            />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={CATEGORIES}
              keyExtractor={(c) => c.key}
              contentContainerStyle={styles.horizontalList}
              renderItem={({ item }) => {
                const accent = categoryGradients[item.key]?.colors[0] ?? colors.primary;
                return (
                  <Pressable
                    onPress={() =>
                      navigation.getParent()?.navigate("ExploreTab", {
                        screen: "Explore",
                        params: { category: item.key },
                      })
                    }
                    style={({ pressed }) => [
                      styles.categoryItem,
                      getShadow(colors, "sm"),
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View style={[styles.categoryIcon, { backgroundColor: accent + "14" }]}>
                      <Feather name={item.icon} size={18} color={accent} />
                    </View>
                    <Text style={[typography.caption, { color: colors.text, fontWeight: "500" }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </View>

          {/* Learning Roadmap Callout */}
          <Pressable
            onPress={() =>
              navigation.getParent()?.navigate("ProfileTab", {
                screen: "Roadmaps",
                initial: false,
              })
            }
            style={({ pressed }) => [{ opacity: pressed ? 0.94 : 1 }]}
          >
            <View
              style={[
                styles.roadmapCard,
                getShadow(colors, "sm"),
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={[styles.roadmapIconBox, { backgroundColor: colors.primaryMuted }]}>
                <Feather name="map" size={20} color={colors.primary} />
              </View>
              <View style={styles.roadmapText}>
                <Text style={[typography.h4, { color: colors.text }]}>
                  Build a learning roadmap
                </Text>
                <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: 2 }]} numberOfLines={2}>
                  Get a structured weekly study plan tailored to your goals.
                </Text>
              </View>
              <View style={[styles.roadmapArrow, { backgroundColor: colors.primary }]}>
                <Feather name="arrow-right" size={16} color="#FFFFFF" />
              </View>
            </View>
          </Pressable>

          {/* Recommended Mentors */}
          {mentorsLoading ? (
            <View style={styles.sectionBlock}>
              <SectionHeader style={styles.sectionHeader} title="Recommended mentors" />
              <View style={styles.skeletonRow}>
                <SkeletonMentorCard />
                <SkeletonMentorCard />
              </View>
            </View>
          ) : mentors.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader
                style={styles.sectionHeader}
                title="Recommended mentors"
                action="Explore"
                onAction={() => navigation.getParent()?.navigate("ExploreTab")}
              />
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={mentors}
                keyExtractor={(m) => m.id ?? m._id ?? m.username}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => {
                  const mId = item.id ?? item._id;
                  return (
                    <MentorCard
                      mentor={item}
                      online={mId ? isOnline(mId) : undefined}
                      onPress={() =>
                        navigation.navigate("MentorDetail", {
                          username: item.username,
                          mentor: item,
                        })
                      }
                    />
                  );
                }}
              />
            </View>
          ) : null}

          {/* Trending Skills */}
          <View style={styles.sectionBlock}>
            <SectionHeader
              style={styles.sectionHeader}
              title="Trending skills"
              action="See all"
              onAction={() => navigation.getParent()?.navigate("ExploreTab")}
            />
            {isLoading ? (
              <View style={styles.cardStack}>
                <SkeletonCard />
                <SkeletonCard />
              </View>
            ) : skills.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Feather name="layers" size={32} color={colors.textMuted} />
                <Text style={[typography.bodyMedium, { color: colors.textMuted, marginTop: spacing.sm }]}>
                  No listings yet — be the first to teach something.
                </Text>
              </View>
            ) : (
              <View style={styles.cardStack}>
                {skills.slice(0, 5).map((skill) => (
                  <SkillCard
                    key={skill._id}
                    skill={skill}
                    onPress={() => navigation.navigate("SkillDetail", { skillId: skill._id })}
                  />
                ))}
              </View>
            )}
          </View>

          {/* Suggested for You */}
          {suggestionsLoading ? (
            <View style={styles.sectionBlock}>
              <SectionHeader style={styles.sectionHeader} title="Suggested for you" />
              <View style={styles.cardStack}>
                <SkeletonCard />
              </View>
            </View>
          ) : suggestedSkills.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader style={styles.sectionHeader} title="Suggested for you" />
              <View style={styles.cardStack}>
                {suggestedSkills.slice(0, 3).map((skill) => (
                  <SkillCard
                    key={skill._id}
                    skill={skill}
                    onPress={() => navigation.navigate("SkillDetail", { skillId: skill._id })}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greetingWrap: {
    flex: 1,
    paddingRight: spacing.md,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  bellBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    transform: [{ scale: 0.85 }],
  },
  searchTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    marginTop: spacing.md,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs + 2,
  },
  searchBadge: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionBlock: {
    marginTop: spacing.lg,
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm + 4,
  },
  horizontalList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm + 4,
  },
  categoryItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    minWidth: 84,
    borderWidth: 1,
    gap: spacing.xs + 2,
  },
  categoryIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  roadmapCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  roadmapIconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  roadmapText: {
    flex: 1,
  },
  roadmapArrow: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  skeletonRow: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  cardStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm + 4,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
});
