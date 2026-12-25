export type LoginFormValues = {
  email: string
  password: string
}

export type ForgotPasswordFormValues = {
  email: string
}

export type ResetPasswordFormValues = {
  newPassword: string
  confirmPassword: string
}

export type ResetPasswordPayload = {
  token: string
  new_password: string
}

export type ResetPasswordApiResponse = {
  success: boolean
  message: string
}

export type DeleteAccountPayload = {
  password: string
  confirmation: string
}

export type DeleteAccountApiResponse = {
  success: boolean
  message: string
}

export type RegisterFormValues = {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  confirmPassword: string
  acceptTerms: boolean
  acceptPrivacy: boolean
  acceptMarketing: boolean
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>

export type AuthUser = {
  id: string
  name: string
  email: string
  phone?: string
  role?: "user" | "author" | "moderator" | "admin" | "super_admin"
  is_admin?: boolean
}

export type AuthApiResponse = {
  ok: boolean
  mode: "api"
  message: string
  user?: AuthUser
}

export type AuthAction = "login" | "register"
