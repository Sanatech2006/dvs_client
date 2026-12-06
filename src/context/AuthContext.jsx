import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginWithCredentials } from '../api/auth';
import { tokenStorage } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(() => Boolean(tokenStorage.getAccessToken()));

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const loadSession = useCallback(async () => {
    if (!tokenStorage.getAccessToken()) {
      setUser(null);
      setLoadingUser(false);
      return;
    }
    setLoadingUser(true);
    try {
      const profile = await fetchCurrentUser();
      setUser(profile);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setLoadingUser(false);
    };
    window.addEventListener('dvs:auth-expired', handleExpired);
    return () => window.removeEventListener('dvs:auth-expired', handleExpired);
  }, []);

  const login = async (username, password) => {
    const data = await loginWithCredentials(username, password);
    tokenStorage.setTokens({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: Boolean(user),
        loadingUser,
        login,
        logout,
        reloadUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
