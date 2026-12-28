import {
  ApiError,
  handleNetworkOrFetchError,
  isNetworkError,
  parseApiError,
} from "@/lib/api-errors"
import { getPublicApiBaseUrl } from "@/lib/runtime-env"
import type {
  AuthApiResponse,
  AuthUser,
  DeleteAccountApiResponse,
  DeleteAccountPayload,
  LoginFormValues,
  RegisterFormValues,
  ResetPasswordApiResponse,
  ResetPasswordPayload,
} from "./types"

const API_BASE_URL = getPublicApiBaseUrl()
const API_PREFIX = "/api/v1"

type BackendAuthPayload = {
  user?: {
    id?: string | number
    name?: string
    first_name?: string
    last_name?: string
    email?: string
    phone?: string
    role?: "user" | "author" | "moderator" | "admin" | "super_admin"
  }
  message?: string
  access_token?: string
  refresh_token?: string
  success?: boolean
  code?: string
}

import { apiClient, executeSessionRefresh, setOnSessionExpired } from "@/lib/api-client"
import {
  clearAllCartStorage,
  clearAllUserCarts,
} from "@/features/cart/cart.storage"

function requireApiBaseUrl(): string {
  if (!API_BASE_URL) throw new Error("L’URL de l’API n’est pas configurée.")
  return API_BASE_URL
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  return apiClient<T>(path, init)
}

function normalizeUser(
  user?: BackendAuthPayload["user"],
): AuthUser | undefined {
  if (!user?.email || user.id === undefined) return undefined

  let fallbackPhone: string | undefined
  if (typeof window !== "undefined") {
    try {
      fallbackPhone = localStorage.getItem(USER_PHONE_STORAGE_KEY) || undefined
    } catch {}
  }

  return {
    id: String(user.id),
    name:
      user.name ||
      [user.first_name, user.last_name].filter(Boolean).join(" ") ||
      user.email,
    email: user.email,
    phone: user.phone || fallbackPhone,
    role: user.role,
  }
}

function adaptAuthResponse(
  payload: BackendAuthPayload,
  fallbackMessage: string,
): AuthApiResponse {
  const message =
    typeof payload.message === "string" && payload.message.trim().length > 0
      ? payload.message.trim()
      : fallbackMessage

  return {
    ok: payload.success !== false,
    mode: "api",
    message,
    user: normalizeUser(payload.user),
  }
}

export const AUTH_USER_STORAGE_KEY = "yeyebook-auth-user"
export const USER_PHONE_STORAGE_KEY = "ybook-user-phone"
export const SESSION_EXPIRED_EVENT = "yeyebook:session-expired"
export const DELETE_ACCOUNT_CONFIRMATION_WORD = "SUPPRIMER"
export const DELETE_ACCOUNT_SUCCESS_MESSAGE = "Votre compte a été supprimé."
export const DELETE_ACCOUNT_INVALID_PASSWORD_MESSAGE = "Mot de passe incorrect."
export const DELETE_ACCOUNT_CONFIRMATION_REQUIRED_MESSAGE =
  "Tapez SUPPRIMER pour confirmer."
export const DELETE_ACCOUNT_ADMIN_FORBIDDEN_MESSAGE =
  "Les comptes administrateurs ne peuvent pas être supprimés depuis le profil."

const ADMIN_ROLES = new Set(["admin", "super_admin", "moderator"])

export function isAdminUser(user?: AuthUser | null): boolean {
  if (!user) return false
  return Boolean(user.is_admin || (user.role && ADMIN_ROLES.has(user.role)))
}

let inFlightCurrentUserPromise: Promise<AuthUser | null> | null = null

export function getCachedUser(): AuthUser | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthUser
    return parsed && typeof parsed === "object" && parsed.email ? parsed : null
  } catch {
    return null
  }
}

export function saveCachedUser(user: AuthUser | null): void {
  if (typeof window === "undefined") return
  try {
    if (user) {
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user))
    } else {
      localStorage.removeItem(AUTH_USER_STORAGE_KEY)
    }
  } catch {}
}

const READING_PROGRESS_PREFIX = "yeyebook-reading-progress-"
const LIBRARY_REFRESH_KEY = "ybook-library-refresh-needed"
const LIBRARY_VIEW_MODE_KEY = "yeyebook-library-view-mode"
const TX_VERIFIED_PREFIX = "ybook_tx_verified_"

/**
 * Supprime les données d'authentification et tous les caches locaux liés au compte
 * (profil, téléphone, panier local, progression de lecture, bibliothèque, reçus de session)
 * afin qu'aucune trace du compte ne subsiste après déconnexion sur un appareil partagé.
 */
