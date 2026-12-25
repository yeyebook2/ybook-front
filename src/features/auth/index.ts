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
  deleteAccount,
  isAdminUser,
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
  DELETE_ACCOUNT_CONFIRMATION_WORD,
  DELETE_ACCOUNT_SUCCESS_MESSAGE,
  DELETE_ACCOUNT_INVALID_PASSWORD_MESSAGE,
  DELETE_ACCOUNT_CONFIRMATION_REQUIRED_MESSAGE,
  DELETE_ACCOUNT_ADMIN_FORBIDDEN_MESSAGE,
} from "./auth.api"
export type {
  AuthApiResponse,
  DeleteAccountApiResponse,
  DeleteAccountPayload,
  ForgotPasswordFormValues,
  LoginFormValues,
  RegisterFormValues,
  ResetPasswordApiResponse,
  ResetPasswordFormValues,
  ResetPasswordPayload,
} from "./types"
