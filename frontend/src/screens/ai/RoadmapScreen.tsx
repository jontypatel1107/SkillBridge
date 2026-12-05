import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState } from "@/components/EmptyState";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useToast } from "@/components/Toast";
import {
  useGenerateRoadmapMutation,
  useMyRoadmapsQuery,
  useToggleRoadmapTaskMutation,
  useDeleteRoadmapMutation,
  LearningPlan,
} from "@/redux/api/aiApi";

const DURATION_OPTIONS = [30, 60, 90, 180, 365];

export function RoadmapScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const [goal, setGoal] = useState("");
  const [durationDays, setDurationDays] = useState(60);
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null);
  const [generate, { isLoading, error }] = useGenerateRoadmapMutation();
  const [toggleTask] = useToggleRoadmapTaskMutation();
  const [deleteRoadmap] = useDeleteRoadmapMutation();
  const { data: plans, refetch } = useMyRoadmapsQuery();

  const onGenerate = async () => {
    if (!goal.trim()) return;
    try {
      const createdPlan = await generate({ goal: goal.trim(), durationDays }).unwrap();
      setGoal("");
      if (createdPlan?._id) {
        setExpandedPlan(createdPlan._id);
      }
      refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      // surfaced below
    }
  };

  const handleToggleTask = (planId: string, taskKey: string, nextCompleted: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    toggleTask({ id: planId, taskKey, completed: nextCompleted });
  };

  const handleDeletePlan = (plan: LearningPlan) => {
    Alert.alert("Delete roadmap", `Remove "${plan.goal}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteRoadmap(plan._id).unwrap();
            if (expandedPlan === plan._id) setExpandedPlan(null);
            toast.show("Roadmap deleted", "success");
          } catch {
            toast.show("Could not delete roadmap", "error");
          }
        },
      },
    ]);
  };

  const serverError = (() => {
    if (!error) return undefined;
    if ("data" in error && error.data && typeof error.data === "object" && "message" in error.data) {
      return String((error.data as { message?: unknown }).message);
    }
    if ("error" in error && typeof error.error === "string") {
      const errStr = error.error.toLowerCase();
      if (errStr.includes("abort") || errStr.includes("timeout")) {
        return "Roadmap generation timed out. Please try again.";
      }
      return error.error;
    }
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
    return "Failed to generate roadmap. Please check your connection and try again.";
  })();

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="chat" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.headerBlock}>
            <View style={[styles.headerBadge, { backgroundColor: colors.primaryMuted }]}>
              <Feather name="map" size={14} color={colors.primary} />
              <Text style={[typography.small, { color: colors.primary }]}>Study Planner</Text>
            </View>
            <Text style={[typography.h2, { color: colors.text, marginTop: spacing.sm }]}>
              Learning Roadmap
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: 4 }]}>
              Set your target skill and timeline to generate a week-by-week plan.
            </Text>
          </View>

          {/* Input */}
          <View style={[styles.inputCard, getShadow(colors, "sm"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextField
              label="What do you want to learn?"
              placeholder="e.g. Become a React Native developer"
              value={goal}
              onChangeText={setGoal}
              autoCapitalize="sentences"
            />

            <View>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                How long do you want to learn?
              </Text>
              <View style={styles.durationRow}>
                {DURATION_OPTIONS.map((days) => (
                  <Chip
                    key={days}
                    label={`${days}d`}
                    selected={durationDays === days}
                    onPress={() => setDurationDays(days)}
                  />
                ))}
              </View>
            </View>

            {serverError ? (
              <View style={[styles.errorBox, { backgroundColor: colors.danger + "12" }]}>
                <Feather name="alert-circle" size={14} color={colors.danger} />
                <Text style={[typography.caption, { color: colors.danger, marginLeft: spacing.sm, flex: 1 }]}>
                  {serverError}
                </Text>
              </View>
            ) : null}

            <Button
              label={isLoading ? "Crafting Your Roadmap..." : "Build My Roadmap"}
              onPress={onGenerate}
              loading={isLoading}
              disabled={isLoading || !goal.trim()}
              style={styles.primaryAction}
              icon={!isLoading ? <Feather name="zap" size={18} color="#FFFFFF" /> : undefined}
            />
          </View>

          {/* Roadmaps */}
          <View>
            <Text style={[typography.h3, { color: colors.text, marginTop: spacing.xl, marginBottom: spacing.md }]}>
              Your Roadmaps
            </Text>

            {plans && plans.length > 0 ? (
              plans.map((plan) => (
                <RoadmapCard
                  key={plan._id}
                  plan={plan}
                  expanded={expandedPlan === plan._id}
                  onToggle={() =>
                    setExpandedPlan(expandedPlan === plan._id ? null : plan._id)
                  }
                  onToggleTask={(taskKey, completed) =>
                    handleToggleTask(plan._id, taskKey, completed)
                  }
                  onDelete={() => handleDeletePlan(plan)}
                />
              ))
            ) : (
              <EmptyState
                icon="map"
                title="No roadmaps yet"
                subtitle="Describe your learning goal above to generate your first roadmap."
              />
            )}
          </View>

          <View style={{ height: spacing.xxl }} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function RoadmapCard({
  plan,
  expanded,
  onToggle,
  onToggleTask,
  onDelete,
}: {
  plan: LearningPlan;
  expanded: boolean;
  onToggle: () => void;
  onToggleTask: (taskKey: string, completed: boolean) => void;
  onDelete: () => void;
}) {
  const { colors } = useTheme();
  const completedSet = new Set(plan.completedTasks ?? []);
  const totalTasks = plan.weeks.reduce((sum, w) => sum + w.dailyTasks.length, 0);
  const completedCount = plan.weeks.reduce(
    (sum, w) =>
      sum + w.dailyTasks.filter((_, i) => completedSet.has(`${w.week}:${i}`)).length,
    0
  );
  const progress = totalTasks > 0 ? completedCount / totalTasks : 0;

  return (
    <View style={[styles.planCard, getShadow(colors, "sm"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable onPress={onToggle}>
        <View style={styles.planHeader}>
          <View style={styles.planInfo}>
            <Text style={[typography.bodyMedium, { color: colors.text, fontWeight: "600" }]} numberOfLines={expanded ? undefined : 2}>
              {plan.goal}
            </Text>
            <View style={styles.planMeta}>
              <View style={[styles.metaBadge, { backgroundColor: colors.primaryMuted }]}>
                <Feather name="calendar" size={12} color={colors.primary} />
                <Text style={[typography.tiny, { color: colors.primary }]}>
                  {plan.weeks.length} weeks
                </Text>
              </View>
              <View style={[styles.metaBadge, { backgroundColor: colors.surfaceMuted }]}>
                <Feather name="clock" size={12} color={colors.textMuted} />
                <Text style={[typography.tiny, { color: colors.textMuted }]}>
                  {plan.durationDays} days
                </Text>
              </View>
              {totalTasks > 0 ? (
                <View style={[styles.metaBadge, { backgroundColor: colors.success + "15" }]}>
                  <Feather name="check-circle" size={12} color={colors.success} />
                  <Text style={[typography.tiny, { color: colors.success }]}>
                    {completedCount}/{totalTasks}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.planActions}>
            <Pressable
              onPress={onDelete}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Delete roadmap"
              style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1, padding: 4 }]}
            >
              <Feather name="trash-2" size={16} color={colors.textMuted} />
            </Pressable>
            <Feather
              name={expanded ? "chevron-up" : "chevron-down"}
              size={20}
              color={colors.textMuted}
            />
          </View>
        </View>

        {totalTasks > 0 ? (
          <ProgressBar progress={progress} height={6} style={{ marginTop: spacing.md }} />
        ) : null}
      </Pressable>

      {/* Expanded Timeline */}
      {expanded ? (
        <View style={[styles.timeline, { borderTopColor: colors.border }]}>
          {plan.weeks.map((week, idx) => {
            const weekDone =
              week.dailyTasks.length > 0 &&
              week.dailyTasks.every((_, i) => completedSet.has(`${week.week}:${i}`));

            return (
              <View key={week.week} style={styles.timelineItem}>
                <View style={styles.timelineLeft}>
                  <View
                    style={[
                      styles.timelineDot,
                      {
                        backgroundColor: weekDone ? colors.success : colors.primary,
                      },
                    ]}
                  />
                  {idx < plan.weeks.length - 1 ? (
                    <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
                  ) : null}
                </View>
                <View style={styles.timelineContent}>
                  <Text style={[typography.caption, { color: weekDone ? colors.success : colors.primary, fontWeight: "700" }]}>
                    Week {week.week}
                  </Text>
                  <Text style={[typography.bodyMedium, { color: colors.text, marginTop: 2, fontWeight: "600" }]}>
                    {week.title}
                  </Text>
                  {week.dailyTasks.length > 0 ? (
                    <View style={styles.taskList}>
                      {week.dailyTasks.map((task, i) => {
                        const taskKey = `${week.week}:${i}`;
                        const isDone = completedSet.has(taskKey);
                        return (
                          <Pressable
                            key={taskKey}
                            onPress={() => onToggleTask(taskKey, !isDone)}
                            style={({ pressed }) => [
                              styles.taskRow,
                              { opacity: pressed ? 0.75 : 1 },
                            ]}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: isDone }}
                          >
                            <View
                              style={[
                                styles.checkbox,
                                {
                                  borderColor: isDone ? colors.success : colors.border,
                                  backgroundColor: isDone ? colors.success : "transparent",
                                },
                              ]}
                            >
                              {isDone ? <Feather name="check" size={11} color="#FFFFFF" /> : null}
                            </View>
                            <Text
                              style={[
                                typography.caption,
                                {
                                  color: isDone ? colors.textMuted : colors.text,
                                  textDecorationLine: isDone ? "line-through" : "none",
                                  marginLeft: spacing.sm,
                                  flex: 1,
                                },
                              ]}
                            >
                              {task}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                  {week.milestone ? (
                    <View style={[styles.milestoneBadge, { backgroundColor: colors.warning + "15" }]}>
                      <Feather name="flag" size={12} color={colors.warning} />
                      <Text style={[typography.tiny, { color: colors.warning, marginLeft: 4, flexShrink: 1 }]}>
                        {week.milestone}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },

  headerBlock: {
    marginBottom: spacing.xs,
  },
  headerBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.full,
  },

  inputCard: {
    marginTop: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  primaryAction: {
    marginTop: spacing.xs,
    width: "100%",
  },
  durationRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
    flexWrap: "wrap",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.xs,
  },

  planCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  planInfo: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  planActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  planMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.full,
    gap: 4,
  },

  timeline: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timelineItem: {
    flexDirection: "row",
  },
  timelineLeft: {
    width: 24,
    alignItems: "center",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
    marginBottom: -4,
  },
  timelineContent: {
    flex: 1,
    marginLeft: spacing.sm,
    paddingBottom: spacing.lg,
  },
  taskList: {
    marginTop: spacing.sm,
    gap: 10,
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  milestoneBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
    marginTop: spacing.sm + 2,
  },
});
