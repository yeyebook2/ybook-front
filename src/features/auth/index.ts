export { LoginPage } from "./pages/LoginPage"
export { RegisterPage } from "./pages/RegisterPage"
export { ForgotPasswordPage } from "./pages/ForgotPasswordPage"
export { ResetPasswordPage } from "./pages/ResetPasswordPage"
export {
  login,
  register,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  refreshSession,
  logout,
  logoutAll,
  updateProfile,
  changePassword,
  clearLocalAuthCache,
  getCachedUser,
  saveCachedUser,
  AUTH_USER_STORAGE_KEY,
  USER_PHONE_STORAGE_KEY,
  SESSION_EXPIRED_EVENT,
  FORGOT_PASSWORD_SUCCESS_MESSAGE,
  RATE_LIMIT_ERROR_MESSAGE,
  INVALID_RESET_TOKEN_MESSAGE,
  RESET_PASSWORD_SUCCESS_MESSAGE,
} from "./auth.api"
export type {
  AuthApiResponse,
  ForgotPasswordFormValues,
  LoginFormValues,
  RegisterFormValues,
  ResetPasswordApiResponse,
  ResetPasswordFormValues,
  ResetPasswordPayload,
} from "./types"
