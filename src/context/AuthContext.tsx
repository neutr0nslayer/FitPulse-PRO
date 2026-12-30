import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, LoginPayload, SignupPayload, UserSettingsPayload } from '../types/auth';
import { api, getStoredToken, setStoredToken } from '../utils/api';
import {
  enqueueSyncOp,
  isLikelyNetworkError,
  loadCachedUser,
  saveCachedUser,
} from '../utils/offlineSync';
import { isOfflineMobileMode } from '../utils/localProfiles';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  logout: () => void;
  updateUserSettings: (payload: UserSettingsPayload) => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => loadCachedUser());
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      if (isOfflineMobileMode()) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      const storedToken = getStoredToken();
      if (!storedToken) {
        saveCachedUser(null);
        setUser(null);
        setIsLoading(false);
        return;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const cached = loadCachedUser();
        if (cached) setUser(cached);
        setIsLoading(false);
        return;
      }

      try {
        const userProfile = await api.getCurrentUser();
        setUser(userProfile);
        saveCachedUser(userProfile);
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          const cached = loadCachedUser();
          if (cached) {
            setUser(cached);
          }
        } else {
          console.error('Failed to load user profile with stored token', err);
          setStoredToken(null);
          setToken(null);
          saveCachedUser(null);
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (payload: LoginPayload) => {
    const res = await api.login(payload);
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    saveCachedUser(res.user);
  };

  const signup = async (payload: SignupPayload) => {
    const res = await api.signup(payload);
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    saveCachedUser(res.user);
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    saveCachedUser(null);
  };

  const updateUserSettings = async (payload: UserSettingsPayload): Promise<User> => {
    if (user && (typeof navigator !== 'undefined' && !navigator.onLine)) {
      const optimistic: User = {
        ...user,
        name: payload.name !== undefined ? payload.name.trim() : user.name,
        defaultHeightCm: payload.defaultHeightCm !== undefined ? payload.defaultHeightCm : user.defaultHeightCm,
        unitPreference: payload.unitPreference !== undefined ? payload.unitPreference : user.unitPreference,
      };
      setUser(optimistic);
      saveCachedUser(optimistic);
      enqueueSyncOp({ userId: user.id, type: 'UPDATE_SETTINGS', payload });
      return optimistic;
    }

    try {
      const updatedUser = await api.updateSettings(payload);
      setUser(updatedUser);
      saveCachedUser(updatedUser);
      return updatedUser;
    } catch (err) {
      if (user && isLikelyNetworkError(err)) {
        const optimistic: User = {
          ...user,
          name: payload.name !== undefined ? payload.name.trim() : user.name,
          defaultHeightCm: payload.defaultHeightCm !== undefined ? payload.defaultHeightCm : user.defaultHeightCm,
          unitPreference: payload.unitPreference !== undefined ? payload.unitPreference : user.unitPreference,
        };
        setUser(optimistic);
        saveCachedUser(optimistic);
        enqueueSyncOp({ userId: user.id, type: 'UPDATE_SETTINGS', payload });
        return optimistic;
      }
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        signup,
        logout,
        updateUserSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
