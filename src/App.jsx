import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home } from './components/Home';
import { Predictions } from './components/Predictions';
import { MatchBulletin } from './components/MatchBulletin';
import { LiveScores } from './components/LiveScores';
import { VIPMembership } from './components/VIPMembership';
import { Community } from './components/Community';
import { News } from './components/News';
import { AdminPanel } from './components/AdminPanel';
import { Navigation } from './components/Navigation';
import { AuthModal } from './components/AuthModal';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { Footer } from './components/Footer';
import { InfoBanner } from './components/InfoBanner';
import { 
  login as authLogin, 
  register as authRegister, 
  verifySession, 
  clearAuth, 
  saveAuth,
  isAdmin as checkIsAdmin,
  isVIP as checkIsVIP
} from './utils/auth';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isVIP, setIsVIP] = useState(false);
  const [language, setLanguage] = useState('en');
  const [isVerifying, setIsVerifying] = useState(true);

  // Handle page changes with scroll to top and URL update
  const handlePageChange = (page) => {
    setCurrentPage(page);
    // Update URL without reload
    const url = page.includes('?') ? `/${page}` : `/${page}`;
    window.history.pushState({}, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Initialize page from URL on mount
  useEffect(() => {
    const path = window.location.pathname.slice(1) || 'home';
    const search = window.location.search;
    const fullPath = search ? `${path}${search}` : path;
    setCurrentPage(fullPath);
  }, []);

  const handleLogin = async (email, password) => {
    try {
      const result = await authLogin(email, password);
      
      // Save authentication
      saveAuth(result.token, result.user);

      // Update state
      setIsAuthenticated(true);
      setIsAdmin(result.user.role === 'admin');
      setIsVIP(result.user.isVIP || false);
      setShowAuthModal(false);

      // Redirect based on role
      if (result.user.role === 'admin') {
        handlePageChange('admin');
      } else {
        handlePageChange('home');
      }
    } catch (error) {
      // Error is handled in AuthModal
      throw error;
    }
  };

  const handleSignup = async (username, email, password) => {
    try {
      const result = await authRegister(username, email, password);
      
      // Save authentication
      saveAuth(result.token, result.user);

      // Update state
      setIsAuthenticated(true);
      setIsAdmin(result.user.role === 'admin');
      setIsVIP(result.user.isVIP || false);
      setShowAuthModal(false);

      // Redirect based on role
      if (result.user.role === 'admin') {
        handlePageChange('admin');
      } else {
        handlePageChange('home');
      }
    } catch (error) {
      // Error is handled in AuthModal
      throw error;
    }
  };

  const handleLogout = () => {
    // Clear authentication
    clearAuth();
    
    // Reset state
    setIsAuthenticated(false);
    setIsAdmin(false);
    setIsVIP(false);
    handlePageChange('home');
  };

  // Verify session on mount and when page changes
  useEffect(() => {
    const checkAuth = async () => {
      setIsVerifying(true);
      try {
        const result = await verifySession();
        if (result.authenticated && result.user) {
          setIsAuthenticated(true);
          setIsAdmin(result.user.role === 'admin');
          setIsVIP(result.user.isVIP || false);
        } else {
          setIsAuthenticated(false);
          setIsAdmin(false);
          setIsVIP(false);
        }
      } catch (error) {
        console.error('Auth verification error:', error);
        setIsAuthenticated(false);
        setIsAdmin(false);
        setIsVIP(false);
      } finally {
        setIsVerifying(false);
      }
    };

    checkAuth();
  }, []);

  // Protect routes based on authentication and role
  useEffect(() => {
    if (isVerifying) return; // Don't check routes while verifying

    // Admin pages - only accessible to admins
    if (currentPage === 'admin' && !isAdmin) {
      handlePageChange('home');
      return;
    }

    // VIP pages - check if user has VIP access
    if (currentPage === 'vip' && !isVIP && isAuthenticated) {
      // User is logged in but not VIP - they can see the VIP page to upgrade
      // This is handled in VIPMembership component
    }
  }, [currentPage, isAdmin, isVIP, isAuthenticated, isVerifying]);

  const openAuthModal = (mode) => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  const renderPage = () => {
    // Show ads only for authenticated regular users (not VIP, not admin)
    const showAds = isAuthenticated && !isVIP && !isAdmin;
    
    // Show loading state while verifying
    if (isVerifying) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading...</p>
          </div>
        </div>
      );
    }
    
    // Parse current page and query params
    const pagePath = currentPage.split('?')[0];
    const params = new URLSearchParams(window.location.search);
    
    switch (pagePath) {
      case 'home':
        return <Home setCurrentPage={handlePageChange} showAds={showAds} />;
      case 'predictions':
        return <Predictions isAuthenticated={isAuthenticated} isVIP={isVIP} showAds={showAds} />;
      case 'bulletin': {
        return <MatchBulletin showAds={showAds} />;
      }
      case 'live': {
        const sportType = params.get('type') || 'football';
        return <LiveScores sportType={sportType} showAds={showAds} />;
      }
      case 'vip':
        return <VIPMembership isAuthenticated={isAuthenticated} isVIP={isVIP} openAuthModal={openAuthModal} />;
      case 'community':
        return <Community isAuthenticated={isAuthenticated} openAuthModal={openAuthModal} showAds={showAds} />;
      case 'news':
        return <News showAds={showAds} />;
      case 'admin':
        // Double check admin access
        if (!isAdmin) {
          return <Home setCurrentPage={handlePageChange} showAds={showAds} />;
        }
        return <AdminPanel onLogout={handleLogout} />;
      default:
        return <Home setCurrentPage={handlePageChange} showAds={showAds} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {currentPage !== 'admin' && (
        <>
          <Navigation
            currentPage={currentPage}
            setCurrentPage={handlePageChange}
            isAuthenticated={isAuthenticated}
            isAdmin={isAdmin}
            isVIP={isVIP}
            onLogout={handleLogout}
            openAuthModal={openAuthModal}
            language={language}
          />
          
          <InfoBanner />
          
          <LanguageSwitcher language={language} setLanguage={setLanguage} />
        </>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={currentPage}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>

      {currentPage !== 'admin' && <Footer setCurrentPage={handlePageChange} language={language} />}

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        mode={authMode}
        onLogin={handleLogin}
        onSignup={handleSignup}
        setMode={setAuthMode}
        language={language}
      />
    </div>
  );
}

