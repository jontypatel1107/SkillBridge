import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ProfileStackParamList } from "./types";
import { ProfileScreen } from "@/screens/home/ProfileScreen";
import { EditProfileScreen } from "@/screens/profile/EditProfileScreen";
import { VerifyEmailScreen } from "@/screens/profile/VerifyEmailScreen";
import { MyListingsScreen } from "@/screens/skills/MyListingsScreen";
import { CreateSkillScreen } from "@/screens/skills/CreateSkillScreen";
import { EditSkillScreen } from "@/screens/skills/EditSkillScreen";
import { SavedSkillsScreen } from "@/screens/skills/SavedSkillsScreen";
import { SkillDetailScreen } from "@/screens/skills/SkillDetailScreen";
import { MentorDetailScreen } from "@/screens/skills/MentorDetailScreen";
import { BookSessionScreen } from "@/screens/bookings/BookSessionScreen";
import { BookingSuccessScreen } from "@/screens/bookings/BookingSuccessScreen";
import { RoadmapScreen } from "@/screens/ai/RoadmapScreen";
import { NotificationsScreen } from "@/screens/notifications/NotificationsScreen";
import { LeaderboardScreen } from "@/screens/profile/LeaderboardScreen";
import { AdminPanelScreen } from "@/screens/admin/AdminPanelScreen";
import { useTheme } from "@/theme/ThemeProvider";
import { getStackScreenOptions } from "./stackOptions";

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export function ProfileStackNavigator() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={getStackScreenOptions(colors)}
    >
      <Stack.Screen name="ProfileHome" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: "Edit Profile", headerBackTitle: "Back" }} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} options={{ title: "Verify Email", headerBackTitle: "Back" }} />
      <Stack.Screen name="MyListings" component={MyListingsScreen} options={{ title: "My Listings", headerBackTitle: "Back" }} />
      <Stack.Screen name="CreateSkill" component={CreateSkillScreen} options={{ title: "New Listing", headerBackTitle: "Back" }} />
      <Stack.Screen name="EditSkill" component={EditSkillScreen} options={{ title: "Edit Listing", headerBackTitle: "Back" }} />
      <Stack.Screen name="SavedSkills" component={SavedSkillsScreen} options={{ title: "Saved Skills", headerBackTitle: "Back" }} />
      <Stack.Screen name="SkillDetail" component={SkillDetailScreen} options={{ title: "Skill Details", headerBackTitle: "Back" }} />
      <Stack.Screen name="MentorDetail" component={MentorDetailScreen} options={{ headerShown: false }} />
      <Stack.Screen name="BookSession" component={BookSessionScreen} options={{ title: "Book Session", headerBackTitle: "Back" }} />
      <Stack.Screen name="BookingSuccess" component={BookingSuccessScreen} options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="Roadmaps" component={RoadmapScreen} options={{ title: "AI Roadmaps", headerBackTitle: "Back" }} />
      <Stack.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: "Leaderboard", headerBackTitle: "Back" }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: "Notifications", headerBackTitle: "Back" }} />
      <Stack.Screen name="AdminPanel" component={AdminPanelScreen} options={{ title: "Admin Panel", headerBackTitle: "Back" }} />
    </Stack.Navigator>
  );
}
