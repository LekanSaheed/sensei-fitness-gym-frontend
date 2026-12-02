import { LeaderboardPeriod, MemberLeaderboard } from "@/types/Leaderboard";
import {
  ICheckIn,
  PaginatedResponse,
  PaginationQuery,
  ResponseType,
} from "@/types";
import { api } from "../api";
import { formatQuery } from "@/utils";

export enum PlanType {
  Linear = "LINEAR",
  SessionBased = "SESSION_BASED",
}

export enum WeekDay {
  Monday = "Monday",
  Tuesday = "Tuesday",
  Wednesday = "Wednesday",
  Thursday = "Thursday",
  Friday = "Friday",
  Saturday = "Saturday",
  Sunday = "Sunday",
}

export interface ISubscriptionPlan {
  name: string;
  durationInDays: number;
  price: number;
  trainerFee: number;
  description: string;
  isActive: boolean;
  createdBy: string;
  checkInsPerWeek?: number;
  totalCheckIns?: number;
  type: PlanType;
  allowedDays: WeekDay[];
  weekStart: WeekDay;
  _id: string;
  createdAt?: string;
  updatedAt?: string;
}
export type PaymentMode = "gateway" | "admin";

/** "scheduled": paid for, waiting for the running plan to end */
export type SubscriptionStatus = "active" | "expired" | "canceled" | "scheduled";

export interface ISubscription {
  user: string;
  plan: {
    _id: string;
    name: string;
    durationInDays: number;
    price: number;
    trainerFee: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  };
  status: SubscriptionStatus;
  startDate: Date;
  endDate: Date;
  paymentMode: PaymentMode;
  /** null when an admin activated the plan without recording a payment */
  paymentRef: string | null;
  activatedBy?: string;
  planNameSnapshot: string;
  planDurationInDaysSnapshot: number;
  planBasePriceSnapshot: number;
  trainerFeeSnapshot?: number;
  includesTrainer: boolean;
  totalAmount: number;
  signature: string;
  createdAt: string;
  checkInsPerWeek?: number;
  totalCheckIns?: number;
  planType: PlanType;
  allowedDays: WeekDay[];
  weekStart: WeekDay;
  _id: string;
}

