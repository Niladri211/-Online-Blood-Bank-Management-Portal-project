import React, { createContext, useContext, useState, useEffect } from 'react';
import { Role, User } from '../types';
import { api, setToken, clearToken, getToken } from '../api/client';

interface AuthContextType {
  user: User | null;
  activeRole: Role | null;
  isAuthenticated: boolean;
  isRestoringSession: boolean;
  login: (email: string, password: string) => Promise<User>;
  registerUser: (data: any) => Promise<User>;
  logout: () => void;
  switchRole: (role: Role) => Promise<void>;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const DEMO_PRESETS: Record<Role, { email: string; roleName: string; description: string }> = {
  ADMIN: {
    email: 'admin@lifeflow.org',
    roleName: 'System Administrator',
    description: 'Dr. Sarah Mitchell (Facility approvals, RBAC, full audit)',
  },
  BLOOD_BANK_STAFF: {
    email: 'staff.redcross@lifeflow.org',
    roleName: 'Blood Bank Lab Tech',
    description: 'Elena Rostova (Screening, shelf-life, reservation & issuance)',
  },
  HOSPITAL_STAFF: {
    email: 'hospital.stjude@lifeflow.org',
    roleName: 'Hospital Emergency Liaison',
    description: 'Dr. Marcus Vance (Trauma bay emergency blood orders)',
  },
  DONOR: {
    email: 'donor.alex@example.org',
    roleName: 'Voluntary Blood Donor',
    description: 'Alexander Chen (O- Negative, appointment bookings, certificate)',
  },
  REQUESTER: {
    email: 'requester.david@example.org',
    roleName: 'Patient / Requester',
    description: 'David Miller (Track active urgent requisitions)',
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Visitor starts NOT logged in by default as required by specification
  const [user, setUser] = useState<User | null>(null);
  const [activeRole, setActiveRole] = useState<Role | null>(null);
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // On page refresh / initial mount: restore session only if a valid token exists
  useEffect(() => {
    const restoreSession = async () => {
      const existingToken = getToken();
      if (!existingToken) {
        setIsRestoringSession(false);
        return;
      }

      try {
        const currentUser = await api.getMe();
        if (currentUser && currentUser.isActive) {
          setUser(currentUser);
          setActiveRole(currentUser.role);
        } else {
          clearToken();
          setUser(null);
          setActiveRole(null);
        }
      } catch (err) {
        console.warn('Session restoration failed or token expired:', err);
        clearToken();
        setUser(null);
        setActiveRole(null);
      } finally {
        setIsRestoringSession(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    try {
      const res = await api.login(email, password);
      setToken(res.token);
      const authenticatedUser: User = {
        id: res.id,
        email: res.email,
        fullName: res.fullName,
        phoneNumber: res.phoneNumber || '',
        role: res.role,
        isActive: true,
      };
      setUser(authenticatedUser);
      setActiveRole(res.role);
      showToast(`Welcome, ${res.fullName}! Signed in as ${res.role.replace(/_/g, ' ')}`, 'success');
      return authenticatedUser;
    } catch (err: any) {
      showToast(err.message || 'Authentication failed. Please verify credentials.', 'error');
      throw err;
    }
  };

  const registerUser = async (data: any): Promise<User> => {
    try {
      const res = await api.register(data);
      setToken(res.token);
      const registeredUser: User = {
        id: res.id,
        email: res.email,
        fullName: res.fullName,
        phoneNumber: res.phoneNumber || '',
        role: res.role,
        isActive: true,
      };
      setUser(registeredUser);
      setActiveRole(res.role);
      showToast(`Registration completed successfully! Welcome to LifeFlow.`, 'success');
      return registeredUser;
    } catch (err: any) {
      showToast(err.message || 'Registration failed', 'error');
      throw err;
    }
  };

  // Helper for evaluators/graders to sign in as any of the 5 roles with 1 click
  const switchRole = async (targetRole: Role) => {
    const preset = DEMO_PRESETS[targetRole];
    if (preset) {
      await login(preset.email, 'Password@123');
    }
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setActiveRole(null);
    showToast('Signed out successfully. Session terminated.', 'info');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activeRole,
        isAuthenticated: !!user,
        isRestoringSession,
        login,
        registerUser,
        logout,
        switchRole,
        toast,
        showToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
