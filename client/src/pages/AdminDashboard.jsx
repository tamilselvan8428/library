import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Users, BookOpen, TrendingUp, AlertCircle, Check, X, Edit2 } from 'lucide-react';
import AIChatbot from '../components/AIChatbot';

const AdminDashboard = () => {
  const { user, credentials } = useAuth();
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalUsers: 0,
    issuedBooks: 0,
    overdueBooks: 0
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    if (activeTab === 'dashboard') {
      fetchStats();
    } else if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab]);

  // Listen for sidebar navigation clicks
  useEffect(() => {
    const handleSidebarNavClick = (event) => {
      const { tab } = event.detail;
      setActiveTab(tab);
    };

    window.addEventListener('sidebarNavClick', handleSidebarNavClick);
    return () => {
      window.removeEventListener('sidebarNavClick', handleSidebarNavClick);
    };
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/stats', {
        params: { email: credentials?.email, password: credentials?.password }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
    setLoading(false);
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/users', {
        params: { email: credentials?.email, password: credentials?.password }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
    setLoading(false);
  };

  const handleApproveUser = async (userId, status, role) => {
    try {
      await axios.put(`/api/approve-user/${userId}`, {
        email: credentials?.email,
        password: credentials?.password,
        status,
        role
      });
      fetchUsers();
    } catch (error) {
      console.error('Error updating user:', error);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <div className={`card ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <Icon className="h-8 w-8 text-gray-400" />
      </div>
    </div>
  );

  const UsersTable = () => (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">User Management</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((userItem) => (
              <tr key={userItem._id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {userItem.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {userItem.email}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    userItem.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                    userItem.role === 'librarian' ? 'bg-blue-100 text-blue-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {userItem.role}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    userItem.status === 'approved' ? 'bg-green-100 text-green-800' :
                    userItem.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {userItem.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  {userItem.status === 'pending' && (
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleApproveUser(userItem._id, 'approved', userItem.role)}
                        className="text-green-600 hover:text-green-900"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={() => handleApproveUser(userItem._id, 'rejected', userItem.role)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => {
                      const newRole = userItem.role === 'student' ? 'librarian' : 
                                     userItem.role === 'librarian' ? 'admin' : 'student';
                      handleApproveUser(userItem._id, userItem.status, newRole);
                    }}
                    className="text-blue-600 hover:text-blue-900 ml-2"
                  >
                    <Edit2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'dashboard' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'users' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Users
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'ai' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            AI Assistant
          </button>
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Books"
            value={stats.totalBooks}
            icon={BookOpen}
            color="bg-blue-50"
          />
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={Users}
            color="bg-green-50"
          />
          <StatCard
            title="Issued Books"
            value={stats.issuedBooks}
            icon={TrendingUp}
            color="bg-yellow-50"
          />
          <StatCard
            title="Overdue Books"
            value={stats.overdueBooks}
            icon={AlertCircle}
            color="bg-red-50"
          />
        </div>
      )}

      {activeTab === 'users' && <UsersTable />}
      
      {activeTab === 'ai' && <AIChatbot userId={user.id} />}
    </div>
  );
};

export default AdminDashboard;
