import { QueryClient } from "@tanstack/vue-query";
import { ApiError } from "./api/client";

// Query Client Configuration
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
      retry: (failureCount, error) => {
        // Don't retry 4xx errors
        if (
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
        ) {
          return false;
        }
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) =>
        Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
    },
  },
});

// Query Key Factory
export const queryKeys = {
  consultationTypes: {
    all: ["consultation-types"] as const,
    detail: (id: string) => ["consultation-types", id] as const,
  },
  availability: {
    schedule: ["availability", "schedule"] as const,
    exceptions: ["availability", "exceptions"] as const,
  },
  bookings: {
    client: ["bookings", "client"] as const,
    lawyer: ["bookings", "lawyer"] as const,
    detail: (id: string) => ["bookings", id] as const,
  },
  availableSlots: (
    lawyerId: string,
    consultationTypeId: string,
    startDate: string,
    endDate: string,
  ) =>
    [
      "available-slots",
      lawyerId,
      consultationTypeId,
      startDate,
      endDate,
    ] as const,
  lawyerOnboarding: {
    draft: ["lawyer", "onboarding", "draft"] as const,
    status: ["lawyer", "onboarding", "status"] as const,
    summary: ["lawyer", "onboarding", "summary"] as const,
  },
  lawyers: {
    all: ["lawyers"] as const,
    detail: (id: string) => ["lawyers", id] as const,
    public: (id: string) => ["lawyers", "public", id] as const,
    profileEditor: ["lawyer", "profile", "editor"] as const,
  },
  calendar: {
    connection: ["calendar", "connection"] as const,
  },
  specializations: {
    all: ["specializations"] as const,
    featured: ["specializations", "featured"] as const,
    detail: (id: string) => ["specializations", id] as const,
  },
  countries: {
    all: ["countries"] as const,
    states: (countryCode: string) => ["countries", countryCode, "states"] as const,
  },
  client: {
    profile: ["client", "profile"] as const,
    dashboard: ["dashboard", "client"] as const,
  },
  subscription: {
    status: ["subscription", "status"] as const,
    pricing: ["subscription", "pricing"] as const,
    notifications: ["subscription", "notifications"] as const,
    paymentHistory: (page: number) => ["subscription", "payment-history", page] as const,
    verify: (reference: string) => ["subscription", "verify", reference] as const,
  },
  messaging: {
    /** The open case beside a chat. */
    chatCase: (id: string) => ["messaging", "chat-case", id] as const,
    conversations: ["messaging", "conversations"] as const,
    conversation: (id: string) => ["messaging", "conversation", id] as const,
    notifications: ["messaging", "notifications"] as const,
  },
  cases: {
    all: ["cases"] as const,
    detail: (id: string) => ["cases", id] as const,
    byStatus: (status: string) => ["cases", "status", status] as const,
    byPriority: (priority: string) => ["cases", "priority", priority] as const,
    conversation: (id: string) => ["cases", id, "conversation"] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    byCase: (caseId: string) => ["tasks", "case", caseId] as const,
    detail: (id: string) => ["tasks", id] as const,
  },
  activities: {
    byCase: (caseId: string) => ["activities", "case", caseId] as const,
  },
};
