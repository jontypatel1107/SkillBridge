import React, { useState } from "react";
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
import { useRegisterMutation } from "@/redux/api/authApi";
import { tokenStorage } from "@/utils/tokenStorage";
import { useAppDispatch } from "@/hooks/redux";
import { setAuthenticated } from "@/redux/slices/authSlice";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "@/navigation/types";

const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name"),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "At least 3 characters")
      .regex(/^[a-z0-9_.]+$/, "Letters, numbers, dots, underscores only"),
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });
type SignupForm = z.infer<typeof signupSchema>;

type Props = NativeStackScreenProps<AuthStackParamList, "Signup">;

export function SignupScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [role, setRole] = useState<"student" | "mentor">("student");
  const [register, { isLoading, error }] = useRegisterMutation();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (values: SignupForm) => {
    try {
      const { confirmPassword: _ignored, ...payload } = values;
      const result = await register({ ...payload, role }).unwrap();
      await tokenStorage.setTokens(result.accessToken, result.refreshToken);
      dispatch(setAuthenticated(result.user));
    } catch {
      // surfaced via `error` below
    }
  };

  const serverError =
    error && "data" in error ? (error.data as { message?: string })?.message : undefined;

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
              { paddingTop: Math.max(insets.top, spacing.lg) + spacing.md },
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
                Create your account
              </Text>
              <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.xs }]}>
                Join as a learner or share your expertise as a mentor.
              </Text>
            </View>

            {/* Role Toggle */}
            <View style={styles.roleContainer}>
              {([
                { key: "student" as const, icon: "book-open", label: "Learn", desc: "Find mentors" },
                { key: "mentor" as const, icon: "award", label: "Teach", desc: "Offer skills" },
              ]).map((r) => {
                const isActive = role === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setRole(r.key)}
                    style={[
                      styles.roleCard,
                      {
                        backgroundColor: isActive ? colors.primaryMuted : colors.surface,
                        borderColor: isActive ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View style={styles.roleTop}>
                      <Feather
                        name={r.icon as any}
                        size={18}
                        color={isActive ? colors.primary : colors.textMuted}
                      />
                      <View
                        style={[
                          styles.radio,
                          {
                            borderColor: isActive ? colors.primary : colors.border,
                            backgroundColor: isActive ? colors.primary : "transparent",
                          },
                        ]}
                      >
                        {isActive ? <Feather name="check" size={11} color="#FFFFFF" /> : null}
                      </View>
                    </View>
                    <Text
                      style={[
                        typography.bodyMedium,
                        { color: isActive ? colors.primary : colors.text, fontWeight: "600", marginTop: spacing.sm },
                      ]}
                    >
                      {r.label}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                      {r.desc}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Form */}
            <View
              style={[
                styles.formCard,
                getShadow(colors, "sm"),
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Controller
                control={control}
                name="name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="Full name"
                    placeholder="Alex Morgan"
                    autoCapitalize="words"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={errors.name?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="username"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="Username"
                    placeholder="alexmorgan"
                    autoCapitalize="none"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={errors.username?.message}
                  />
                )}
              />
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
                    placeholder="Minimum 8 characters"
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
              <Controller
                control={control}
                name="confirmPassword"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="Confirm password"
                    placeholder="Re-enter password"
                    secureTextEntry
                    textContentType="password"
                    autoComplete="password"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={errors.confirmPassword?.message}
                  />
                )}
              />

              {serverError ? (
                <View style={[styles.errorBox, { backgroundColor: colors.danger + "12", borderColor: colors.danger + "30" }]}>
                  <Feather name="alert-circle" size={16} color={colors.danger} />
                  <Text style={[typography.caption, { color: colors.danger, marginLeft: spacing.sm, flex: 1 }]}>
                    {serverError}
                  </Text>
                </View>
              ) : null}

              <Button
                label="Create Account"
                onPress={handleSubmit(onSubmit)}
                loading={isLoading}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
                Already have an account?{" "}
              </Text>
              <Pressable onPress={() => navigation.navigate("Login")} hitSlop={8}>
                <Text style={[typography.bodySmall, { color: colors.primary, fontWeight: "600" }]}>
                  Log in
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
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  roleContainer: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  roleCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
  },
  roleTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  formCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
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
