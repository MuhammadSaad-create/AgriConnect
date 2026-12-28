import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';

import {
  loginUser,
  registerUser,
  logoutUser,
  getCurrentUser,
  getToken,
  hasToken,
  getErrorMessage,
} from '../services/api';

// Create authentication context
const AuthContext = createContext(null);

// ==========================================
// USER ROLES
// ==========================================

export const ROLES = {
  ADMIN: 'ADMIN',
  FARMER: 'FARMER',
  BUYER: 'BUYER',
  TRANSPORTER: 'TRANSPORTER',
};

// ==========================================
// AUTHENTICATION PROVIDER
// ==========================================

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const [authError, setAuthError] = useState('');

  const requestId = useRef(0);

  // ========================================
  // RESTORE USER SESSION
  // ========================================

  const refreshUser = useCallback(async () => {
    const currentRequest = ++requestId.current;

    if (!hasToken()) {
      setUser(null);
      setLoading(false);
      return null;
    }

    const token = getToken();

    setLoading(true);
    setAuthError('');

    try {
      const profile = await getCurrentUser();

      if (
        currentRequest === requestId.current &&
        token === getToken()
      ) {
        setUser(profile);
        return profile;
      }

      return null;
    } catch (error) {
      if (currentRequest === requestId.current) {
        setUser(null);
        setAuthError(getErrorMessage(error));
      }

      return null;
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  // ========================================
  // INITIAL SESSION CHECK
  // ========================================

  useEffect(() => {
    function handleSessionExpired() {
      requestId.current += 1;

      setUser(null);
      setLoading(false);

      setAuthError(
        'Your session has expired. Please login again.'
      );
    }

    window.addEventListener(
      'agriconnect:session-expired',
      handleSessionExpired
    );

    refreshUser();

    return () => {
      requestId.current += 1;

      window.removeEventListener(
        'agriconnect:session-expired',
        handleSessionExpired
      );
    };
  }, [refreshUser]);

  // ========================================
  // LOGIN
  // ========================================

  async function login(email, password) {
    setAuthError('');

    try {
      const data = await loginUser(email, password);

      requestId.current += 1;

      setUser(data.user);
      setLoading(false);

      return data.user;
    } catch (error) {
      setAuthError(getErrorMessage(error));

      throw error;
    }
  }

  // ========================================
  // REGISTRATION
  // ========================================

  async function register(userData) {
    setAuthError('');

    try {
      const data = await registerUser(userData);

      return data;
    } catch (error) {
      setAuthError(getErrorMessage(error));

      throw error;
    }
  }

  // ========================================
  // LOGOUT
  // ========================================

  async function logout() {
    requestId.current += 1;

    setAuthError('');

    try {
      await logoutUser();
    } catch {
      setAuthError(
        'Signed out locally. Server logout could not be confirmed.'
      );
    } finally {
      setUser(null);
      setLoading(false);
    }
  }

  // ========================================
  // ROLE MANAGEMENT
  // ========================================

  function hasRole(...roles) {
    return Boolean(user && roles.includes(user.role));
  }

  const isAdmin = hasRole(ROLES.ADMIN);

  const isFarmer = hasRole(ROLES.FARMER);

  const isBuyer = hasRole(ROLES.BUYER);

  const isTransporter = hasRole(
    ROLES.TRANSPORTER
  );

  // ========================================
  // CLEAR AUTHENTICATION ERRORS
  // ========================================

  function clearAuthError() {
    setAuthError('');
  }

  // ========================================
  // SHARED AUTHENTICATION VALUES
  // ========================================

  const value = {
    user,

    loading,

    authError,

    isAuthenticated: Boolean(user),

    isAdmin,

    isFarmer,

    isBuyer,

    isTransporter,

    login,

    register,

    logout,

    refreshUser,

    hasRole,

    clearAuthError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ==========================================
// CUSTOM AUTHENTICATION HOOK
// ==========================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
}

export default AuthContext;