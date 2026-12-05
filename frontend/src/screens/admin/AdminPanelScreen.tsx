import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { Avatar } from "@/components/Avatar";
import { Chip } from "@/components/Chip";
import { SearchBar } from "@/components/SearchBar";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonCard } from "@/components/Skeleton";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useToast } from "@/components/Toast";
import { useAppSelector } from "@/hooks/redux";
import {
  useGetAdminAnalyticsQuery,
  useListAdminUsersQuery,
  useVerifyMentorMutation,
  useSetUserSuspendedMutation,
  AdminUser,
} from "@/redux/api/adminApi";

type FilterMode = "all" | "mentor" | "student" | "suspended";

const FILTERS: { key: FilterMode; label: string }[] = [
  { key: "all", label: "All" },
  { key: "mentor", label: "Mentors" },
  { key: "student", label: "Learners" },
  { key: "suspended", label: "Suspended" },
];

export function AdminPanelScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const currentUser = useAppSelector((s) => s.auth.user);
  const currentUserId = currentUser?.id ?? currentUser?._id;

  const [filter, setFilter] = useState<FilterMode>("all");
  const [query, setQuery] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const {
    data: analytics,
    isFetching: analyticsFetching,
    refetch: refetchAnalytics,
  } = useGetAdminAnalyticsQuery();

  const {
    data: usersPage,
    isLoading,
    isFetching,
    refetch: refetchUsers,
  } = useListAdminUsersQuery({
    role: filter === "mentor" || filter === "student" ? filter : undefined,
    suspended: filter === "suspended" ? true : undefined,
    q: debouncedQ || undefined,
    limit: 50,
  });

  const [verifyMentor] = useVerifyMentorMutation();
  const [setUserSuspended] = useSetUserSuspendedMutation();

  const users = usersPage?.users ?? [];

  const onRefresh = () => {
    refetchAnalytics();
    refetchUsers();
  };

  const handleVerify = (user: AdminUser) => {
    Alert.alert("Verify mentor", `Mark ${user.name} as a verified mentor?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Verify",
        onPress: async () => {
          try {
            await verifyMentor(user._id).unwrap();
            toast.show(`${user.name} verified`, "success");
          } catch (err: any) {
            toast.show(err?.data?.message ?? "Could not verify mentor", "error");
          }
        },
      },
    ]);
  };

  const handleSuspendToggle = (user: AdminUser) => {
    const nextSuspended = !user.isSuspended;
    Alert.alert(
      nextSuspended ? "Suspend user" : "Unsuspend user",
      nextSuspended
        ? `Suspend ${user.name}? They will be logged out and unable to sign in.`
        : `Restore access for ${user.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: nextSuspended ? "Suspend" : "Restore",
          style: nextSuspended ? "destructive" : "default",
          onPress: async () => {
            try {
              await setUserSuspended({ id: user._id, suspended: nextSuspended }).unwrap();
              toast.show(
                nextSuspended ? `${user.name} suspended` : `${user.name} restored`,
                "success"
              );
            } catch (err: any) {
              toast.show(err?.data?.message ?? "Action failed", "error");
            }
          },
        },
      ]
    );
  };

  const stats = analytics
    ? [
        { label: "Users", value: analytics.totalUsers, icon: "users" as const, color: colors.primary },
        { label: "Mentors", value: analytics.totalMentors, icon: "award" as const, color: colors.accent },
        { label: "Skills", value: analytics.totalSkills, icon: "layers" as const, color: colors.plum },
        { label: "Bookings", value: analytics.totalBookings, icon: "calendar" as const, color: colors.success },
      ]
    : [];

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="profile" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        <FlatList
          data={users}
          keyExtractor={(u) => u._id}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={(isFetching || analyticsFetching) && !isLoading}
              onRefresh={onRefresh}
            />
          }
          ListHeaderComponent={
            <>
              {/* Analytics Grid */}
              {analytics ? (
                <View style={styles.statsSection}>
                  <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.sm }]}>
                    Platform Overview
                  </Text>
                  <View style={styles.statsGrid}>
                    {stats.map((s) => (
                      <View
                        key={s.label}
                        style={[
                          styles.statCard,
                          getShadow(colors, "sm"),
                          { backgroundColor: colors.surface, borderColor: colors.border },
                        ]}
                      >
                        <View style={[styles.statIcon, { backgroundColor: s.color + "14" }]}>
                          <Feather name={s.icon} size={16} color={s.color} />
                        </View>
                        <Text style={[typography.h2, { color: colors.text, marginTop: spacing.xs }]}>
                          {s.value}
                        </Text>
                        <Text style={[typography.caption, { color: colors.textMuted }]}>
                          {s.label}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {Object.keys(analytics.bookingsByStatus).length > 0 ? (
                    <View
                      style={[
                        styles.statusCard,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.xs }]}>
                        Bookings by status ({analytics.totalReviews} reviews)
                      </Text>
                      <View style={styles.statusRow}>
                        {Object.entries(analytics.bookingsByStatus).map(([status, count]) => (
                          <View
                            key={status}
                            style={[styles.statusPill, { backgroundColor: colors.surfaceMuted }]}
                          >
                            <Text style={[typography.tiny, { color: colors.text, textTransform: "capitalize" }]}>
                              {status}: {count}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* User Management Controls */}
              <View style={styles.controlsSection}>
                <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.sm }]}>
                  Users ({usersPage?.pagination.total ?? users.length})
                </Text>
                <SearchBar
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search name, @username, email..."
                />
                <View style={styles.filterRow}>
                  {FILTERS.map((f) => (
                    <Chip
                      key={f.key}
                      label={f.label}
                      selected={filter === f.key}
                      onPress={() => setFilter(f.key)}
                    />
                  ))}
                </View>
              </View>

              {isLoading ? (
                <View style={{ gap: spacing.md }}>
                  <SkeletonCard />
                  <SkeletonCard />
                </View>
              ) : null}
            </>
          }
          ListEmptyComponent={
            !isLoading ? (
              <EmptyState
                icon="users"
                title="No matching users"
                subtitle="Try adjusting your search or filter."
              />
            ) : null
          }
          renderItem={({ item }) => {
            const isSelf = item._id === currentUserId;
            return (
              <View
                style={[
                  styles.userCard,
                  getShadow(colors, "sm"),
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.userTop}>
                  <Avatar uri={item.avatarUrl} name={item.name} size={44} />
                  <View style={styles.userMeta}>
                    <View style={styles.userNameRow}>
                      <Text style={[typography.bodyMedium, { color: colors.text, fontWeight: "600", flexShrink: 1 }]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.isVerified ? (
                        <Feather name="check-circle" size={14} color={colors.primary} />
                      ) : null}
                    </View>
                    <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                      @{item.username} · {item.email}
                    </Text>
                  </View>
                </View>

                <View style={styles.badgeRow}>
                  <View style={[styles.tag, { backgroundColor: colors.primaryMuted }]}>
                    <Text style={[typography.tiny, { color: colors.primary, textTransform: "capitalize" }]}>
                      {item.role}
                    </Text>
                  </View>
                  {item.isSuspended ? (
                    <View style={[styles.tag, { backgroundColor: colors.danger + "18" }]}>
                      <Text style={[typography.tiny, { color: colors.danger }]}>Suspended</Text>
                    </View>
                  ) : null}
                  {item.role === "mentor" && !item.isVerified ? (
                    <View style={[styles.tag, { backgroundColor: colors.warning + "18" }]}>
                      <Text style={[typography.tiny, { color: colors.warning }]}>Unverified mentor</Text>
                    </View>
                  ) : null}
                </View>

                {!isSelf ? (
                  <View style={[styles.userActions, { borderTopColor: colors.border }]}>
                    {item.role === "mentor" && !item.isVerified ? (
                      <Pressable
                        onPress={() => handleVerify(item)}
                        style={[styles.actionBtn, { backgroundColor: colors.primaryMuted }]}
                      >
                        <Feather name="check-circle" size={14} color={colors.primary} />
                        <Text style={[typography.caption, { color: colors.primary, fontWeight: "600" }]}>
                          Verify Mentor
                        </Text>
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={() => handleSuspendToggle(item)}
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: item.isSuspended
                            ? colors.success + "18"
                            : colors.danger + "15",
                        },
                      ]}
                    >
                      <Feather
                        name={item.isSuspended ? "user-check" : "slash"}
                        size={14}
                        color={item.isSuspended ? colors.success : colors.danger}
                      />
                      <Text
                        style={[
                          typography.caption,
                          {
                            color: item.isSuspended ? colors.success : colors.danger,
                            fontWeight: "600",
                          },
                        ]}
                      >
                        {item.isSuspended ? "Restore" : "Suspend"}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  statsSection: {
    marginBottom: spacing.lg,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm + 2,
  },
  statCard: {
    width: "48%",
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  statusCard: {
    marginTop: spacing.sm + 2,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  controlsSection: {
    marginBottom: spacing.md,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    marginTop: spacing.sm + 2,
  },
  userCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
  },
  userTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  userMeta: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  userActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radii.md,
  },
});
