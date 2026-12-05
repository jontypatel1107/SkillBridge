import React from "react";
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
import { useTheme } from "@/theme/ThemeProvider";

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
  const bottomPad = Math.max(insets.bottom, Platform.OS === "ios" ? 16 : 8);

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
});
