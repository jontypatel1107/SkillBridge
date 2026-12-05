import { Types } from "mongoose";
import { Notification, NotificationType } from "../models/Notification";
import { User } from "../models/User";
import { getIO } from "../socket";

interface CreateNotificationInput {
  recipient: Types.ObjectId | string;
  type: NotificationType;
  title: string;
  body: string;
  relatedId?: Types.ObjectId | string;
}

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

export async function sendExpoPushNotifications(
  tokens: string[],
  payload: { title: string; body: string; data?: Record<string, unknown> }
): Promise<string[]> {
  if (tokens.length === 0) return [];

  const messages = tokens.map((to) => ({
    to,
    sound: "default",
    title: payload.title,
    body: payload.body,
    data: payload.data ?? {},
  }));

  const res = await fetch(EXPO_PUSH_ENDPOINT, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messages),
  });

  if (!res.ok) return [];
  const json = (await res.json()) as {
    data?: Array<{ status?: string; details?: { error?: string } }>;
  };

  const stale: string[] = [];
  if (Array.isArray(json.data)) {
    json.data.forEach((ticket, idx) => {
      if (ticket?.status === "error" && ticket?.details?.error === "DeviceNotRegistered") {
        stale.push(tokens[idx]);
      }
    });
  }
  return stale;
}

async function dispatchPushForUser(
  recipientId: Types.ObjectId | string,
  payload: { title: string; body: string; data: Record<string, unknown> }
) {
  try {
    const user = await User.findById(recipientId).select("+pushTokens");
    const tokens = user?.pushTokens ?? [];
    if (tokens.length === 0) return;

    const stale = await sendExpoPushNotifications(tokens, payload);
    if (stale.length > 0) {
      await User.findByIdAndUpdate(recipientId, {
        $pull: { pushTokens: { $in: stale } },
      });
    }
  } catch (err) {
    console.error("[notify] push dispatch failed:", err);
  }
}

export async function notify(input: CreateNotificationInput) {
  // Fire-and-forget by design — a notification failing to write should
  // never fail the parent action (booking, review, message, etc).
  try {
    const created = await Notification.create(input);
    getIO()?.to(String(input.recipient)).emit("notification:new", created);

    // Dispatch Expo push asynchronously without blocking the HTTP response.
    void dispatchPushForUser(input.recipient, {
      title: input.title,
      body: input.body,
      data: {
        type: input.type,
        notificationId: created._id.toString(),
        ...(input.relatedId ? { relatedId: String(input.relatedId) } : {}),
      },
    });
  } catch (err) {
    console.error("[notify] failed to create notification:", err);
  }
}
