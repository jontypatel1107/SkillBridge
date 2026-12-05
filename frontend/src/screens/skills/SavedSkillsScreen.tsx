import React from "react";
import { View, FlatList, StyleSheet, RefreshControl } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";
import { SkillCard } from "@/components/SkillCard";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonCard } from "@/components/Skeleton";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useSavedSkillsQuery } from "@/redux/api/skillsApi";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { ProfileStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<ProfileStackParamList, "SavedSkills">;

export function SavedSkillsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { data: skills, isLoading, isFetching, refetch } = useSavedSkillsQuery();

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="explore" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        {isLoading ? (
          <View style={styles.listContent}>
            <SkeletonCard />
            <SkeletonCard style={{ marginTop: spacing.md }} />
          </View>
        ) : (
          <FlatList
            data={skills ?? []}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} />
            }
            ListEmptyComponent={
              <EmptyState
                icon="bookmark"
                title="No saved skills yet"
                subtitle="Bookmark skills while browsing to compare mentors and book later."
                action={
                  <Button
                    label="Explore Skills"
                    variant="outline"
                    onPress={() => navigation.getParent()?.navigate("ExploreTab")}
                  />
                }
              />
            }
            renderItem={({ item }) => (
              <SkillCard
                skill={item}
                style={{ marginBottom: spacing.sm + 4 }}
                onPress={() => navigation.navigate("SkillDetail", { skillId: item._id })}
              />
            )}
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
});
