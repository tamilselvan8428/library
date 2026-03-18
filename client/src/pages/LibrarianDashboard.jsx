import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { BookOpen, Plus, Edit2, Trash2, Users, TrendingUp, AlertCircle } from 'lucide-react';
import AIChatbot from '../components/AIChatbot';
import SimpleSearchInput from '../components/SimpleSearchInput';
import SimpleAddBookForm from '../components/SimpleAddBookForm';

const LibrarianDashboard = () => {
  const { user, credentials } = useAuth();
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalUsers: 0,
    issuedBooks: 0,
    overdueBooks: 0
  });
  const [books, setBooks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [bookRequests, setBookRequests] = useState([]);
  const [showAddBook, setShowAddBook] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [bookData, setBookData] = useState({
    title: '',
    author: '',
    category: '',
    totalCopies: 1,
    isbn: '',
    description: '',
    image: ''
  });
  const [editingBook, setEditingBook] = useState(null);

  const handleInputChange = useCallback((field, value) => {
    setBookData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const response = await axios.get('/api/stats', {
        params: { email: credentials?.email, password: credentials?.password }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
    setLoading(false);
  }, [credentials]);

  const fetchBooks = useCallback(async () => {
    try {
      const response = await axios.get('/api/search-books');
      setBooks(response.data);
    } catch (error) {
      console.error('Error fetching books:', error);
    }
    setLoading(false);
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      const response = await axios.get('/api/transactions', {
        params: { email: credentials?.email, password: credentials?.password }
      });
      setTransactions(response.data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
    setLoading(false);
  }, [credentials]);

  const fetchBookRequests = useCallback(async () => {
    try {
      const response = await axios.get('/api/book-requests', {
        params: { email: credentials?.email, password: credentials?.password }
      });
      setBookRequests(response.data);
    } catch (error) {
      console.error('Error fetching book requests:', error);
    }
  }, [credentials]);

  // Load data once on mount
  useEffect(() => {
    fetchStats();
    fetchBooks();
    fetchTransactions();
    fetchBookRequests();
  }, []);

  // Poll for live updates every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      // Always refresh transactions
      fetchTransactions();
      
      // Refresh book requests if on requests tab
      if (activeTab === 'requests') {
        fetchBookRequests();
      }
    }, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [activeTab, credentials]);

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

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/add-book', {
        title: bookData.title,
        author: bookData.author,
        category: bookData.category,
        totalCopies: bookData.totalCopies,
        isbn: bookData.isbn,
        description: bookData.description,
        image: bookData.image,
        email: credentials?.email,
        password: credentials?.password
      });
      setShowAddBook(false);
      setBookData({
        title: '',
        author: '',
        category: '',
        totalCopies: 1,
        isbn: '',
        description: '',
        image: ''
      });
      fetchBooks();
    } catch (error) {
      console.error('Error adding book:', error);
    }
  };

  const handleDeleteBook = async (bookId) => {
    try {
      await axios.delete(`/api/book/${bookId}`, {
        data: {
          email: credentials?.email,
          password: credentials?.password || ''
        }
      });
      fetchBooks();
    } catch (error) {
      console.error('Error deleting book:', error);
    }
  };

  const handleEditBook = (book) => {
    setEditingBook(book);
    setBookData({
      title: book.title,
      author: book.author,
      category: book.category,
      totalCopies: book.totalCopies,
      isbn: book.isbn,
      description: book.description,
      image: book.image
    });
  };

  const handleUpdateBook = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/book/${editingBook._id}`, {
        title: bookData.title,
        author: bookData.author,
        category: bookData.category,
        totalCopies: bookData.totalCopies,
        isbn: bookData.isbn,
        description: bookData.description,
        image: bookData.image,
        email: credentials?.email,
        password: credentials?.password
      });
      setEditingBook(null);
      setBookData({
        title: '',
        author: '',
        category: '',
        totalCopies: 1,
        isbn: '',
        description: '',
        image: ''
      });
      fetchBooks();
    } catch (error) {
      console.error('Error updating book:', error);
    }
  };

  const handleCancelEdit = () => {
    setEditingBook(null);
    setBookData({
      title: '',
      author: '',
      category: '',
      totalCopies: 1,
      isbn: '',
      description: '',
      image: ''
    });
  };

  const handleIssueBook = async (bookId, userId) => {
    try {
      await axios.post('/api/issue', {
        bookId,
        userId,
        email: credentials?.email,
        password: credentials?.password
      });
      fetchTransactions();
      fetchBooks();
    } catch (error) {
      console.error('Error issuing book:', error);
    }
  };

  const handleReturnBook = async (transactionId) => {
    try {
      await axios.post('/api/return-book', {
        transactionId,
        email: credentials?.email,
        password: credentials?.password
      });
      fetchTransactions();
      fetchBooks();
    } catch (error) {
      console.error('Error returning book:', error);
    }
  };

  const handleApproveRequest = async (requestId) => {
    try {
      await axios.post('/api/approve-request', {
        requestId,
        email: credentials?.email,
        password: credentials?.password
      });
      
      // Immediate refresh of all relevant data
      await Promise.all([
        fetchBookRequests(),
        fetchTransactions(),
        fetchBooks()
      ]);
      
      console.log('Book request approved and issued successfully!');
    } catch (error) {
      console.error('Error approving request:', error);
      alert('Error approving request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await axios.post('/api/reject-request', {
        requestId,
        email: credentials?.email,
        password: credentials?.password
      });
      
      // Immediate refresh of book requests
      await fetchBookRequests();
      
      console.log('Book request rejected successfully!');
    } catch (error) {
      console.error('Error rejecting request:', error);
      alert('Error rejecting request');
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

  const BooksTable = React.memo(() => (
    <div className="card">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold">Book Management</h3>
        <div className="flex space-x-2">
          <SimpleSearchInput 
            value={searchQuery}
            onChange={handleSearchChange}
          />
          <button
            onClick={() => setShowAddBook(true)}
            className="btn btn-primary flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>Add Book</span>
          </button>
        </div>
      </div>

      {/* Edit Book Modal */}
      {editingBook && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Edit Book</h3>
              <button
                onClick={handleCancelEdit}
                className="text-gray-400 hover:text-gray-600"
              >
                <span className="text-xl">&times;</span>
              </button>
            </div>
            
            <form onSubmit={handleUpdateBook} className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={bookData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Author</label>
                <input
                  type="text"
                  required
                  value={bookData.author}
                  onChange={(e) => handleInputChange('author', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <input
                  type="text"
                  required
                  value={bookData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Total Copies</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={bookData.totalCopies}
                  onChange={(e) => handleInputChange('totalCopies', parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ISBN</label>
                <input
                  type="text"
                  value={bookData.isbn}
                  onChange={(e) => handleInputChange('isbn', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                <input
                  type="text"
                  value={bookData.image}
                  onChange={(e) => handleInputChange('image', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={bookData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div className="col-span-2 flex space-x-2 pt-4">
                <button type="submit" className="btn btn-primary">
                  Update Book
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SimpleAddBookForm 
        showAddBook={showAddBook}
        bookData={bookData}
        handleInputChange={handleInputChange}
        handleAddBook={handleAddBook}
        setShowAddBook={setShowAddBook}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {books.filter(book => 
          book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.category.toLowerCase().includes(searchQuery.toLowerCase())
        ).map((book) => (
          <div key={book._id} className="card hover:shadow-lg transition-shadow duration-200">
            <div className="aspect-[3/4] mb-4">
              {book.image ? (
                <img 
                  src={book.image} 
                  alt={book.title}
                  className="w-full h-full object-cover rounded-lg"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://picsum.photos/seed/book-cover/200/267.jpg';
                  }}
                />
              ) : (
                <div className="w-full h-full bg-gray-200 rounded-lg flex items-center justify-center">
                  <BookOpen size={48} className="text-gray-400" />
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold text-gray-900 text-sm line-clamp-2">{book.title}</h4>
              <p className="text-sm text-gray-600">by {book.author}</p>
              
              <div className="flex items-center justify-between">
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                  {book.category}
                </span>
                <span className={`text-sm font-medium ${
                  book.availableCopies > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {book.availableCopies}/{book.totalCopies}
                </span>
              </div>
              
              <div className="flex space-x-2 pt-2">
                <button
                  onClick={() => handleEditBook(book)}
                  className="flex-1 btn btn-secondary text-sm flex items-center justify-center space-x-1"
                >
                  <Edit2 size={16} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDeleteBook(book._id)}
                  className="flex-1 btn btn-secondary text-sm flex items-center justify-center space-x-1"
                >
                  <Trash2 size={16} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  ));

  const TransactionsTable = () => (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Transaction Management</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Book
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Issue Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Due Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Fine
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {transactions.map((transaction) => (
              <tr key={transaction._id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {transaction.bookId?.title}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {transaction.userId?.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(transaction.issueDate).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(transaction.dueDate).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    transaction.status === 'issued' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {transaction.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <span className={`font-semibold ${
                    transaction.fine > 0 ? 'text-red-600' : 'text-green-600'
                  }`}>
                    ${transaction.fine || 0}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  {transaction.status === 'issued' && (
                    <button
                      onClick={() => handleReturnBook(transaction._id)}
                      className="text-green-600 hover:text-green-900"
                    >
                      Return
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const BookRequestsTable = () => (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Book Requests Management</h3>
      {bookRequests.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No pending book requests</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Book
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Request Date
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
              {bookRequests.map((request) => (
                <tr key={request._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{request.bookId.title}</div>
                      <div className="text-sm text-gray-500">{request.bookId.author}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{request.userId.name}</div>
                    <div className="text-sm text-gray-500">{request.userId.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(request.issueDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                      {request.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleApproveRequest(request._id)}
                      className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleRejectRequest(request._id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Librarian Dashboard</h1>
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
            onClick={() => setActiveTab('books')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'books' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Books
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'transactions' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Transactions
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'requests' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Book Requests ({bookRequests.length})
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

      {activeTab === 'books' && <BooksTable />}
      {activeTab === 'transactions' && <TransactionsTable />}
      {activeTab === 'requests' && <BookRequestsTable />}
      {activeTab === 'ai' && <AIChatbot userId={user.id} />}
    </div>
  );
};

export default LibrarianDashboard;
