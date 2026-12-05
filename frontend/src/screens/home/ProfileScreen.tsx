import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { Avatar } from "@/components/Avatar";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { ProgressBar } from "@/components/ProgressBar";
import { Divider } from "@/components/Divider";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { setUnauthenticated, updateUser } from "@/redux/slices/authSlice";
import { useLogoutMutation } from "@/redux/api/authApi";
import {
  useGetMyGamificationQuery,
  useUpdateAvatarMutation,
  useUnregisterPushTokenMutation,
} from "@/redux/api/userApi";
import { useMyNotificationsQuery } from "@/redux/api/notificationsApi";
import { tokenStorage } from "@/utils/tokenStorage";
import { disconnectSocket } from "@/services/socket";
import { getCachedPushToken, clearCachedPushToken } from "@/services/pushNotifications";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { ProfileStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<ProfileStackParamList, "ProfileHome">;

export function ProfileScreen({ navigation }: Props) {
  const { colors, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const [logout, { isLoading }] = useLogoutMutation();
  const [unregisterPushToken] = useUnregisterPushTokenMutation();
  const { data: gamification } = useGetMyGamificationQuery();
  const { data: notifData } = useMyNotificationsQuery(undefined, { pollingInterval: 30000 });
  const [updateAvatar, { isLoading: avatarUploading }] = useUpdateAvatarMutation();
  const unreadNotifs = notifData?.unreadCount ?? 0;

  const levelProgress =
    gamification && gamification.xpNeededForLevel > 0
      ? gamification.xpIntoLevel / gamification.xpNeededForLevel
      : 0;
  const badges = gamification?.badges ?? [];

  const handleLogout = async () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          const pushToken = getCachedPushToken();
          if (pushToken) {
            try {
              await unregisterPushToken(pushToken).unwrap();
            } catch {}
            clearCachedPushToken();
          }
          try {
            await logout().unwrap();
          } catch {}
          await tokenStorage.clear();
          disconnectSocket();
          dispatch(setUnauthenticated());
        },
      },
    ]);
  };

  const handlePickAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Allow photo access to change your profile picture.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (result.canceled || !result.assets[0]?.base64) return;

      const mime = result.assets[0].mimeType ?? "image/jpeg";
      const dataUrl = `data:${mime};base64,${result.assets[0].base64}`;
      const updated = await updateAvatar({ dataUrl }).unwrap();
      dispatch(updateUser(updated));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      Alert.alert("Upload failed", "Could not update your profile picture. Please try again.");
    }
  };

  const menuItems: {
    icon: string;
    label: string;
    subtitle?: string;
    onPress: () => void;
    color?: string;
    badge?: number;
  }[] = [
    {
      icon: "edit-2",
      label: "Edit Profile",
      subtitle: "Update your info and skills",
      onPress: () => navigation.navigate("EditProfile"),
    },
    ...(!user?.isVerified
      ? [
          {
            icon: "shield",
            label: "Verify Email",
            subtitle: "Confirm your email address",
            onPress: () => navigation.navigate("VerifyEmail"),
          },
        ]
      : []),
    ...(user?.role === "mentor"
      ? [
          {
            icon: "book-open",
            label: "My Listings",
            subtitle: "Manage your skill offerings",
            onPress: () => navigation.navigate("MyListings"),
          },
        ]
      : []),
    ...(user?.role === "admin"
      ? [
          {
            icon: "sliders",
            label: "Admin Panel",
            subtitle: "Analytics, verification & moderation",
            onPress: () => navigation.navigate("AdminPanel"),
          },
        ]
      : []),
    {
      icon: "bookmark",
      label: "Saved Skills",
      subtitle: "Bookmarked listings",
      onPress: () => navigation.navigate("SavedSkills"),
    },
    {
      icon: "map",
      label: "AI Roadmaps",
      subtitle: "Your personalized learning paths",
      onPress: () => navigation.navigate("Roadmaps"),
    },
    {
      icon: "award",
      label: "Leaderboard",
      subtitle: "See how you rank",
      onPress: () => navigation.navigate("Leaderboard"),
    },
    {
      icon: "bell",
      label: "Notifications",
      subtitle: unreadNotifs > 0 ? `${unreadNotifs} unread` : "Stay updated",
      badge: unreadNotifs,
      onPress: () => navigation.navigate("Notifications"),
    },
    {
      icon: mode === "dark" ? "sun" : "moon",
      label: mode === "dark" ? "Light Mode" : "Dark Mode",
      subtitle: "Switch appearance",
      onPress: () => setMode(mode === "dark" ? "light" : "dark"),
    },
    {
      icon: "log-out",
      label: "Log Out",
      subtitle: "See you next time",
      onPress: handleLogout,
      color: colors.danger,
    },
  ];

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="profile" />
      <Animated.View entering={FadeIn.duration(400)} style={styles.flex}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View
          style={[
            styles.headerSurface,
            {
              paddingTop: Math.max(insets.top, spacing.md) + spacing.md,
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={[styles.avatarContainer, { borderColor: colors.border }]}>
            <Pressable
              onPress={handlePickAvatar}
              disabled={avatarUploading}
              accessibilityRole="button"
              accessibilityLabel="Change profile picture"
              style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}
            >
              <Avatar uri={user?.avatarUrl} name={user?.name ?? "U"} size={80} />
              <View
                style={[styles.avatarEditBadge, { backgroundColor: colors.primary, borderColor: colors.surface }]}
              >
                {avatarUploading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Feather name="camera" size={14} color="#FFFFFF" />
                )}
              </View>
            </Pressable>
          </View>
          <View style={styles.nameRow}>
            <Text style={[typography.h2, { color: colors.text }]}>{user?.name}</Text>
            {user?.isVerified ? (
              <Feather name="check-circle" size={16} color={colors.primary} />
            ) : null}
          </View>
          <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: 2 }]}>
            @{user?.username}
          </Text>
          <View style={[styles.roleBadge, { backgroundColor: colors.primaryMuted }]}>
            <Feather
              name={user?.role === "mentor" ? "award" : "book-open"}
              size={12}
              color={colors.primary}
            />
            <Text style={[typography.small, { color: colors.primary }]}>
              {user?.role === "admin" ? "Admin" : user?.role === "mentor" ? "Mentor" : "Learner"}
            </Text>
          </View>
        </View>

      {/* Home Location */}
      {user?.location?.coordinates ? (
        <View>
          <View
            style={[
              styles.locationRow,
              getShadow(colors, "sm"),
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Feather name="map-pin" size={16} color={colors.primary} />
            <Text style={[typography.caption, { color: colors.text, marginLeft: spacing.sm, flex: 1 }]}>
              {user.location.city ?? `Home: ${user.location.coordinates[1].toFixed(3)}, ${user.location.coordinates[0].toFixed(3)}`}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Stats */}
      <View>
        <View style={[styles.statsRow, getShadow(colors, "sm"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <StatBlock
            icon="star"
            value={user?.rating?.toFixed(1) ?? "—"}
            label="Rating"
            colors={colors}
          />
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <StatBlock
            icon="book-open"
            value={String(user?.skills?.length ?? 0)}
            label="Skills"
            colors={colors}
          />
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <StatBlock
            icon="users"
            value={String(user?.ratingCount ?? 0)}
            label="Reviews"
            colors={colors}
          />
        </View>
      </View>

      {/* Gamification Progress */}
      <View>
        <Card style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View>
              <Text style={[typography.h4, { color: colors.text }]}>
                Level {gamification?.level ?? 1}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {gamification?.levelTitle ?? "Beginner"}
              </Text>
            </View>
            <View
              style={[
                styles.streakPill,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Feather name="zap" size={14} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.text }]}>
                {gamification?.streak.current ?? 0} day streak
              </Text>
            </View>
          </View>

          <ProgressBar progress={levelProgress} style={{ marginTop: spacing.md }} />

          <Text style={[typography.tiny, { color: colors.textMuted, marginTop: spacing.xs }]}>
            {gamification
              ? `${gamification.xpIntoLevel} / ${gamification.xpNeededForLevel} XP to level ${gamification.level + 1}`
              : "Complete sessions to earn XP"}
          </Text>

          {badges.length > 0 ? (
            <View style={styles.badgeRow}>
              {badges.map((badge) => (
                <Chip
                  key={badge.code}
                  label={badge.name}
                  icon={<Feather name="award" size={12} color={colors.primary} />}
                />
              ))}
            </View>
          ) : null}
        </Card>
      </View>

      {/* Menu */}
      <View
        style={[
          styles.menuSection,
          getShadow(colors, "sm"),
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {menuItems.map((item, index) => (
          <React.Fragment key={item.label}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                item.onPress();
              }}
              style={({ pressed }) => ({
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <View style={styles.menuItem}>
                <View
                  style={[
                    styles.menuIcon,
                    {
                      backgroundColor: (item.color ?? colors.primary) + "15",
                    },
                  ]}
                >
                  <Feather
                    name={item.icon as any}
                    size={20}
                    color={item.color ?? colors.primary}
                  />
                </View>
                <View style={styles.menuText}>
                  <Text style={[typography.bodyMedium, { color: item.color ?? colors.text }]}>
                    {item.label}
                  </Text>
                  {item.subtitle ? (
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>
                {item.badge && item.badge > 0 ? (
                  <Badge count={item.badge} style={{ marginRight: spacing.sm }} />
                ) : null}
                <Feather name="chevron-right" size={18} color={colors.textMuted} />
              </View>
            </Pressable>
            {index < menuItems.length - 1 ? (
              <Divider style={{ marginLeft: 72 }} />
            ) : null}
          </React.Fragment>
        ))}
      </View>

      {/* Footer */}
      <Text style={[typography.tiny, { color: colors.textMuted, textAlign: "center", marginTop: spacing.xl }]}>
        SkillBridge v0.1.0
      </Text>

      <View style={{ height: spacing.xxl }} />
      </ScrollView>
      </Animated.View>
    </View>
  );
}

function StatBlock({
  icon,
  value,
  label,
  colors,
}: {
  icon: string;
  value: string;
  label: string;
  colors: any;
}) {
  return (
    <View style={styles.statBlock}>
      <Feather name={icon as any} size={16} color={colors.primary} />
      <Text style={[typography.h3, { color: colors.text, marginTop: 4 }]}>{value}</Text>
      <Text style={[typography.tiny, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: spacing.xxl },

  // Header
  headerSurface: {
    paddingBottom: spacing.xl + spacing.sm,
    borderBottomWidth: 1,
    alignItems: "center",
  },
  avatarContainer: {
    borderWidth: 2,
    borderRadius: 44,
    padding: 2,
  },
  avatarEditBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.md,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radii.full,
    marginTop: spacing.sm + 2,
    gap: spacing.xs,
  },

  // Stats
  statsRow: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  statBlock: {
    flex: 1,
    alignItems: "center",
  },
  statDivider: {
    width: 1,
    marginVertical: 4,
  },

  // Gamification
  progressCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.md,
  },

  // Menu
  menuSection: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: {
    flex: 1,
    marginLeft: spacing.md,
  },
});