export function clearLocalAuthCache(
  options: { preserveGuestCart?: boolean } = {},
): void {
  inFlightCurrentUserPromise = null
  saveCachedUser(null)
  if (options.preserveGuestCart) {
    clearAllUserCarts()
  } else {
    clearAllCartStorage()
  }

  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(USER_PHONE_STORAGE_KEY)
      localStorage.removeItem(LIBRARY_REFRESH_KEY)
      localStorage.removeItem(LIBRARY_VIEW_MODE_KEY)

      const progressKeys: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith(READING_PROGRESS_PREFIX)) {
          progressKeys.push(key)
        }
      }
      for (const key of progressKeys) {
        localStorage.removeItem(key)
      }
    } catch {}
  }

  if (typeof sessionStorage !== "undefined") {
    try {
      const txKeys: string[] = []
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i)
        if (key && key.startsWith(TX_VERIFIED_PREFIX)) {
          txKeys.push(key)
        }
      }
      for (const key of txKeys) {
        sessionStorage.removeItem(key)
      }
    } catch {}
  }
}

if (typeof window !== "undefined") {
  setOnSessionExpired(() => {
    const hadAuthenticatedSession = Boolean(getCachedUser())
    clearLocalAuthCache({ preserveGuestCart: !hadAuthenticatedSession })
    try {
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT))
    } catch {}
  })
}

export async function login(values: LoginFormValues): Promise<AuthApiResponse> {
  const payload = await request<BackendAuthPayload>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: values.email.trim(),
      password: values.password,
    }),
  })

  const res = adaptAuthResponse(payload, "Connexion réussie.")
  if (res.user) {
    saveCachedUser(res.user)
  }
  return res
}

export async function register(
  values: RegisterFormValues,
): Promise<AuthApiResponse> {
  const payload = await request<BackendAuthPayload>("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email: values.email.trim(),
      password: values.password,
      first_name: values.firstName.trim(),
      last_name: values.lastName.trim(),
      phone: values.phone.trim(),
      consents: {
        terms: values.acceptTerms,
        privacy: values.acceptPrivacy,
        marketing: values.acceptMarketing,
      },
    }),
  })

  if (typeof window !== "undefined" && values.phone?.trim()) {
    try {
      localStorage.setItem(USER_PHONE_STORAGE_KEY, values.phone.trim())
    } catch {}
  }

  const res = adaptAuthResponse(payload, "Compte créé avec succès.")
  if (res.user) {
    saveCachedUser(res.user)
  }
  return res
}

export const FORGOT_PASSWORD_SUCCESS_MESSAGE =
  "Si un compte existe, un e-mail a été envoyé."
export const RATE_LIMIT_ERROR_MESSAGE =
  "Trop de demandes. Réessayez plus tard."
export const INVALID_RESET_TOKEN_MESSAGE =
  "Ce lien de réinitialisation est expiré (valable 30 minutes) ou a déjà été utilisé."
export const RESET_PASSWORD_SUCCESS_MESSAGE =
  "Votre mot de passe a été réinitialisé avec succès."

const FORGOT_PASSWORD_FALLBACK_ERROR =
  "Impossible d’envoyer la demande pour le moment. Veuillez réessayer."
const RESET_PASSWORD_FALLBACK_ERROR =
  "Impossible de réinitialiser votre mot de passe pour le moment. Veuillez réessayer."

export async function forgotPassword(email: string): Promise<string> {
  try {
    const payload = await apiClient<{ message?: string; success?: boolean } | null>(
      "/auth/forgot-password",
      {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
        fallbackErrorMessage: FORGOT_PASSWORD_FALLBACK_ERROR,
      },
    )
    return payload?.message?.trim() || FORGOT_PASSWORD_SUCCESS_MESSAGE
  } catch (err: unknown) {
    if (
      err instanceof ApiError &&
      (err.status === 429 ||
        err.code === "AUTH_RATE_LIMITED" ||
        err.code === "TOO_MANY_REQUESTS")
    ) {
      throw new ApiError(RATE_LIMIT_ERROR_MESSAGE, {
        code: err.code || "AUTH_RATE_LIMITED",
        status: 429,
        retryAfter: err.retryAfter,
        details: err.details,
      })
    }
    throw err
  }
}

/**
 * Réinitialise le mot de passe à l'aide d'un jeton reçu par e-mail
 * via POST /api/v1/auth/reset-password. En cas de succès (200), le backend
 * révoque toutes les sessions actives : on purge donc aussi le cache local.
 */
