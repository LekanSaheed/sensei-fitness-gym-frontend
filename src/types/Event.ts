import { GalleryImage } from "./Content";

export type ClosedReason =
  | "cancelled"
  | "unavailable"
  | "started"
  | "deadline"
  | "full";

interface EventBase {
  _id: string;
  title: string;
  slug: string;
  description: string;
  coverImage: GalleryImage | null;
  startsAt: string;
  endsAt: string;
  location: string;
  registrationDeadline: string | null;
  requiresFee: boolean;
  fee: number;
  closedReason: ClosedReason | null;
}

export interface PublicEvent extends EventBase {
  status: "published" | "cancelled";
  /** null = no limit */
  spotsLeft: number | null;
}

export interface AdminEvent extends EventBase {
  status: "draft" | "published" | "cancelled";
  capacity: number | null;
  takenSpots: number;
  counts: {
    confirmed: number;
    pending: number;
    attended: number;
    refundsDue: number;
    collected: number;
  };
  hasRegistrations?: boolean;
}

export interface EventInput {
  title: string;
  description: string;
  coverImage: string | null;
  startsAt: string;
  endsAt: string;
  location: string;
  capacity: number | null;
  registrationDeadline: string | null;
  requiresFee: boolean;
  fee: number;
  status: "draft" | "published";
}

export type RegistrationStatus =
  | "pending"
  | "confirmed"
  | "expired"
  | "cancelled"
  | "needs_attention";

export type AttendMethod = "qr" | "code" | "email" | "manual";

export interface EventHelper {
  _id: string;
  name: string;
  email: string;
  status: "waiting" | "in_use" | "locked" | "off";
  lastUsedAt: string | null;
  checkIns: number;
}

/** Shown once, when a helper's link is made */
export interface HelperAccess extends EventHelper {
  token: string;
  pin: string;
  /** null = no email address was given */
  emailed: boolean | null;
}

export interface EventTicket {
  name: string;
  ticketCode: string;
  attended: boolean;
  cancelled: boolean;
  event: Pick<
    EventBase,
    "title" | "slug" | "startsAt" | "endsAt" | "location"
  >;
}

export interface EventRegistration {
  _id: string;
  user: string | null;
  registeredByName?: string;
  registeredByEmail?: string;
  name: string;
  email: string;
  phone: string;
  status: RegistrationStatus;
  amount: number;
  ticketCode: string;
  attendedAt: string | null;
  attendedMethod?: AttendMethod | null;
  attendedByName?: string;
  refundStatus: "none" | "due" | "done";
  refundAmount: number;
  refundNote: string;
  createdAt: string;
}

export interface MyRegistration {
  _id: string;
  event: string;
  name: string;
  /** Someone this member registered, not themselves */
  forOther: boolean;
  status: "pending" | "confirmed";
  ticketCode: string | null;
  authorizationUrl: string | null;
  amount: number;
  holdExpiresAt: string | null;
}
