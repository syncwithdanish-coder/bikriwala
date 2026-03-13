'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Customer } from '@/lib/types';
import { getMe } from '@/lib/api';

interface AuthContextType {
  customer: Customer | null;
  token: string | null;
  login: (token: string, customer: Customer) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  customer: null, token: null,
  login: () => {}, logout: () => {}, isLoading: true,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('bw_customer_token');
    const storedCustomer = localStorage.getItem('bw_customer');
    if (storedToken && storedCustomer) {
      setToken(storedToken);
      setCustomer(JSON.parse(storedCustomer));
    }
    setIsLoading(false);
  }, []);

  const login = (t: string, c: Customer) => {
    setToken(t);
    setCustomer(c);
    localStorage.setItem('bw_customer_token', t);
    localStorage.setItem('bw_customer', JSON.stringify(c));
  };

  const logout = () => {
    setToken(null);
    setCustomer(null);
    localStorage.removeItem('bw_customer_token');
    localStorage.removeItem('bw_customer');
  };

  return (
    <AuthContext.Provider value={{ customer, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