const subscriptionApi = api.injectEndpoints({
  endpoints(build) {
    return {
      getPlans: build.query<
        ResponseType<{
          plans: ISubscriptionPlan[];
          registrationFee: number;
        }>,
        null
      >({
        query: () => `/subscriptions/plans`,
      }),
      getActiveSubscription: build.query<ResponseType<ISubscription>, null>({
        query: () => "/subscriptions/active",
      }),
      /** The member's next queued plan (null when none) */
      getUpcomingSubscription: build.query<
        ResponseType<ISubscription | null>,
        null
      >({
        query: () => "/subscriptions/upcoming",
      }),
      subscribe: build.mutation<
        ResponseType<{ authorization_url: string }>,
        { includeTrainer: boolean; plan: string }
      >({
        query: (payload) => ({
          url: `/subscriptions`,
          method: "post",
          body: payload,
        }),
      }),
      activateSub: build.query<
        ResponseType<{
          status: "success" | "failed" | "pending" | "reversed";
          /** true when the plan was queued behind a running one */
          scheduled?: boolean;
          startDate?: string;
          purpose?: "plan" | "event";
          event?: { title: string; slug: string };
          registrationStatus?: string;
        }>,
        string
      >({
        query: (ref) => `/subscriptions/activate?ref=${ref}`,
      }),
      adminRequerySub: build.mutation<
        ResponseType<{ status: "success" | "failed" | "pending" | "reversed" }>,
        string
      >({
        query: (ref) => `/subscriptions/activate?ref=${ref}`,
        invalidatesTags: ["members-sub"],
      }),
      checkIn: build.mutation<
        ResponseType,
        {
          location?: {
            latitude: number;
            longitude: number;
            accuracy: number;
          } | null;
        } | null
      >({
        query: (body) => ({
          url: "/subscriptions/check-ins",
          method: "post",
          body: body || {},
        }),
        invalidatesTags: ["has-checked-in", "leaderboard"],
      }),
      getLeaderboard: build.query<
        ResponseType<MemberLeaderboard>,
        { period: LeaderboardPeriod }
      >({
        query: ({ period }) => `/subscriptions/leaderboard?period=${period}`,
        providesTags: ["leaderboard"],
      }),
      getCheckInLocationRequirement: build.query<
        ResponseType<{ required: boolean; radiusMeters: number }>,
        null
      >({
        query: () => "/subscriptions/check-ins/location-requirement",
        providesTags: ["check-in-location"],
      }),
      checkIfCheckedInToday: build.query<
        ResponseType<{ checkedIn: boolean }>,
        null
      >({
        query: () => "/subscriptions/check-ins/is-checked-in-today",

        providesTags: ["has-checked-in"],
      }),
      getCheckInAnalytics: build.query<
        ResponseType<{
          totalOnSub: number;
          currentSessionWeek: number;
          totalCheckIns: number;
        }>,
        null
      >({
        query: () => "/subscriptions/check-ins/analytics",
        providesTags: ["has-checked-in"],
      }),
      getRecentCheckIns: build.query<PaginatedResponse<ICheckIn[]>, null>({
        query: () => `/subscriptions/check-ins?page=1&limit=${15}`,
        providesTags: ["has-checked-in"],
      }),
      getCheckInHistory: build.infiniteQuery<
        PaginatedResponse<ICheckIn[]>,
        Omit<PaginationQuery, "page">,
        { page: number }
      >({
        query: ({ pageParam, queryArg }) =>
          `/subscriptions/check-ins?${formatQuery(queryArg)}&${formatQuery(
            pageParam,
          )}`,
        infiniteQueryOptions: {
          initialPageParam: {
            page: 1,
          },
          getNextPageParam(lastPage, allPages, lastPageParam, allPageParams) {
            if (!lastPage?.data?.paginationInfo?.hasNext) return undefined;
            return {
              page: lastPageParam?.page + 1,
            };
          },
        },
        providesTags: ["has-checked-in"],
      }),
      getCheckInsForMonth: build.query<
        ResponseType<{ day: string; type: ICheckIn["checkInType"] }[]>,
        { month: number; year: number }
      >({
        query: ({ month, year }) =>
          `/subscriptions/check-ins/month?month=${month}&year=${year}`,
        providesTags: ["has-checked-in"],
      }),
      getSubscriptionsHistory: build.infiniteQuery<
        PaginatedResponse<ISubscription[]>,
        Omit<PaginationQuery, "page">,
        { page: number }
      >({
        query: ({ pageParam, queryArg }) =>
          `/subscriptions/?${formatQuery(queryArg)}&${formatQuery(pageParam)}`,
        infiniteQueryOptions: {
          initialPageParam: {
            page: 1,
          },
          getNextPageParam(lastPage, allPages, lastPageParam, allPageParams) {
            if (!lastPage?.data?.paginationInfo?.hasNext) return undefined;
            return {
              page: lastPageParam?.page + 1,
            };
          },
        },
        providesTags: ["subscriptions"],
      }),
    };
  },
});

export const {
  useGetPlansQuery,
  useGetActiveSubscriptionQuery,
  useGetUpcomingSubscriptionQuery,
  useSubscribeMutation,
  useActivateSubQuery,
  useCheckInMutation,
  useGetCheckInLocationRequirementQuery,
  useGetLeaderboardQuery,
  useCheckIfCheckedInTodayQuery,
  useGetCheckInAnalyticsQuery,
  useGetRecentCheckInsQuery,
  useGetCheckInHistoryInfiniteQuery,
  useGetCheckInsForMonthQuery,
  useGetSubscriptionsHistoryInfiniteQuery,
  useAdminRequerySubMutation,
} = subscriptionApi;
