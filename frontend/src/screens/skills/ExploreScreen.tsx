import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import * as Location from "expo-location";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { SearchBar } from "@/components/SearchBar";
import { Chip } from "@/components/Chip";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonCard } from "@/components/Skeleton";
import { MentorCard } from "@/components/MentorCard";
import { SkillCard } from "@/components/SkillCard";
import { SectionHeader } from "@/components/SectionHeader";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useSearchSkillsQuery } from "@/redux/api/skillsApi";
import { useNearbyMentorsQuery } from "@/redux/api/userApi";
import { useAppSelector } from "@/hooks/redux";
import { usePresence } from "@/hooks/usePresence";
import { Skill, SkillCategory } from "@/types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { ExploreStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<ExploreStackParamList, "Explore">;

const CATEGORIES: { label: string; key: SkillCategory | "all"; icon: string }[] = [
  { label: "All", key: "all", icon: "layers" },
  { label: "Coding", key: "development", icon: "code" },
  { label: "AI/ML", key: "ai", icon: "cpu" },
  { label: "Design", key: "design", icon: "pen-tool" },
  { label: "Music", key: "music", icon: "music" },
  { label: "Fitness", key: "fitness", icon: "activity" },
  { label: "Business", key: "business", icon: "briefcase" },
  { label: "Photo", key: "photography", icon: "camera" },
  { label: "Cooking", key: "cooking", icon: "coffee" },
  { label: "Languages", key: "languages", icon: "globe" },
];

const SORT_OPTIONS: { label: string; value: "newest" | "priceLowHigh" | "priceHighLow" | "topRated" }[] = [
  { label: "Newest", value: "newest" },
  { label: "Price ↑", value: "priceLowHigh" },
  { label: "Price ↓", value: "priceHighLow" },
  { label: "Top Rated", value: "topRated" },
];

