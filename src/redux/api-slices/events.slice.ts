import { PaginatedResponse, ResponseType } from "@/types";
import {
  AdminEvent,
  AttendMethod,
  EventHelper,
  EventInput,
  EventRegistration,
  HelperAccess,
  MyRegistration,
  PublicEvent,
} from "@/types/Event";
import { formatQuery } from "@/utils";
import { api } from "../api";

const eventsApi = api.injectEndpoints({
  endpoints(build) {
    return {
      /* ------------------------ website & members ------------------------ */
      getUpcomingEvents: build.query<
        ResponseType<{ total: number; events: PublicEvent[] }>,
        { limit: number }
      >({
        query: ({ limit }) => `/events?limit=${limit}`,
        providesTags: ["events"],
      }),
      getMyRegistrations: build.query<ResponseType<MyRegistration[]>, null>({
        query: () => "/events/registrations/mine",
        providesTags: ["my-events"],
      }),
      registerForEvent: build.mutation<
        ResponseType<{
          status: "pending" | "confirmed";
          ticketCode: string | null;
          authorizationUrl: string | null;
        }>,
        {
          id: string;
          expectedFee: number;
          forSomeoneElse?: boolean;
          name?: string;
          email?: string;
          phone?: string;
        }
      >({
        query: ({ id, ...body }) => ({
          url: `/events/${id}/register`,
          method: "post",
          body,
        }),
        invalidatesTags: ["events", "my-events"],
      }),

      /* ------------------------------ admin ------------------------------ */
      getAdminEvents: build.query<
        ResponseType<AdminEvent[]>,
        { view: "upcoming" | "past" }
      >({
        query: ({ view }) => `/admin/events?view=${view}`,
        providesTags: ["events"],
      }),
      getAdminEvent: build.query<ResponseType<AdminEvent>, string>({
        query: (id) => `/admin/events/${id}`,
        providesTags: ["events"],
      }),
      createEvent: build.mutation<ResponseType<AdminEvent>, EventInput>({
        query: (body) => ({ url: "/admin/events", method: "post", body }),
        invalidatesTags: ["events"],
      }),
      updateEvent: build.mutation<
        ResponseType<AdminEvent>,
        { id: string; body: EventInput }
      >({
        query: ({ id, body }) => ({
          url: `/admin/events/${id}`,
          method: "put",
          body,
        }),
        invalidatesTags: ["events"],
      }),
      cancelEvent: build.mutation<ResponseType, string>({
        query: (id) => ({ url: `/admin/events/${id}/cancel`, method: "post" }),
        invalidatesTags: ["events", "event-registrations"],
      }),
      deleteEvent: build.mutation<ResponseType, string>({
        query: (id) => ({ url: `/admin/events/${id}`, method: "delete" }),
        // The deleted event's own page must not refetch it
        invalidatesTags: (res) => (res?.success ? [] : ["events"]),
      }),
      getEventRegistrations: build.query<
        PaginatedResponse<EventRegistration[]>,
        {
          id: string;
          page: string;
          limit: string;
          search: string;
          status: string;
        }
      >({
        query: ({ id, search, ...query }) =>
          `/admin/events/${id}/registrations?${formatQuery({ ...query, search: encodeURIComponent(search) } as never)}`,
        providesTags: ["event-registrations"],
      }),
      getHelpers: build.query<ResponseType<EventHelper[]>, string>({
        query: (id) => `/admin/events/${id}/helpers`,
        providesTags: ["event-helpers"],
      }),
      addHelper: build.mutation<
        ResponseType<HelperAccess>,
        { id: string; name: string; email: string }
      >({
        query: ({ id, ...body }) => ({
          url: `/admin/events/${id}/helpers`,
          method: "post",
          body,
        }),
        invalidatesTags: ["event-helpers"],
      }),
      resetHelper: build.mutation<
        ResponseType<HelperAccess>,
        { id: string; helperId: string }
      >({
        query: ({ id, helperId }) => ({
          url: `/admin/events/${id}/helpers/${helperId}/reset`,
          method: "post",
        }),
        invalidatesTags: ["event-helpers"],
      }),
      turnOffHelper: build.mutation<
        ResponseType<EventHelper>,
        { id: string; helperId: string }
      >({
        query: ({ id, helperId }) => ({
          url: `/admin/events/${id}/helpers/${helperId}/off`,
          method: "post",
        }),
        invalidatesTags: ["event-helpers"],
      }),
      /** Who a ticket or email belongs to at the door (changes nothing) */
      findTickets: build.mutation<
        ResponseType<EventRegistration[]>,
        { id: string; code?: string; email?: string }
      >({
        query: ({ id, ...body }) => ({
          url: `/admin/events/${id}/registrations/find`,
          method: "post",
          body,
        }),
      }),
      updateEventRegistration: build.mutation<
        ResponseType<EventRegistration>,
        {
          id: string;
          registrationId: string;
          body:
            | { attended: boolean; method?: AttendMethod }
            | { refunded: true };
        }
      >({
        query: ({ id, registrationId, body }) => ({
          url: `/admin/events/${id}/registrations/${registrationId}`,
          method: "put",
          body,
        }),
        invalidatesTags: ["event-registrations", "events"],
      }),
    };
  },
});

export const {
  useGetUpcomingEventsQuery,
  useGetMyRegistrationsQuery,
  useRegisterForEventMutation,
  useGetAdminEventsQuery,
  useGetAdminEventQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useCancelEventMutation,
  useDeleteEventMutation,
  useGetEventRegistrationsQuery,
  useGetHelpersQuery,
  useAddHelperMutation,
  useResetHelperMutation,
  useTurnOffHelperMutation,
  useFindTicketsMutation,
  useUpdateEventRegistrationMutation,
} = eventsApi;
