import axios from "axios";
import Cookies from "js-cookie";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const access = Cookies.get("access");
  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  if (config.data instanceof FormData && config.headers) {
    const h = config.headers as { delete?: (key: string) => void };
    if (typeof h.delete === "function") h.delete("Content-Type");
    else delete (config.headers as Record<string, unknown>)["Content-Type"];
  }
  return config;
});

// Auto refresh token on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = Cookies.get("refresh");
        if (!refresh) throw new Error("No refresh token");

        const res = await axios.post(`${API_URL}/auth/token/refresh/`, {
          refresh,
        });
        const newAccess = res.data.access;

        Cookies.set("access", newAccess, { expires: 1 });
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch {
        Cookies.remove("access");
        Cookies.remove("refresh");
        Cookies.remove("user");
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  },
);

export default api;

// --- Auth APIs ---
export const authApi = {
  register: (data: object) => api.post("/auth/register/", data),
  login: (data: object) => api.post("/auth/login/", data),
  verifyOtp: (data: object) => api.post("/auth/verify-otp/", data),
  resendOtp: (data: object) => api.post("/auth/resend-otp/", data),
  forgotPassword: (data: object) => api.post("/auth/forgot-password/", data),
  resetPassword: (data: object) => api.post("/auth/reset-password/", data),
  googleAuth: (token: string) => api.post("/auth/google-auth/", { token }),
  /** Admin only */
  adminListUsers: (params?: { role?: string; search?: string }) =>
    api.get("/auth/users/", { params }),
  /** Admin only — role: customer | service_professional */
  adminCreateUser: (data: object) => api.post("/auth/users/create/", data),
};

// --- Device APIs ---
export const deviceApi = {
  list: () => api.get("/devices/"),
  create: (data: object) => api.post("/devices/", data),
  retrieve: (uuid: string) => api.get(`/devices/${uuid}/`),
  update: (uuid: string, data: object) => api.patch(`/devices/${uuid}/`, data),
  delete: (uuid: string) => api.delete(`/devices/${uuid}/`),
};

// --- Service Request APIs ---
export const serviceRequestApi = {
  list: () => api.get("/service-requests/"),
  create: (data: object) => api.post("/service-requests/", data),
  retrieve: (uuid: string) => api.get(`/service-requests/${uuid}/`),
  update: (uuid: string, data: object) =>
    api.patch(`/service-requests/${uuid}/`, data),
  cancel: (uuid: string) => api.delete(`/service-requests/${uuid}/`),
  assign: (uuid: string, data: object) =>
    api.post(`/service-requests/${uuid}/assign/`, data),
  startWork: (uuid: string) =>
    api.post(`/service-requests/${uuid}/start-work/`),
  sendQuote: (uuid: string, data: object) =>
    api.post(`/service-requests/${uuid}/send-quote/`, data),
  approveQuote: (uuid: string) =>
    api.post(`/service-requests/${uuid}/approve-quote/`),
  rejectQuote: (uuid: string, data: object) =>
    api.post(`/service-requests/${uuid}/reject-quote/`, data),
  resolve: (uuid: string, data: object) =>
    api.post(`/service-requests/${uuid}/resolve/`, data),
  close: (uuid: string) => api.post(`/service-requests/${uuid}/close/`),
  reopen: (uuid: string) => api.post(`/service-requests/${uuid}/reopen/`),
  closeByStaff: (uuid: string) =>
    api.post(`/service-requests/${uuid}/close-by-staff/`),
  rejectRequest: (uuid: string, data?: object) =>
    api.post(`/service-requests/${uuid}/reject-request/`, data ?? {}),
  uploadDocument: (uuid: string, formData: FormData) =>
    api.post(`/service-requests/${uuid}/documents/`, formData),
  listDocuments: (uuid: string) =>
    api.get(`/service-requests/${uuid}/documents/`),
  deleteDocument: (serviceRequestUuid: string, documentUuid: string) =>
    api.delete(
      `/service-requests/${serviceRequestUuid}/documents/${documentUuid}/`,
    ),
};

export const paymentsApi = {
  createOrder: (data: {
    service_request_uuid: string;
    payment_type: string;
  }) => api.post("/payments/create-order/", data),
  verifyPayment: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    payment_uuid: string;
  }) => api.post("/payments/verify-payment/", data),
};
