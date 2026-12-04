import type { SerializedUser } from '../users/users.types';

/** Public user shape returned by auth endpoints (never includes secrets). */
export type AuthUserView = SerializedUser;

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface SendOtpResult {
  success: true;
  message: string;
  phone: string;
  expiresIn: number;
  /** Present only when NODE_ENV !== production. */
  devOtp?: string;
}

export interface VerifyOtpResult extends AuthTokenPair {
  user: AuthUserView;
  isNewUser: boolean;
}

export interface SwitchModeResult {
  message: string;
  accessToken: string;
  user: AuthUserView;
}

export interface LogoutResult {
  success: true;
  message: string;
}
