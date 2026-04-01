import { paymentsApi } from "@/lib/api";
import { loadRazorpayScript, type RazorpayHandlerResponse } from "@/lib/razorpay";
import type { PaymentRecord } from "@/lib/types";

export type PaymentTypeChoice = "visit_charge" | "parts_charge" | "total_charge";

export async function startRazorpayCheckout(
  serviceRequestUuid: string,
  paymentType: PaymentTypeChoice,
  onSuccess: () => void,
  onError: (message: string) => void,
): Promise<void> {
  const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!key) {
    onError(
      "Missing NEXT_PUBLIC_RAZORPAY_KEY_ID. Add your Razorpay key id to the frontend environment.",
    );
    return;
  }

  let payment: PaymentRecord;
  try {
    const res = await paymentsApi.createOrder({
      service_request_uuid: serviceRequestUuid,
      payment_type: paymentType,
    });
    payment = res.data as PaymentRecord;
  } catch (err: unknown) {
    const ax = err as { response?: { data?: { error?: string; message?: string } } };
    const msg =
      ax.response?.data?.error ||
      ax.response?.data?.message ||
      (err instanceof Error ? err.message : "Could not create payment order");
    onError(typeof msg === "string" ? msg : "Could not create payment order");
    return;
  }

  if (!payment?.razorpay_order_id) {
    onError("Invalid order response from server");
    return;
  }

  try {
    await loadRazorpayScript();
  } catch {
    onError("Failed to load Razorpay checkout");
    return;
  }

  const Rzp = typeof window !== "undefined" ? window.Razorpay : undefined;
  if (!Rzp) {
    onError("Razorpay is not available");
    return;
  }

  const amountPaise = Math.round(Number(payment.amount) * 100);

  const options = {
    key,
    amount: amountPaise,
    currency: "INR",
    name: "AfterSales",
    description: `Payment — ${paymentType.replace(/_/g, " ")}`,
    order_id: payment.razorpay_order_id,
    handler: async (response: RazorpayHandlerResponse) => {
      try {
        await paymentsApi.verifyPayment({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          payment_uuid: payment.uuid,
        });
        onSuccess();
      } catch (verErr: unknown) {
        const ax = verErr as { response?: { data?: { error?: string } } };
        const msg =
          ax.response?.data?.error ||
          (verErr instanceof Error ? verErr.message : "Payment verification failed");
        onError(typeof msg === "string" ? msg : "Payment verification failed");
      }
    },
    modal: {
      ondismiss: () => {},
    },
    theme: { color: "#1677ff" },
  };

  const instance = new Rzp(options);
  instance.open();
}