export function ExploreScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isOnline } = usePresence();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory | null>(
    route.params?.category ?? null
  );
  const [sort, setSort] = useState<"newest" | "priceLowHigh" | "priceHighLow" | "topRated">("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [appliedMinPrice, setAppliedMinPrice] = useState<number | undefined>(undefined);
  const [appliedMaxPrice, setAppliedMaxPrice] = useState<number | undefined>(undefined);

  const [page, setPage] = useState(1);
  const [allSkills, setAllSkills] = useState<Skill[]>([]);

  useEffect(() => {
    if (route.params?.category !== undefined) {
      setSelectedCategory(route.params.category ?? null);
      setPage(1);
    }
  }, [route.params?.category]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading, isFetching, refetch } = useSearchSkillsQuery({
    q: debouncedQuery || undefined,
    category: selectedCategory ?? undefined,
    sort,
    minPrice: appliedMinPrice,
    maxPrice: appliedMaxPrice,
    page,
  });

  const pagination = data?.pagination;
  const mentors = data?.mentors ?? [];

  const viewer = useAppSelector((s) => s.auth.user);
  const profileLoc = viewer?.location as { coordinates?: [number, number] } | undefined;
  const [deviceLoc, setDeviceLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [preferDevice, setPreferDevice] = useState(false);
  const [locating, setLocating] = useState(false);

  const nearCenter = useMemo(() => {
    if (deviceLoc && preferDevice) return deviceLoc;
    if (profileLoc?.coordinates && profileLoc.coordinates.length === 2) {
      return { lng: profileLoc.coordinates[0], lat: profileLoc.coordinates[1] };
    }
    if (deviceLoc) return deviceLoc;
    return null;
  }, [profileLoc, deviceLoc, preferDevice]);

  const {
    data: nearbyData,
    isLoading: nearbyLoading,
  } = useNearbyMentorsQuery(
    nearCenter ? { ...nearCenter, radiusKm: 25, limit: 20 } : { lng: 0, lat: 0 },
    { skip: !nearCenter }
  );

  const nearbyMentors = (nearbyData?.mentors ?? []).filter(
    (m) => (m.id ?? m._id) !== (viewer?.id ?? viewer?._id)
  );

  const tryDeviceLocation = useCallback(async (force = false) => {
    try {
      setLocating(true);
      if (force) setPreferDevice(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({});
      setDeviceLoc({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    } catch {
      // ignore — fall back to profile location or hidden section
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    if (!profileLoc?.coordinates && !deviceLoc) {
      tryDeviceLocation(false);
    }
  }, [profileLoc, deviceLoc, tryDeviceLocation]);

  useEffect(() => {
    if (page === 1) {
      setAllSkills(data?.skills ?? []);
    } else if (data?.skills) {
      setAllSkills((prev) => [...prev, ...data.skills]);
    }
  }, [data, page]);

  const handleCategoryPress = useCallback((key: SkillCategory) => {
    setSelectedCategory((prev) => (prev === key ? null : key));
    setPage(1);
  }, []);

  const handleSortChange = useCallback((value: typeof sort) => {
    setSort(value);
    setPage(1);
  }, []);

  const handleApplyPrice = useCallback(() => {
    const min = minPrice ? Number(minPrice) : undefined;
    const max = maxPrice ? Number(maxPrice) : undefined;
    setAppliedMinPrice(min);
    setAppliedMaxPrice(max);
    setPage(1);
  }, [minPrice, maxPrice]);

  const handleSearchChange = useCallback((text: string) => {
    setQuery(text);
  }, []);

  const loadMore = useCallback(() => {
    if (!isFetching && pagination && page < pagination.totalPages) {
      setPage((prev) => prev + 1);
    }
  }, [isFetching, pagination, page]);

  const hasActiveFilters = !!selectedCategory || appliedMinPrice !== undefined || appliedMaxPrice !== undefined;

  const resetAllFilters = useCallback(() => {
    setSelectedCategory(null);
    setSort("newest");
    setMinPrice("");
    setMaxPrice("");
    setAppliedMinPrice(undefined);
    setAppliedMaxPrice(undefined);
    setPage(1);
  }, []);

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="explore" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        {/* Compact Functional Header */}
        <View
          style={[
            styles.header,
            {
              paddingTop: Math.max(insets.top, spacing.md) + spacing.sm,
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={styles.titleRow}>
            <Text style={[typography.h2, { color: colors.text }]}>Explore</Text>
            {pagination?.total !== undefined ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {pagination.total} listing{pagination.total === 1 ? "" : "s"}
              </Text>
            ) : null}
          </View>

          <SearchBar
            value={query}
            onChangeText={handleSearchChange}
            placeholder="Search skills, mentors, topics..."
            style={styles.searchBar}
          />

          <View style={styles.toolbarRow}>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={SORT_OPTIONS}
              keyExtractor={(o) => o.value}
              contentContainerStyle={styles.sortRow}
              renderItem={({ item }) => (
                <Chip
                  label={item.label}
                  selected={sort === item.value}
                  onPress={() => handleSortChange(item.value)}
                  style={styles.sortChip}
                />
              )}
            />
            <Pressable
              onPress={() => setShowFilters((v) => !v)}
              style={[
                styles.filterToggle,
                {
                  backgroundColor: hasActiveFilters || showFilters ? colors.primaryMuted : colors.surfaceMuted,
                  borderColor: hasActiveFilters || showFilters ? colors.primary : colors.border,
                },
              ]}
              accessibilityLabel="Toggle price filters"
            >
              <Feather
                name="sliders"
                size={16}
                color={hasActiveFilters || showFilters ? colors.primary : colors.textMuted}
              />
            </Pressable>
          </View>

          {showFilters && (
            <View style={[styles.filterPanel, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
              <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.sm }]}>
                Hourly rate ($/hr)
              </Text>
              <View style={styles.priceRow}>
                <TextInput
                  style={[styles.priceInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                  placeholder="Min"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={minPrice}
                  onChangeText={setMinPrice}
                />
                <Text style={[typography.caption, { color: colors.textMuted }]}>to</Text>
                <TextInput
                  style={[styles.priceInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                  placeholder="Max"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                />
                <Pressable onPress={handleApplyPrice} style={[styles.applyBtn, { backgroundColor: colors.primary }]}>
                  <Feather name="check" size={16} color="#FFFFFF" />
                </Pressable>
                {hasActiveFilters && (
                  <Pressable onPress={resetAllFilters} style={[styles.applyBtn, { backgroundColor: colors.danger + "18" }]}>
                    <Feather name="x" size={16} color={colors.danger} />
                  </Pressable>
                )}
              </View>
            </View>
          )}

          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={CATEGORIES}
            keyExtractor={(c) => c.key}
            contentContainerStyle={styles.chipList}
            renderItem={({ item }) => {
              const isAll = item.label === "All";
              const selected = isAll ? !selectedCategory : selectedCategory === item.key;

              return (
                <Chip
                  label={item.label}
                  selected={selected}
                  onPress={() => {
                    if (isAll) {
                      setSelectedCategory(null);
                      setPage(1);
                    } else {
                      handleCategoryPress(item.key as SkillCategory);
                    }
                  }}
                  icon={
                    <Feather
                      name={item.icon as any}
                      size={13}
                      color={selected ? "#FFFFFF" : colors.textMuted}
                    />
                  }
                />
              );
            }}
          />
        </View>

        {/* Results */}
        {isLoading ? (
          <View style={styles.listContent}>
            <SkeletonCard />
            <SkeletonCard style={{ marginTop: spacing.md }} />
            <SkeletonCard style={{ marginTop: spacing.md }} />
          </View>
        ) : (
          <FlatList
            data={allSkills}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isFetching && page === 1}
                onRefresh={() => {
                  setPage(1);
                  refetch();
                }}
              />
            }
            onEndReached={loadMore}
            onEndReachedThreshold={0.3}
            ListHeaderComponent={
              <>
                {nearCenter && (nearbyMentors.length > 0 || nearbyLoading) ? (
                  <View style={styles.mentorSection}>
                    <SectionHeader
                      title="Nearby mentors"
                      action={locating ? "Locating…" : "Update location"}
                      onAction={locating ? undefined : () => tryDeviceLocation(true)}
                    />
                    {nearbyLoading ? (
                      <View style={styles.nearbyLoader}>
                        <ActivityIndicator size="small" color={colors.primary} />
                      </View>
                    ) : (
                      <FlatList
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        data={nearbyMentors}
                        keyExtractor={(m) => m.id ?? m._id ?? m.username}
                        contentContainerStyle={styles.mentorList}
                        renderItem={({ item }) => {
                          const mId = item.id ?? item._id;
                          const distLabel =
                            item.distanceKm != null
                              ? `${item.distanceKm < 1 ? "<1" : item.distanceKm} km away`
                              : item.location?.city ?? "Nearby";
                          return (
                            <MentorCard
                              mentor={item}
                              online={mId ? isOnline(mId) : undefined}
                              subtitle={distLabel}
                              onPress={() =>
                                navigation.navigate("MentorDetail", {
                                  username: item.username,
                                  mentor: item,
                                })
                              }
                            />
                          );
                        }}
                      />
                    )}
                  </View>
                ) : null}

                {mentors.length > 0 ? (
                  <View style={styles.mentorSection}>
                    <SectionHeader title="Mentors" />
                    <FlatList
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      data={mentors}
                      keyExtractor={(m) => m.id ?? m._id ?? m.username}
                      contentContainerStyle={styles.mentorList}
                      renderItem={({ item }) => {
                        const mId = item.id ?? item._id;
                        return (
                          <MentorCard
                            mentor={item}
                            online={mId ? isOnline(mId) : undefined}
                            onPress={() =>
                              navigation.navigate("MentorDetail", {
                                username: item.username,
                                mentor: item,
                              })
                            }
                          />
                        );
                      }}
                    />
                  </View>
                ) : null}

                {hasActiveFilters || debouncedQuery ? (
                  <View style={styles.resultInfo}>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {pagination?.total ?? allSkills.length} result{(pagination?.total ?? allSkills.length) !== 1 ? "s" : ""} found
                    </Text>
                  </View>
                ) : null}
              </>
            }
            ListEmptyComponent={
              mentors.length === 0 ? (
                <EmptyState
                  icon="search"
                  title="No matches found"
                  subtitle="Try a different search term or adjust your filters."
                  action={
                    hasActiveFilters ? (
                      <Chip label="Clear filters" onPress={resetAllFilters} />
                    ) : undefined
                  }
                />
              ) : null
            }
            ListFooterComponent={
              isFetching && page > 1 ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[typography.caption, { color: colors.textMuted, marginLeft: spacing.sm }]}>
                    Loading more...
                  </Text>
                </View>
              ) : pagination && page >= pagination.totalPages && allSkills.length > 0 ? (
                <Text style={[typography.caption, { color: colors.textMuted, textAlign: "center", marginTop: spacing.md }]}>
                  You've reached the end
                </Text>
              ) : null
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm + 4,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: spacing.sm + 2,
  },
  searchBar: {
    marginTop: 0,
  },
  toolbarRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.sm + 4,
  },
  sortRow: {
    gap: spacing.xs + 2,
    paddingRight: spacing.sm,
  },
  sortChip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    minHeight: 34,
  },
  filterToggle: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginLeft: spacing.sm,
  },
  filterPanel: {
    marginTop: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  priceInput: {
    flex: 1,
    height: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    ...typography.bodySmall,
  },
  applyBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  chipList: {
    gap: spacing.xs + 2,
    marginTop: spacing.sm + 4,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  resultInfo: {
    marginBottom: spacing.sm + 4,
  },
  mentorSection: {
    marginBottom: spacing.md,
  },
  mentorList: {
    gap: spacing.sm + 4,
    paddingRight: spacing.lg,
    marginBottom: spacing.xs,
  },
  nearbyLoader: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
  },
  footerLoader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
  },
});
