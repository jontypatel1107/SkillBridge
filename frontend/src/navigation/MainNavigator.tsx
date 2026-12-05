import React, { useEffect, useMemo } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MainTabParamList } from "./types";
import { HomeStackNavigator } from "./HomeStackNavigator";
import { ExploreStackNavigator } from "./ExploreStackNavigator";
import { BookingsStackNavigator } from "./BookingsStackNavigator";
import { ChatStackNavigator } from "./ChatStackNavigator";
import { ProfileStackNavigator } from "./ProfileStackNavigator";
import { Badge } from "@/components/Badge";
import { useTheme } from "@/theme/ThemeProvider";
import { useMyNotificationsQuery } from "@/redux/api/notificationsApi";
import { useConversationsQuery } from "@/redux/api/chatApi";
import { api } from "@/redux/api/baseApi";
import { connectSocket } from "@/services/socket";
import { useAppDispatch } from "@/hooks/redux";

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIcon = keyof typeof Feather.glyphMap;

const TAB_CONFIG: Record<
  keyof MainTabParamList,
  { label: string; icon: TabIcon }
> = {
  HomeTab: { label: "Home", icon: "home" },
  ExploreTab: { label: "Explore", icon: "compass" },
  BookingsTab: { label: "Bookings", icon: "calendar" },
  ChatTab: { label: "Messages", icon: "message-circle" },
  ProfileTab: { label: "Profile", icon: "user" },
};

export function MainNavigator() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const bottomPad = Math.max(insets.bottom, Platform.OS === "ios" ? 16 : 8);

  const { data: notifData } = useMyNotificationsQuery(undefined, { pollingInterval: 30000 });
  const { data: conversations } = useConversationsQuery(undefined, { pollingInterval: 30000 });

  const unreadNotifs = notifData?.unreadCount ?? 0;
  const unreadMessages = useMemo(
    () => (conversations ?? []).reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  useEffect(() => {
    let active = true;
    let cleanup: (() => void) | undefined;

    connectSocket().then((socket) => {
      if (!active) return;
      const onNotif = () => {
        dispatch(api.util.invalidateTags(["Notification"]));
      };
      const onChat = () => {
        dispatch(api.util.invalidateTags(["Chat"]));
      };
      socket.on("notification:new", onNotif);
      socket.on("message:new", onChat);
      socket.on("message:read", onChat);
      cleanup = () => {
        socket.off("notification:new", onNotif);
        socket.off("message:new", onChat);
        socket.off("message:read", onChat);
      };
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [dispatch]);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingTop: 8,
          paddingBottom: bottomPad,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color }) => {
          const config = TAB_CONFIG[route.name];
          return (
            <View
              style={[
                styles.iconWrap,
                focused && { backgroundColor: colors.primaryMuted },
              ]}
            >
              <Feather name={config.icon} size={20} color={color} />
              {route.name === "ChatTab" && unreadMessages > 0 ? (
                <Badge count={unreadMessages} style={styles.tabCountBadge} />
              ) : null}
              {route.name === "ProfileTab" && unreadNotifs > 0 ? (
                <Badge dot color={colors.danger} style={styles.tabDotBadge} />
              ) : null}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeStackNavigator} options={{ tabBarLabel: "Home" }} />
      <Tab.Screen name="ExploreTab" component={ExploreStackNavigator} options={{ tabBarLabel: "Explore" }} />
      <Tab.Screen name="BookingsTab" component={BookingsStackNavigator} options={{ tabBarLabel: "Bookings" }} />
      <Tab.Screen name="ChatTab" component={ChatStackNavigator} options={{ tabBarLabel: "Messages" }} />
      <Tab.Screen name="ProfileTab" component={ProfileStackNavigator} options={{ tabBarLabel: "Profile" }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    marginTop: 2,
  },
  iconWrap: {
    width: 44,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  tabCountBadge: {
    position: "absolute",
    top: -4,
    right: -6,
    transform: [{ scale: 0.85 }],
  },
  tabDotBadge: {
    position: "absolute",
    top: 2,
    right: 6,
  },
});