export async function resetPassword(
  data: ResetPasswordPayload,
): Promise<ResetPasswordApiResponse> {
  try {
    const payload = await apiClient<{ success?: boolean; message?: string } | null>(
      "/auth/reset-password",
      {
        method: "POST",
        body: JSON.stringify({
          token: data.token.trim(),
          new_password: data.new_password,
        }),
        fallbackErrorMessage: RESET_PASSWORD_FALLBACK_ERROR,
      },
    )
    clearLocalAuthCache()
    return {
      success: payload?.success !== false,
      message: payload?.message?.trim() || RESET_PASSWORD_SUCCESS_MESSAGE,
    }
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      const isInvalidToken =
        err.code === "INVALID_RESET_TOKEN" ||
        (err.status === 400 && err.message.trim() === "INVALID_RESET_TOKEN")

      if (isInvalidToken) {
        const backendMessage = err.message.trim()
        const readableMessage =
          backendMessage &&
          backendMessage !== "INVALID_RESET_TOKEN" &&
          backendMessage !== RESET_PASSWORD_FALLBACK_ERROR
            ? backendMessage
            : INVALID_RESET_TOKEN_MESSAGE

        throw new ApiError(readableMessage, {
          code: "INVALID_RESET_TOKEN",
          status: err.status ?? 400,
          details: err.details,
        })
      }

      if (
        err.status === 429 ||
        err.code === "AUTH_RATE_LIMITED" ||
        err.code === "TOO_MANY_REQUESTS"
      ) {
        throw new ApiError(RATE_LIMIT_ERROR_MESSAGE, {
          code: err.code || "AUTH_RATE_LIMITED",
          status: 429,
          retryAfter: err.retryAfter,
          details: err.details,
        })
      }

      if (err.status === 422 || err.code === "VALIDATION_ERROR") {
        const backendMessage = err.message.trim()
        const readableMessage =
          backendMessage && backendMessage !== RESET_PASSWORD_FALLBACK_ERROR
            ? backendMessage
            : "Le mot de passe doit contenir entre 8 et 128 caractères."
        throw new ApiError(readableMessage, {
          code: err.code || "VALIDATION_ERROR",
          status: 422,
          details: err.details,
        })
      }
    }
    throw err
  }
}

export async function refreshSession(): Promise<boolean> {
  const ok = await executeSessionRefresh()
  if (!ok) {
    clearLocalAuthCache()
  }
  return ok
}

export async function getCurrentUser(force = false): Promise<AuthUser | null> {
  if (inFlightCurrentUserPromise && !force) {
    return inFlightCurrentUserPromise
  }
  inFlightCurrentUserPromise = (async () => {
    try {
      const payload = await request<BackendAuthPayload>("/auth/me", {
        method: "GET",
      })
      const user = normalizeUser(payload.user) ?? null
      saveCachedUser(user)
      return user
    } catch (err) {
      if (err instanceof ApiError && (err.code === "SESSION_EXPIRED" || err.status === 401)) {
        saveCachedUser(null)
      } else if (isNetworkError(err)) {
        return getCachedUser()
      } else {
        saveCachedUser(null)
      }
      return null
    } finally {
      setTimeout(() => {
        inFlightCurrentUserPromise = null
      }, 500)
    }
  })()
  return inFlightCurrentUserPromise
}

export async function logout(): Promise<void> {
  clearLocalAuthCache()
  try {
    await request<{ success?: boolean }>("/auth/logout", { method: "POST" })
  } catch {}
}

/**
 * Déconnecte l'utilisateur de tous ses appareils (y compris la session courante)
 * via POST /api/v1/auth/logout-all (succès déterminé par response.ok).
 */
export async function logoutAll(): Promise<void> {
  try {
    await apiClient<void>("/auth/logout-all", {
      method: "POST",
      fallbackErrorMessage:
        "Impossible de déconnecter vos appareils pour le moment. Veuillez réessayer.",
    })
    // Succès déterminé uniquement par response.ok === true (200 OK)
    clearLocalAuthCache()
  } catch (err) {
    if (
      err instanceof ApiError &&
      (err.status === 401 || err.code === "SESSION_EXPIRED")
    ) {
      clearLocalAuthCache()
    }
    throw err
  }
}

export type UpdateProfilePayload = {
  first_name?: string
  last_name?: string
  phone?: string
}

