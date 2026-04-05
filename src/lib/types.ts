export interface User {
  uuid: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string | null;
  role: string;
  email_verified: boolean;
}

/** Row from GET /auth/users/ (admin). */
export interface AdminUserRow {
  uuid: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string | null;
  role: string | null;
  email_verified: boolean;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface AuthState {
  user: User | null;
  access: string | null;
  refresh: string | null;
  isAuthenticated: boolean;
}

export interface Device {
  uuid: string;
  name: string;
  brand: string;
  model_number: string;
  serial_number: string;
  description: string | null;
  purchase_date: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceRequest {
  uuid: string;
  device: string;
  device_name: string;
  device_brand: string;
  device_serial: string;
  issue_description: string;
  service_type: string;
  status: string;
  priority: string;
  visit_charge: string | null;
  parts_charge: string | null;
  total_charge: string | null;
  resolution_notes: string | null;
  preferred_visit_date: string | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  /** Present when the API includes nested activities on detail (optional). */
  activities?: Activity[];
  created_at: string;
  updated_at: string;
}

export interface Activity {
  uuid: string;
  user_name: string;
  from_status: string | null;
  to_status: string | null;
  comment: string | null;
  created_at: string;
}

export interface ServiceRequestDocument {
  uuid: string;
  service_request: string;
  file: string;
  file_name: string;
  description: string | null;
  created_at: string;
}

export interface PaymentRecord {
  uuid: string;
  amount: string;
  payment_type: string;
  status: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

// Google Sign-In API types
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: GoogleInitializeConfig) => void;
          prompt: () => void;
          renderButton: (
            element: HTMLElement,
            config: GoogleButtonConfig,
          ) => void;
        };
      };
    };
  }
}

export interface GoogleInitializeConfig {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  auto_select?: boolean;
  /** When false, avoids FedCM path for One Tap (helps some browser setups). */
  use_fedcm_for_prompt?: boolean;
}

export interface GoogleCredentialResponse {
  credential: string;
  select_by: string;
}

export interface GoogleButtonConfig {
  type?: string;
  theme?: string;
  size?: string;
  text?: string;
  shape?: string;
  logo_alignment?: string;
  /** Button width in pixels (Google Sign-In button API). */
  width?: number;
}
