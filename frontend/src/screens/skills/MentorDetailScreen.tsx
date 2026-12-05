import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { Avatar } from "@/components/Avatar";
import { Chip } from "@/components/Chip";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonCard } from "@/components/Skeleton";
import { SkillCard } from "@/components/SkillCard";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useAppSelector } from "@/hooks/redux";
import {
  useGetPublicProfileQuery,
  useFollowUserMutation,
  useUnfollowUserMutation,
} from "@/redux/api/userApi";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { HomeStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<HomeStackParamList, "MentorDetail">;

export function MentorDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const currentUser = useAppSelector((s) => s.auth.user);
  const { username, mentor: initialMentor } = route.params;
  const { data, isLoading } = useGetPublicProfileQuery(username);
  const [followUser, { isLoading: followingLoading }] = useFollowUserMutation();
  const [unfollowUser, { isLoading: unfollowingLoading }] = useUnfollowUserMutation();

  const mentor = data?.user ?? initialMentor;
  const listings = data?.listings ?? [];
  const mentorId = mentor.id ?? mentor._id ?? "";
  const viewerId = currentUser?.id ?? currentUser?._id ?? "";
  const isSelf = !!viewerId && viewerId === mentorId;
  const isFollowing = !!mentor.isFollowing;

  const openChat = () => {
    navigation.getParent()?.navigate("ChatTab", {
      screen: "Conversation",
      params: { userId: mentorId, userName: mentor.name, userAvatar: mentor.avatarUrl },
    });
  };

  const handleToggleFollow = () => {
    if (!mentorId || isSelf) return;
    if (isFollowing) {
      unfollowUser({ id: mentorId, username: mentor.username });
    } else {
      followUser({ id: mentorId, username: mentor.username });
    }
  };

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="explore" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Clean Top Bar */}
          <View
            style={[
              styles.topBar,
              {
                paddingTop: Math.max(insets.top, spacing.md) + spacing.xs,
                backgroundColor: colors.surface,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={() => navigation.goBack()}
              style={[styles.backButton, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
            >
              <Feather name="chevron-left" size={22} color={colors.text} />
            </Pressable>
            <Text style={[typography.h4, { color: colors.text }]}>Mentor Profile</Text>
            <View style={{ width: 38 }} />
          </View>

          {/* Profile Card */}
          <View
            style={[
              styles.profileCard,
              getShadow(colors, "sm"),
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.identityRow}>
              <Avatar uri={mentor.avatarUrl} name={mentor.name} size={72} />
              <View style={styles.identityInfo}>
                <View style={styles.nameRow}>
                  <Text style={[typography.h2, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
                    {mentor.name}
                  </Text>
                  {mentor.isVerified ? (
                    <Feather name="check-circle" size={16} color={colors.primary} />
                  ) : null}
                </View>
                <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: 2 }]}>
                  @{mentor.username}
                </Text>
                <View style={[styles.roleBadge, { backgroundColor: colors.primaryMuted }]}>
                  <Feather name="award" size={12} color={colors.primary} />
                  <Text style={[typography.small, { color: colors.primary }]}>Mentor</Text>
                </View>
              </View>
            </View>

            <View style={[styles.infoRow, { borderTopColor: colors.border, borderBottomColor: colors.border }]}>
              <View style={styles.infoBlock}>
                <View style={styles.statValueRow}>
                  <Feather name="star" size={15} color={colors.warning} />
                  <Text style={[typography.h4, { color: colors.text }]}>
                    {mentor.rating ? mentor.rating.toFixed(1) : "—"}
                  </Text>
                </View>
                <Text style={[typography.caption, { color: colors.textMuted }]}>Rating</Text>
              </View>
              <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />
              <View style={styles.infoBlock}>
                <View style={styles.statValueRow}>
                  <Feather name="zap" size={15} color={colors.primary} />
                  <Text style={[typography.h4, { color: colors.text }]}>
                    {mentor.level ?? 1}
                  </Text>
                </View>
                <Text style={[typography.caption, { color: colors.textMuted }]}>Level</Text>
              </View>
              <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />
              <View style={styles.infoBlock}>
                <View style={styles.statValueRow}>
                  <Feather name="users" size={15} color={colors.accent} />
                  <Text style={[typography.h4, { color: colors.text }]}>
                    {mentor.followersCount ?? 0}
                  </Text>
                </View>
                <Text style={[typography.caption, { color: colors.textMuted }]}>Followers</Text>
              </View>
            </View>

            {mentor.bio ? (
              <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: spacing.md, lineHeight: 21 }]}>
                {mentor.bio}
              </Text>
            ) : null}

            {mentor.skills && mentor.skills.length > 0 ? (
              <View style={styles.skillsWrap}>
                {mentor.skills.slice(0, 10).map((skill) => (
                  <Chip key={skill} label={skill} />
                ))}
              </View>
            ) : null}

            {!isSelf ? (
              <View style={styles.actionRow}>
                <Button
                  label={isFollowing ? "Following" : "Follow"}
                  variant={isFollowing ? "secondary" : "outline"}
                  onPress={handleToggleFollow}
                  loading={followingLoading || unfollowingLoading}
                  icon={
                    <Feather
                      name={isFollowing ? "user-check" : "user-plus"}
                      size={17}
                      color={colors.primary}
                    />
                  }
                  style={{ flex: 1 }}
                />
                <Button
                  label="Message"
                  onPress={openChat}
                  icon={<Feather name="message-circle" size={17} color="#FFFFFF" />}
                  style={{ flex: 1 }}
                />
              </View>
            ) : null}
          </View>

          {mentor.location?.city ? (
            <View
              style={[
                styles.locationCard,
                getShadow(colors, "sm"),
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.locationTitle}>
                <Feather name="map-pin" size={16} color={colors.primary} />
                <Text style={[typography.h4, { color: colors.text, marginLeft: spacing.sm }]}>
                  Location
                </Text>
              </View>
              <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
                Based in {mentor.location.city}
              </Text>
              {mentor.distanceKm != null ? (
                <View style={styles.distanceRow}>
                  <Feather name="navigation" size={13} color={colors.primary} />
                  <Text style={[typography.small, { color: colors.textMuted, marginLeft: spacing.xs }]}>
                    {mentor.distanceKm < 1 ? "<1" : mentor.distanceKm} km from you
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.listingsSection}>
            <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.md }]}>
              Listings ({isLoading ? "..." : listings.length})
            </Text>
            {isLoading ? (
              <View style={{ gap: spacing.md }}>
                <SkeletonCard />
                <SkeletonCard />
              </View>
            ) : listings.length === 0 ? (
              <EmptyState
                icon="layers"
                title="No listings yet"
                subtitle="This mentor hasn't published any skill listings yet, but you can still message them."
                action={<Chip label="Message" onPress={openChat} />}
              />
            ) : (
              <View style={{ gap: spacing.sm + 4 }}>
                {listings.map((skill) => (
                  <SkillCard
                    key={skill._id}
                    skill={skill}
                    onPress={() => navigation.navigate("SkillDetail", { skillId: skill._id })}
                  />
                ))}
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
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm + 4,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  identityInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    gap: 5,
    marginTop: spacing.xs + 2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoBlock: {
    flex: 1,
    alignItems: "center",
  },
  statValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  infoDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
  skillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    marginTop: spacing.md,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
    marginTop: spacing.lg,
  },
  locationCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  locationTitle: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.xs + 2,
  },
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.xs + 2,
  },
  listingsSection: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
});
