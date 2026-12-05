import { api } from "./baseApi";
import { ApiSuccess, UserRole } from "@/types";

export interface AdminAnalytics {
  totalUsers: number;
  totalMentors: number;
  totalStudents: number;
  totalSkills: number;
  totalBookings: number;
  bookingsByStatus: Record<string, number>;
  totalReviews: number;
}

export interface AdminUser {
  _id: string;
  id?: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  isVerified: boolean;
  isSuspended: boolean;
  rating?: number;
  ratingCount?: number;
  createdAt: string;
}

interface ListUsersParams {
  role?: UserRole;
  suspended?: boolean;
  q?: string;
  page?: number;
  limit?: number;
}

interface UsersPage {
  users: AdminUser[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export const adminApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAdminAnalytics: builder.query<AdminAnalytics, void>({
      query: () => "/admin/analytics",
      transformResponse: (res: ApiSuccess<AdminAnalytics>) => res.data,
      providesTags: ["Admin"],
    }),
    listAdminUsers: builder.query<UsersPage, ListUsersParams | void>({
      query: (params) => ({ url: "/admin/users", params: params ?? {} }),
      transformResponse: (res: ApiSuccess<UsersPage>) => res.data,
      providesTags: ["Admin"],
    }),
    verifyMentor: builder.mutation<AdminUser, string>({
      query: (id) => ({ url: `/admin/users/${id}/verify-mentor`, method: "PATCH" }),
      transformResponse: (res: ApiSuccess<{ user: AdminUser }>) => res.data.user,
      invalidatesTags: ["Admin", "User"],
    }),
    setUserSuspended: builder.mutation<AdminUser, { id: string; suspended: boolean }>({
      query: ({ id, suspended }) => ({
        url: `/admin/users/${id}/suspend`,
        method: "PATCH",
        body: { suspended },
      }),
      transformResponse: (res: ApiSuccess<{ user: AdminUser }>) => res.data.user,
      invalidatesTags: ["Admin", "User"],
    }),
  }),
});

export const {
  useGetAdminAnalyticsQuery,
  useListAdminUsersQuery,
  useVerifyMentorMutation,
  useSetUserSuspendedMutation,
} = adminApi;
