import type {
  FieldErrors,
  ForgotPasswordFormValues,
  LoginFormValues,
  RegisterFormValues,
  ResetPasswordFormValues,
} from "./types"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9\s().-]{8,20}$/

export const PASSWORD_RESET_MIN_LENGTH = 8
export const PASSWORD_RESET_MAX_LENGTH = 128

export function validateLogin(
  values: LoginFormValues,
): FieldErrors<LoginFormValues> {
  const errors: FieldErrors<LoginFormValues> = {}

  if (!values.email.trim()) {
    errors.email = "Votre adresse e-mail est requise."
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Saisissez une adresse e-mail valide."
  }

  if (!values.password) {
    errors.password = "Votre mot de passe est requis."
  } else if (values.password.length < 6) {
    errors.password = "Le mot de passe doit contenir au moins 6 caractères."
  }

  return errors
}

export function validateRegister(
  values: RegisterFormValues,
): FieldErrors<RegisterFormValues> {
  const errors: FieldErrors<RegisterFormValues> = {}

  if (!values.firstName.trim()) {
    errors.firstName = "Votre prénom est requis."
  } else if (values.firstName.trim().length < 2) {
    errors.firstName = "Votre prénom doit contenir au moins 2 caractères."
  }

  if (!values.lastName.trim()) {
    errors.lastName = "Votre nom est requis."
  } else if (values.lastName.trim().length < 2) {
    errors.lastName = "Votre nom doit contenir au moins 2 caractères."
  }

  if (!values.email.trim()) {
    errors.email = "Votre adresse e-mail est requise."
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Saisissez une adresse e-mail valide."
  }

  if (!values.phone.trim()) {
    errors.phone = "Votre numéro de téléphone est requis."
  } else if (!PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = "Saisissez un numéro de téléphone valide."
  }

  if (!values.password) {
    errors.password = "Choisissez un mot de passe."
  } else if (values.password.length < 6) {
    errors.password = "Le mot de passe doit contenir au moins 6 caractères."
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirmez votre mot de passe."
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Les mots de passe ne correspondent pas."
  }

  if (!values.acceptTerms) {
    errors.acceptTerms = "Vous devez accepter les conditions d’utilisation."
  }

  if (!values.acceptPrivacy) {
    errors.acceptPrivacy =
      "Vous devez accepter la politique de confidentialité."
  }

  return errors
}

export function validateForgotPassword(
  values: ForgotPasswordFormValues,
): FieldErrors<ForgotPasswordFormValues> {
  const errors: FieldErrors<ForgotPasswordFormValues> = {}

  if (!values.email.trim()) {
    errors.email = "Votre adresse e-mail est requise."
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Saisissez une adresse e-mail valide."
  }

  return errors
}

export function validateResetPassword(
  values: ResetPasswordFormValues,
): FieldErrors<ResetPasswordFormValues> {
  const errors: FieldErrors<ResetPasswordFormValues> = {}

  if (!values.newPassword) {
    errors.newPassword = "Saisissez votre nouveau mot de passe."
  } else if (values.newPassword.length < PASSWORD_RESET_MIN_LENGTH) {
    errors.newPassword = `Le mot de passe doit contenir au moins ${PASSWORD_RESET_MIN_LENGTH} caractères.`
  } else if (values.newPassword.length > PASSWORD_RESET_MAX_LENGTH) {
    errors.newPassword = `Le mot de passe ne doit pas dépasser ${PASSWORD_RESET_MAX_LENGTH} caractères.`
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirmez votre nouveau mot de passe."
  } else if (values.newPassword !== values.confirmPassword) {
    errors.confirmPassword = "Les mots de passe ne correspondent pas."
  }

  return errors
}

export function hasFieldErrors<T>(errors: FieldErrors<T>) {
  return Object.keys(errors).length > 0
}
