export interface User {
  uuid: string
  email: string
  first_name: string
  last_name: string
  phone_number: string | null
  role: string
  email_verified: boolean
}

export interface AuthTokens {
  access: string
  refresh: string
}

export interface AuthState {
  user: User | null
  access: string | null
  refresh: string | null
  isAuthenticated: boolean
}

export interface Device {
  uuid: string
  name: string
  brand: string
  model_number: string
  serial_number: string
  description: string | null
  purchase_date: string
  created_at: string
  updated_at: string
}

export interface ServiceRequest {
  uuid: string
  device: string
  device_name: string
  device_brand: string
  device_serial: string
  issue_description: string
  service_type: string
  status: string
  priority: string
  visit_charge: string | null
  parts_charge: string | null
  total_charge: string | null
  resolution_notes: string | null
  preferred_visit_date: string | null
  assigned_to: string | null
  assigned_to_name: string | null
  activities: Activity[]
  created_at: string
  updated_at: string
}

export interface Activity {
  uuid: string
  user_name: string
  from_status: string | null
  to_status: string | null
  comment: string | null
  created_at: string
}

export interface ApiResponse<T> {
  data: T
  message: string
}

export interface ApiError {
  message: string
  errors?: Record<string, string[]>
}
