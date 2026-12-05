import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Linking,
  Platform,
  Modal,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeProvider";
import { spacing, typography, radii } from "@/theme/tokens";
import { getShadow } from "@/theme/shadows";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { TextField } from "@/components/TextField";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";
import { Divider } from "@/components/Divider";
import { LocationMap } from "@/components/LocationMap";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useToast } from "@/components/Toast";
import { useGetBookingQuery, useUpdateBookingStatusMutation } from "@/redux/api/bookingsApi";
import { useSummarizeChatMutation, ChatSummary } from "@/redux/api/aiApi";
import { useAppSelector } from "@/hooks/redux";
import { Skill, User } from "@/types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BookingsStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<BookingsStackParamList, "BookingDetail">;

const CANCEL_REASONS = [
  "Schedule conflict",
  "Rescheduling to another time",
  "Personal emergency",
];

export function BookingDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const toast = useToast();
  const { bookingId } = route.params;
  const currentUser = useAppSelector((s) => s.auth.user);
  const { data: booking, isLoading } = useGetBookingQuery(bookingId, {
    pollingInterval: 60000,
  });
  const [updateStatus, { isLoading: isUpdating }] = useUpdateBookingStatusMutation();
  const [summarizeChat, { isLoading: isSummarizing }] = useSummarizeChatMutation();

  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [summary, setSummary] = useState<ChatSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  if (isLoading || !booking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const skill = typeof booking.skill === "object" ? (booking.skill as Skill) : null;
  const mentor = typeof booking.mentor === "object" ? (booking.mentor as User) : null;
  const learner = typeof booking.learner === "object" ? (booking.learner as User) : null;
  const isMentor = (mentor?.id ?? mentor?._id) === (currentUser?.id ?? currentUser?._id);
  const otherParty = isMentor ? learner : mentor;

  const act = async (status: "confirmed" | "completed" | "cancelled", reason?: string) => {
    try {
      await updateStatus({
        id: booking._id,
        status,
        ...(reason ? { cancelReason: reason } : {}),
      }).unwrap();
      toast.show(
        status === "confirmed"
          ? "Booking confirmed"
          : status === "completed"
          ? "Session marked complete"
          : "Booking cancelled",
        "success"
      );
      if (status === "cancelled") {
        setCancelModalVisible(false);
        setCancelReason("");
      }
    } catch (err: any) {
      toast.show(err?.data?.message ?? "Could not update booking", "error");
    }
  };

  const handleGenerateSummary = async () => {
    setSummaryError(null);
    try {
      const res = await summarizeChat({ bookingId: booking._id }).unwrap();
      setSummary(res);
    } catch (err: any) {
      setSummaryError(err?.data?.message ?? "Could not generate session summary.");
    }
  };

  const openChat = () => {
    if (!otherParty) return;
    const otherId = otherParty.id ?? otherParty._id;
    navigation.getParent()?.navigate("ChatTab", {
      screen: "Conversation",
      params: {
        userId: otherId,
        userName: otherParty.name,
        userAvatar: otherParty.avatarUrl,
      },
    });
  };

  const scheduledDate = new Date(booking.scheduledAt);
  const sessionStart = scheduledDate.getTime();
  const sessionEnd = sessionStart + booking.durationMinutes * 60 * 1000;
  const joinOpensAt = sessionStart - 15 * 60 * 1000;
  const now = Date.now();
  const canJoinMeeting =
    booking.status === "confirmed" &&
    booking.mode === "online" &&
    now >= joinOpensAt &&
    now <= sessionEnd;
  const meetingPending =
    booking.status === "confirmed" &&
    booking.mode === "online" &&
    now < joinOpensAt;

  const bookingLoc = booking.location;
  const directionsUrl = bookingLoc
    ? Platform.select({
        ios: `http://maps.apple.com/?daddr=${bookingLoc.coordinates[1]},${bookingLoc.coordinates[0]}`,
        default: `https://www.google.com/maps/dir/?api=1&destination=${bookingLoc.coordinates[1]},${bookingLoc.coordinates[0]}`,
      })
    : undefined;

  return (
    <View style={styles.flex}>
      <ScreenBackground mood="chat" />
      <Animated.View entering={FadeIn.duration(350)} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Card */}
          <View style={[styles.headerCard, getShadow(colors, "sm"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.headerTop}>
              <Text style={[typography.h2, { color: colors.text, flex: 1 }]}>
                {skill?.title ?? "Session"}
              </Text>
              <StatusBadge status={booking.status} />
            </View>

            <Divider style={{ marginVertical: spacing.md }} />

            <View style={styles.infoGrid}>
              <InfoItem icon="calendar" label="Date" value={scheduledDate.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} colors={colors} />
              <InfoItem icon="clock" label="Time" value={scheduledDate.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })} colors={colors} />
              <InfoItem icon={booking.mode === "online" ? "video" : "map-pin"} label="Mode" value={booking.mode} colors={colors} />
              <InfoItem icon="timer" label="Duration" value={`${booking.durationMinutes} min`} colors={colors} />
            </View>
          </View>

          {/* Cancellation Reason */}
          {booking.status === "cancelled" && booking.cancelReason ? (
            <View style={[styles.reasonCard, { backgroundColor: colors.danger + "10", borderColor: colors.danger + "30" }]}>
              <Feather name="info" size={16} color={colors.danger} />
              <View style={{ flex: 1 }}>
                <Text style={[typography.small, { color: colors.danger }]}>Cancellation reason</Text>
                <Text style={[typography.bodySmall, { color: colors.text, marginTop: 2 }]}>
                  {booking.cancelReason}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Participants */}
          <View style={[styles.participantsCard, getShadow(colors, "sm"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.participantsHeader}>
              <Text style={[typography.h4, { color: colors.text }]}>Participants</Text>
              {otherParty ? (
                <Pressable onPress={openChat} style={styles.chatLink} hitSlop={8}>
                  <Feather name="message-circle" size={15} color={colors.primary} />
                  <Text style={[typography.caption, { color: colors.primary, fontWeight: "600" }]}>
                    Message
                  </Text>
                </Pressable>
              ) : null}
            </View>
            {mentor ? (
              <View style={styles.participantRow}>
                <Avatar uri={mentor.avatarUrl} name={mentor.name} size={44} />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[typography.bodyMedium, { color: colors.text }]}>{mentor.name}</Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>Mentor</Text>
                </View>
              </View>
            ) : null}
            {mentor && learner ? <Divider style={{ marginVertical: spacing.md }} /> : null}
            {learner ? (
              <View style={styles.participantRow}>
                <Avatar uri={learner.avatarUrl} name={learner.name} size={44} />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[typography.bodyMedium, { color: colors.text }]}>{learner.name}</Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>Learner</Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Offline Location */}
          {booking.mode === "offline" && bookingLoc ? (
            <View style={[styles.participantsCard, getShadow(colors, "sm"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[typography.h4, { color: colors.text, marginBottom: spacing.md }]}>
                Meeting Location
              </Text>
              {bookingLoc.label ? (
                <Text style={[typography.bodySmall, { color: colors.textMuted, marginBottom: spacing.sm }]}>
                  {bookingLoc.label}
                </Text>
              ) : null}
              <LocationMap
                initial={{
                  latitude: bookingLoc.coordinates[1],
                  longitude: bookingLoc.coordinates[0],
                }}
                interactive={false}
                height={180}
              />
              {directionsUrl ? (
                <Button
                  label="Get Directions"
                  variant="outline"
                  onPress={() => Linking.openURL(directionsUrl)}
                  icon={<Feather name="navigation" size={18} color={colors.primary} />}
                  style={{ marginTop: spacing.md }}
                />
              ) : null}
            </View>
          ) : null}

          {/* AI Session Summary (Completed Bookings) */}
          {booking.status === "completed" ? (
            <View style={[styles.participantsCard, getShadow(colors, "sm"), { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.summaryHeader}>
                <View style={[styles.summaryBadge, { backgroundColor: colors.primaryMuted }]}>
                  <Feather name="file-text" size={14} color={colors.primary} />
                  <Text style={[typography.small, { color: colors.primary }]}>Session Notes</Text>
                </View>
                {summary ? (
                  <Pressable onPress={handleGenerateSummary} disabled={isSummarizing} hitSlop={8}>
                    <Text style={[typography.caption, { color: colors.primary, fontWeight: "600" }]}>
                      {isSummarizing ? "Refreshing..." : "Refresh"}
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {summary ? (
                <View style={styles.summaryBody}>
                  {summary.notes ? (
                    <Text style={[typography.bodySmall, { color: colors.text, lineHeight: 20 }]}>
                      {summary.notes}
                    </Text>
                  ) : null}

                  {summary.keyConcepts.length > 0 ? (
                    <SummaryList title="Key Concepts" items={summary.keyConcepts} icon="bookmark" colors={colors} />
                  ) : null}

                  {summary.homework.length > 0 ? (
                    <SummaryList title="Action Items" items={summary.homework} icon="check-square" colors={colors} />
                  ) : null}

                  {summary.nextSessionGoals.length > 0 ? (
                    <SummaryList title="Next Session Goals" items={summary.nextSessionGoals} icon="flag" colors={colors} />
                  ) : null}
                </View>
              ) : (
                <>
                  <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: spacing.xs }]}>
                    Summarize your session chat into key takeaways, action items, and next goals.
                  </Text>
                  {summaryError ? (
                    <Text style={[typography.caption, { color: colors.danger, marginTop: spacing.sm }]}>
                      {summaryError}
                    </Text>
                  ) : null}
                  <Button
                    label={isSummarizing ? "Summarizing..." : "Generate AI Session Summary"}
                    variant="outline"
                    onPress={handleGenerateSummary}
                    loading={isSummarizing}
                    icon={!isSummarizing ? <Feather name="cpu" size={16} color={colors.primary} /> : undefined}
                    style={{ marginTop: spacing.md }}
                  />
                </>
              )}
            </View>
          ) : null}

          {/* Actions */}
          <View style={{ marginTop: spacing.xl }}>
            {canJoinMeeting ? (
              <Button
                label="Join Online Meeting"
                onPress={() =>
                  navigation.navigate("BookingVideoCall", {
                    bookingId: booking._id,
                    userName: otherParty?.name,
                  })
                }
              />
            ) : null}
            {meetingPending ? (
              <View style={[styles.notice, { backgroundColor: colors.primaryMuted }]}>
                <Feather name="video" size={16} color={colors.primary} />
                <Text style={[typography.caption, { color: colors.primary, flex: 1 }]}>
                  Meeting opens 15 minutes before the start time.
                </Text>
              </View>
            ) : null}
            {booking.status === "expired" ? (
              <View style={[styles.notice, { backgroundColor: colors.textMuted + "18" }]}>
                <Feather name="alert-circle" size={16} color={colors.textMuted} />
                <Text style={[typography.caption, { color: colors.textMuted, flex: 1 }]}>
                  This meeting time has passed.
                </Text>
              </View>
            ) : null}
            {isMentor && booking.status === "pending" ? (
              <Button label="Confirm Booking" onPress={() => act("confirmed")} loading={isUpdating} />
            ) : null}
            {isMentor && (booking.status === "confirmed" || booking.status === "expired") ? (
              <Button
                label="Mark as Completed"
                onPress={() => act("completed")}
                loading={isUpdating}
                variant={canJoinMeeting ? "outline" : "primary"}
                style={canJoinMeeting ? { marginTop: spacing.sm } : undefined}
              />
            ) : null}
            {(booking.status === "pending" || booking.status === "confirmed") ? (
              <Button
                label="Cancel Booking"
                variant="outline"
                onPress={() => setCancelModalVisible(true)}
                disabled={isUpdating}
                style={{ marginTop: spacing.sm }}
              />
            ) : null}
            {!isMentor && booking.status === "completed" ? (
              <Button
                label="Leave a Review"
                onPress={() => navigation.navigate("LeaveReview", { bookingId: booking._id })}
              />
            ) : null}
          </View>

          <View style={{ height: spacing.xxl }} />
        </ScrollView>
      </Animated.View>

      {/* Cancel Confirmation Modal */}
      <Modal
        visible={cancelModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelModalVisible(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[typography.h3, { color: colors.text }]}>Cancel this booking?</Text>
            <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: spacing.xs }]}>
              Let the other person know why you need to cancel (optional).
            </Text>

            <View style={styles.reasonChips}>
              {CANCEL_REASONS.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  selected={cancelReason === r}
                  onPress={() => setCancelReason(cancelReason === r ? "" : r)}
                />
              ))}
            </View>

            <TextField
              label="Reason (optional)"
              placeholder="Write a brief reason..."
              value={cancelReason}
              onChangeText={setCancelReason}
              maxLength={300}
              autoCapitalize="sentences"
            />

            <View style={styles.modalActions}>
              <Button
                label="Keep"
                variant="outline"
                onPress={() => setCancelModalVisible(false)}
                disabled={isUpdating}
                style={{ flex: 1 }}
              />
              <Button
                label="Confirm Cancel"
                onPress={() => act("cancelled", cancelReason.trim() || undefined)}
                loading={isUpdating}
                style={{ flex: 1.3 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function SummaryList({
  title,
  items,
  icon,
  colors,
}: {
  title: string;
  items: string[];
  icon: keyof typeof Feather.glyphMap;
  colors: any;
}) {
  return (
    <View style={{ marginTop: spacing.md }}>
      <Text style={[typography.caption, { color: colors.text, fontWeight: "700", marginBottom: 6 }]}>
        {title}
      </Text>
      {items.map((item, idx) => (
        <View key={idx} style={styles.summaryItemRow}>
          <Feather name={icon} size={13} color={colors.primary} style={{ marginTop: 3 }} />
          <Text style={[typography.bodySmall, { color: colors.textMuted, flex: 1 }]}>
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

function InfoItem({ icon, label, value, colors }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={styles.infoItem}>
      <Feather name={icon as any} size={16} color={colors.primary} />
      <View style={{ marginLeft: spacing.sm }}>
        <Text style={[typography.tiny, { color: colors.textMuted, letterSpacing: 0.5 }]}>{label}</Text>
        <Text style={[typography.bodyMedium, { color: colors.text, textTransform: "capitalize" }]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },

  headerCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.lg,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
    width: "45%",
  },

  reasonCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginTop: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },

  participantsCard: {
    marginTop: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  participantsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  chatLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  summaryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  summaryBody: {
    marginTop: spacing.sm,
  },
  summaryItemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginBottom: 4,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },

  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  reasonChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    marginVertical: spacing.md,
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm + 2,
    marginTop: spacing.xs,
  },
});
