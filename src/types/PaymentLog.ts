import { PaymentMode } from "@/redux/api-slices/subscription.slice";
import IUser from "./User";

export type PaymentLogStatus = "pending" | "successful" | "failed" | "expired";

interface PaymentLog {
  _id: string;
  /** Missing when a guest paid for an event */
  user?: Pick<IUser, "firstname" | "lastname" | "email" | "_id">;
  /** Who paid for an event */
  payer?: { name: string; email: string };
  /** null for a registration-fee-only payment */
  plan: string | null;
  subscription: string | null;
  amount: number;
  paymentMode: PaymentMode;
  breakDown: {
    subscriptionFeeSnapshot: number;
    registrationFeeSnapshot: number;
    trainerFeeSnapshot: number;
    planNameSnapshot: string;
    planDurationSnapshot: number;
    eventFeeSnapshot?: number;
  };
  status: PaymentLogStatus;
  createdAt: string;
  updatedAt: string;
}

export default PaymentLog;
