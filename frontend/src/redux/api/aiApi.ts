import { api } from "./baseApi";
import { ApiSuccess, Skill, User } from "@/types";

export interface RoadmapWeek {
  week: number;
  title: string;
  dailyTasks: string[];
  resources: string[];
  milestone: string;
}

export interface LearningPlan {
  _id: string;
  goal: string;
  durationDays: number;
  weeks: RoadmapWeek[];
  completedTasks?: string[];
  createdAt: string;
}

export interface ChatSummary {
  keyConcepts: string[];
  notes: string;
  homework: string[];
  nextSessionGoals: string[];
}

export const aiApi = api.injectEndpoints({
  endpoints: (builder) => ({
    generateRoadmap: builder.mutation<LearningPlan, { goal: string; durationDays?: number }>({
      query: (body) => ({ url: "/ai/roadmap", method: "POST", body }),
      extraOptions: { timeout: 60000, maxRetries: 0 },
      invalidatesTags: ["Roadmap"],
      transformResponse: (res: ApiSuccess<{ plan: LearningPlan }>) => res.data.plan,
    }),
    myRoadmaps: builder.query<LearningPlan[], void>({
      query: () => "/ai/roadmap/mine",
      providesTags: ["Roadmap"],
      transformResponse: (res: ApiSuccess<{ plans: LearningPlan[] }>) => res.data.plans,
    }),
    toggleRoadmapTask: builder.mutation<
      LearningPlan,
      { id: string; taskKey: string; completed: boolean }
    >({
      query: ({ id, taskKey, completed }) => ({
        url: `/ai/roadmap/${id}/task`,
        method: "PATCH",
        body: { taskKey, completed },
      }),
      transformResponse: (res: ApiSuccess<{ plan: LearningPlan }>) => res.data.plan,
      async onQueryStarted({ id, taskKey, completed }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          aiApi.util.updateQueryData("myRoadmaps", undefined, (draft) => {
            const plan = draft.find((p) => p._id === id);
            if (!plan) return;
            const current = plan.completedTasks ?? [];
            if (completed) {
              if (!current.includes(taskKey)) current.push(taskKey);
              plan.completedTasks = current;
            } else {
              plan.completedTasks = current.filter((k) => k !== taskKey);
            }
          })
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            aiApi.util.updateQueryData("myRoadmaps", undefined, (draft) => {
              const idx = draft.findIndex((p) => p._id === id);
              if (idx !== -1 && data) draft[idx] = data;
            })
          );
        } catch {
          patch.undo();
        }
      },
    }),
    deleteRoadmap: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/ai/roadmap/${id}`, method: "DELETE" }),
      invalidatesTags: ["Roadmap"],
      transformResponse: (res: ApiSuccess<{ message: string }>) => res.data,
    }),
    summarizeChat: builder.mutation<ChatSummary, { bookingId: string }>({
      query: (body) => ({ url: "/ai/chat-summary", method: "POST", body }),
      extraOptions: { timeout: 45000, maxRetries: 0 },
      transformResponse: (res: ApiSuccess<{ summary: ChatSummary }>) => res.data.summary,
    }),
    recommendedMentors: builder.query<User[], void>({
      query: () => "/ai/recommend-mentors",
      transformResponse: (res: ApiSuccess<{ mentors: User[] }>) => res.data.mentors,
    }),
    suggestedSkills: builder.query<Skill[], void>({
      query: () => "/ai/suggest-skills",
      transformResponse: (res: ApiSuccess<{ suggestions: Skill[] }>) => res.data.suggestions,
    }),
  }),
});

export const {
  useGenerateRoadmapMutation,
  useMyRoadmapsQuery,
  useToggleRoadmapTaskMutation,
  useDeleteRoadmapMutation,
  useSummarizeChatMutation,
  useRecommendedMentorsQuery,
  useSuggestedSkillsQuery,
} = aiApi;