export async function updateProfile(
  data: UpdateProfilePayload,
): Promise<AuthUser> {
  const payload = await request<BackendAuthPayload>("/auth/me", {
    method: "PUT",
    body: JSON.stringify(data),
  })
  const user = normalizeUser(payload.user)
  if (!user) {
    throw new Error("Réponse inattendue lors de la mise à jour du profil.")
  }
  saveCachedUser(user)
  return user
}

export type ChangePasswordPayload = {
  current_password: string
  new_password: string
}

export async function changePassword(
  data: ChangePasswordPayload,
): Promise<{ success: boolean; message: string }> {
  try {
    const payload = await request<{ success?: boolean; message?: string }>(
      "/auth/change-password",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    )
    return {
      success: payload.success ?? true,
      message: payload.message ?? "Mot de passe modifié avec succès.",
    }
  } catch (err: unknown) {
    if (err instanceof ApiError || (err && typeof err === "object")) {
      const anyErr = err as { code?: string; status?: number; message?: string }
      const code = anyErr.code || ""
      const status = anyErr.status
      if (
        code === "INVALID_CURRENT_PASSWORD" ||
        (status === 400 && String(anyErr.message).toLowerCase().includes("actuel"))
      ) {
        throw new Error("Le mot de passe actuel est incorrect.")
      }
      if (
        code === "SAME_PASSWORD" ||
        (status === 400 && String(anyErr.message).toLowerCase().includes("différent"))
      ) {
        throw new Error("Choisissez un mot de passe différent de l'actuel.")
      }
      if (status === 422 || code === "VALIDATION_ERROR") {
        throw new Error("Le mot de passe doit faire au moins 8 caractères.")
      }
      if (status === 429 || code === "TOO_MANY_REQUESTS") {
        throw new Error("Trop d'essais, réessayez dans quelques minutes.")
      }
    }
    throw err
  }
}

const DELETE_ACCOUNT_FALLBACK_ERROR =
  "Impossible de supprimer votre compte pour le moment. Veuillez réessayer."

/**
 * Supprime définitivement le compte du lecteur connecté via DELETE /api/v1/auth/me.
 * Nécessite le mot de passe actuel et le mot exact « SUPPRIMER ».
 * Sur 200 OK, purge le cache local d'authentification.
 */
export async function deleteAccount(
  data: DeleteAccountPayload,
): Promise<DeleteAccountApiResponse> {
  try {
    await apiClient<{ success?: boolean; message?: string } | null>("/auth/me", {
      method: "DELETE",
      body: JSON.stringify({
        password: data.password,
        confirmation: data.confirmation,
      }),
      fallbackErrorMessage: DELETE_ACCOUNT_FALLBACK_ERROR,
    })
    clearLocalAuthCache()
    return {
      success: true,
      message: DELETE_ACCOUNT_SUCCESS_MESSAGE,
    }
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      if (
        err.code === "INVALID_PASSWORD" ||
        (err.status === 400 && err.message.trim() === "INVALID_PASSWORD")
      ) {
        throw new ApiError(DELETE_ACCOUNT_INVALID_PASSWORD_MESSAGE, {
          code: "INVALID_PASSWORD",
          status: 400,
          details: err.details,
        })
      }

      if (
        err.code === "CONFIRMATION_REQUIRED" ||
        (err.status === 400 && err.message.trim() === "CONFIRMATION_REQUIRED")
      ) {
        throw new ApiError(DELETE_ACCOUNT_CONFIRMATION_REQUIRED_MESSAGE, {
          code: "CONFIRMATION_REQUIRED",
          status: 400,
          details: err.details,
        })
      }

      if (
        err.code === "ADMIN_CANNOT_DELETE" ||
        (err.status === 403 && err.message.trim() === "ADMIN_CANNOT_DELETE")
      ) {
        throw new ApiError(DELETE_ACCOUNT_ADMIN_FORBIDDEN_MESSAGE, {
          code: "ADMIN_CANNOT_DELETE",
          status: 403,
          details: err.details,
        })
      }

      if (
        err.status === 429 ||
        err.code === "AUTH_RATE_LIMITED" ||
        err.code === "TOO_MANY_REQUESTS"
      ) {
        throw new ApiError(RATE_LIMIT_ERROR_MESSAGE, {
          code: err.code || "AUTH_RATE_LIMITED",
          status: 429,
          retryAfter: err.retryAfter,
          details: err.details,
        })
      }

      if (err.status === 401 || err.code === "SESSION_EXPIRED") {
        clearLocalAuthCache()
      }
    }
    throw err
  }
}