import React from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/Button";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useLoginMutation } from "@/redux/api/authApi";
import { tokenStorage } from "@/utils/tokenStorage";
import { useAppDispatch } from "@/hooks/redux";
import { setAuthenticated } from "@/redux/slices/authSlice";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "@/navigation/types";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
type LoginForm = z.infer<typeof loginSchema>;

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [login, { isLoading, error }] = useLoginMutation();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    try {
      const result = await login(values).unwrap();
      await tokenStorage.setTokens(result.accessToken, result.refreshToken);
      dispatch(setAuthenticated(result.user));
    } catch {
      // error is surfaced below via RTK Query's `error` state
    }
  };

  const serverError = error
    ? "data" in error
      ? (error.data as { message?: string })?.message
      : "status" in error && error.status === "FETCH_ERROR"
        ? "Can't reach the server. Make sure you're connected to the internet and try again."
        : "Something went wrong. Please try again."
    : undefined;

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="auth" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: Math.max(insets.top, spacing.lg) + spacing.lg },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Brand Lockup */}
            <View style={styles.brandRow}>
              <View style={[styles.brandIcon, { backgroundColor: colors.primary }]}>
                <Feather name="book-open" size={20} color="#FFFFFF" />
              </View>
              <Text style={[typography.h3, { color: colors.text }]}>SkillBridge</Text>
            </View>

            {/* Heading */}
            <View style={styles.headingBlock}>
              <Text style={[typography.h1, { color: colors.text }]}>
                Welcome back
              </Text>
              <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.xs }]}>
                Sign in to continue learning and connecting with mentors.
              </Text>
            </View>

            {/* Form Card */}
            <View
              style={[
                styles.formCard,
                getShadow(colors, "sm"),
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="Email"
                    placeholder="you@example.com"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    textContentType="username"
                    autoComplete="username"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={errors.email?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="Password"
                    placeholder="Enter your password"
                    secureTextEntry
                    textContentType="password"
                    autoComplete="password"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={errors.password?.message}
                  />
                )}
              />

              <Pressable onPress={() => navigation.navigate("ForgotPassword")} style={styles.forgotLink}>
                <Text style={[typography.caption, { color: colors.primary, fontWeight: "600" }]}>
                  Forgot password?
                </Text>
              </Pressable>

              {serverError ? (
                <View style={[styles.errorBox, { backgroundColor: colors.danger + "12", borderColor: colors.danger + "30" }]}>
                  <Feather name="alert-circle" size={16} color={colors.danger} />
                  <Text style={[typography.caption, { color: colors.danger, marginLeft: spacing.sm, flex: 1 }]}>
                    {serverError}
                  </Text>
                </View>
              ) : null}

              <Button
                label="Log In"
                onPress={handleSubmit(onSubmit)}
                loading={isLoading}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
                Don't have an account?{" "}
              </Text>
              <Pressable onPress={() => navigation.navigate("Signup")} hitSlop={8}>
                <Text style={[typography.bodySmall, { color: colors.primary, fontWeight: "600" }]}>
                  Create account
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    justifyContent: "center",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  headingBlock: {
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  formCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  forgotLink: {
    alignSelf: "flex-end",
    marginBottom: spacing.md,
    marginTop: -spacing.xs,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.xl,
  },
});
