import { UnitSystem } from './health';

export interface User {
  id: string;
  name: string;
  email: string;
  defaultHeightCm: number;
  unitPreference: UnitSystem;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  defaultHeightCm?: number;
  unitPreference?: UnitSystem;
  startWeight?: number;
  targetWeight?: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UserSettingsPayload {
  name?: string;
  defaultHeightCm?: number;
  unitPreference?: UnitSystem;
}
