import React, { useEffect } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { NavigationContainer, useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { typography, spacing, radii } from "@/theme/tokens";
import { AuthNavigator } from "./AuthNavigator";
import { MainNavigator } from "./MainNavigator";
import { MapPickerScreen } from "@/screens/map/MapPickerScreen";
import { RootStackParamList } from "./types";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { setAuthenticated, setUnauthenticated, setHydrating } from "@/redux/slices/authSlice";
import { tokenStorage } from "@/utils/tokenStorage";
import { useMeQuery } from "@/redux/api/authApi";
import { useRegisterPushTokenMutation } from "@/redux/api/userApi";
import { api, startAuthTimer, stopAuthTimer } from "@/redux/api/baseApi";
import { ToastProvider } from "@/components/Toast";
import * as Notifications from "expo-notifications";
import { registerForPushNotificationsAsync } from "@/services/pushNotifications";

function SplashScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
      <Animated.View
        entering={FadeIn.duration(350)}
        style={{
          width: 72,
          height: 72,
          borderRadius: radii.lg,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name="book-open" size={32} color="#FFFFFF" />
      </Animated.View>

      <Text
        style={[
          typography.h1,
          { color: colors.text, marginTop: spacing.lg, letterSpacing: -0.6 },
        ]}
      >
        SkillBridge
      </Text>

      <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: spacing.xs }]}>
        Peer mentorship & skill exchange
      </Text>

      <ActivityIndicator
        size="small"
        color={colors.primary}
        style={{ marginTop: spacing.xl }}
      />
    </View>
  );
}

const Stack = createNativeStackNavigator<RootStackParamList>();

function RootStack() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const status = useAppSelector((s) => s.auth.status);

  // After hydration/login/logout the auth status changes; switch the active
  // top-level route (Auth <-> Main) so one is never left on the wrong screen.
  useEffect(() => {
    if (status === "authenticated") {
      navigation.reset({ index: 0, routes: [{ name: "Main" }] });
    } else if (status === "unauthenticated") {
      navigation.reset({ index: 0, routes: [{ name: "Auth" }] });
    }
  }, [status, navigation]);

  return (
    <Stack.Navigator
      initialRouteName={status === "authenticated" ? "Main" : "Auth"}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Group>
        <Stack.Screen name="Auth" component={AuthNavigator} />
        <Stack.Screen name="Main" component={MainNavigator} />
      </Stack.Group>
      <Stack.Screen
        name="MapPicker"
        component={MapPickerScreen}
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
    </Stack.Navigator>
  );
}

export function RootNavigator() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.auth.status);
  const [registerPushToken] = useRegisterPushTokenMutation();

  const [hasToken, setHasToken] = React.useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      dispatch(setHydrating());
      const token = await tokenStorage.getAccessToken();
      setHasToken(!!token);
      if (!token) dispatch(setUnauthenticated());
    })();
  }, [dispatch]);

  const { data: user, isError, isSuccess, error } = useMeQuery(undefined, {
    skip: !hasToken,
    pollingInterval: 0,
  });

  useEffect(() => {
    if (isSuccess && user) {
      dispatch(setAuthenticated(user));
      startAuthTimer(dispatch);
      return;
    }
    if (isError && error) {
      if ("status" in error && error.status === 401) {
        tokenStorage.clear();
      }
      // baseApi already retried FETCH_ERROR (3x w/ backoff + server-url reset).
      // Always escape hydrating so the splash never stays frozen on the screen.
      dispatch(setUnauthenticated());
    }
  }, [isSuccess, isError, error, user, dispatch]);

  useEffect(() => {
    return () => stopAuthTimer();
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;

    registerForPushNotificationsAsync().then((token) => {
      if (active && token) {
        registerPushToken(token).catch(() => {});
      }
    });

    const receiveSub = Notifications.addNotificationReceivedListener(() => {
      dispatch(api.util.invalidateTags(["Notification", "Booking", "Chat"]));
    });
    const responseSub = Notifications.addNotificationResponseReceivedListener(() => {
      dispatch(api.util.invalidateTags(["Notification", "Booking", "Chat"]));
    });

    return () => {
      active = false;
      receiveSub.remove();
      responseSub.remove();
    };
  }, [status, registerPushToken, dispatch]);

  useEffect(() => {
    if (status !== "idle" && status !== "hydrating") return;
    const watchdog = setTimeout(() => {
      dispatch(setUnauthenticated());
    }, 35000);
    return () => clearTimeout(watchdog);
  }, [status, dispatch]);

  if (status === "idle" || status === "hydrating") {
    return <SplashScreen />;
  }

  return (
    <ToastProvider>
      <NavigationContainer>
        <RootStack />
      </NavigationContainer>
    </ToastProvider>
  );
}
