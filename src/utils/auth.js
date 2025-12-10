/**
 * Authentication Utility Functions
 * Handles all authentication-related API calls and token management
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Get stored token from localStorage
 */
export const getToken = () => {
  return localStorage.getItem('token');
};

/**
 * Get stored user from localStorage
 */
export const getUser = () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

/**
 * Save authentication data to localStorage
 */
export const saveAuth = (token, user) => {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
};

/**
 * Clear authentication data from localStorage
 */
export const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = () => {
  return !!getToken();
};

/**
 * Check if user is admin
 */
export const isAdmin = () => {
  const user = getUser();
  return user?.role === 'admin';
};

/**
 * Check if user is VIP
 */
export const isVIP = () => {
  const user = getUser();
  if (!user?.isVIP) return false;
  
  // Check if VIP is still active (not expired)
  if (user.vipExpiryDate) {
    const expiryDate = new Date(user.vipExpiryDate);
    return expiryDate > new Date();
  }
  
  return user.isVIP || false;
};

/**
 * Register a new user
 */
export const register = async (username, email, password) => {
  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        username, 
        email, 
        password, 
        vipPlan: 'none' // Always send vipPlan as 'none' for new users
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Registration failed. Please try again.');
    }

    return {
      success: true,
      token: data.data.token,
      user: data.data.user,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Login user
 */
export const login = async (email, password) => {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      // Provide specific error messages
      if (response.status === 401) {
        throw new Error('Invalid email or password. Please try again.');
      }
      throw new Error(data.message || 'Login failed. Please check your credentials.');
    }

    return {
      success: true,
      token: data.data.token,
      user: data.data.user,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Verify current session with backend
 */
export const verifySession = async () => {
  try {
    const token = getToken();
    if (!token) {
      return { authenticated: false, user: null };
    }

    const response = await fetch(`${API_URL}/auth/me`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      // Token is invalid, clear it
      clearAuth();
      return { authenticated: false, user: null };
    }

    // Update stored user data
    if (data.data?.user) {
      saveAuth(token, data.data.user);
    }

    return {
      authenticated: true,
      user: data.data?.user || null,
    };
  } catch (error) {
    console.error('Session verification error:', error);
    clearAuth();
    return { authenticated: false, user: null };
  }
};

/**
 * Make authenticated API request
 */
export const authenticatedFetch = async (url, options = {}) => {
  const token = getToken();
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return fetch(url, {
    ...options,
    headers,
  });
};

