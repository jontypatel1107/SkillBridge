import type { SkillCategory, User } from "@/types";

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  VerifyOTP: { email: string; purpose: "forgot-password" };
  ResetPassword: { email: string; code: string };
};

export type HomeStackParamList = {
  HomeFeed: undefined;
  SkillDetail: { skillId: string };
  BookSession: { skillId: string };
  BookingSuccess: { bookingId: string };
  MentorDetail: { username: string; mentor: User };
};

export type ExploreStackParamList = {
  Explore: { category?: SkillCategory } | undefined;
  SkillDetail: { skillId: string };
  BookSession: { skillId: string };
  BookingSuccess: { bookingId: string };
  MentorDetail: { username: string; mentor: User };
};

export type BookingsStackParamList = {
  MyBookings: undefined;
  BookingDetail: { bookingId: string };
  BookingVideoCall: { bookingId: string; userName?: string };
  LeaveReview: { bookingId: string };
};

export type ChatStackParamList = {
  ChatList: undefined;
  Conversation: { userId: string; userName: string; userAvatar?: string };
  VideoCall: { userId: string; userName: string };
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  EditProfile: undefined;
  VerifyEmail: undefined;
  MyListings: undefined;
  CreateSkill: undefined;
  EditSkill: { skillId: string };
  SavedSkills: undefined;
  SkillDetail: { skillId: string };
  MentorDetail: { username: string; mentor: User };
  BookSession: { skillId: string };
  BookingSuccess: { bookingId: string };
  Roadmaps: undefined;
  Leaderboard: undefined;
  Notifications: undefined;
  AdminPanel: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  ExploreTab: undefined;
  BookingsTab: undefined;
  ChatTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  MapPicker: {
    initial?: { latitude: number; longitude: number };
    title?: string;
  };
};
