import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, Users, Settings, LogOut, MessageCircle, BarChart3, AlertCircle, Star } from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNavClick = (tabName) => {
    // Get current path to determine dashboard type
    const currentPath = location.pathname;
    
    // Emit custom event to trigger tab change in dashboard
    const event = new CustomEvent('sidebarNavClick', { detail: { tab: tabName } });
    window.dispatchEvent(event);
  };

  const getNavItems = () => {
    const baseItems = [
      {
        name: 'Dashboard',
        icon: BarChart3,
        tab: 'search'
      }
    ];

    if (user.role === 'admin') {
      baseItems.push(
        { name: 'Users', icon: Users, tab: 'users' },
        { name: 'Settings', icon: Settings, tab: 'settings' }
      );
    } else if (user.role === 'librarian') {
      baseItems.push(
        { name: 'Books', icon: BookOpen, tab: 'books' },
        { name: 'Transactions', icon: BarChart3, tab: 'transactions' },
        { name: 'Requests', icon: AlertCircle, tab: 'requests' }
      );
    } else {
      baseItems.push(
        { name: 'Books', icon: BookOpen, tab: 'search' },
        { name: 'My Books', icon: BookOpen, tab: 'my-books' },
        { name: 'Recommendations', icon: Star, tab: 'recommendations' }
      );
    }

    baseItems.push(
      { name: 'AI Assistant', icon: MessageCircle, tab: 'ai' }
    );

    return baseItems;
  };

  return (
    <div className="sidebar">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-center">Digital Library</h1>
        <p className="text-sm text-gray-400 text-center mt-2">
          {user?.name} ({user?.role})
        </p>
      </div>

      <nav className="space-y-2">
        {getNavItems().map((item) => (
          <button
            key={item.name}
            onClick={() => handleNavClick(item.tab)}
            className="sidebar-item w-full flex items-center space-x-3 text-left hover:bg-gray-800 transition-colors duration-200"
          >
            <item.icon size={20} />
            <span>{item.name}</span>
          </button>
        ))}
      </nav>

      <div className="absolute bottom-4 left-4 right-4">
        <button
          onClick={handleLogout}
          className="flex items-center space-x-3 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors duration-200 border border-red-500"
        >
          <LogOut size={24} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
