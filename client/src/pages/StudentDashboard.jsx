import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { BookOpen, Calendar, DollarSign, Bookmark, MessageCircle, Star } from 'lucide-react';
import AIChatbot from '../components/AIChatbot';
import SmartSearch from '../components/SmartSearch';

const StudentDashboard = () => {
  const { user, credentials } = useAuth();
  const [books, setBooks] = useState([]);
  const [myTransactions, setMyTransactions] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('search');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === 'search') {
      fetchBooks();
    } else if (activeTab === 'my-books') {
      fetchMyTransactions();
    } else if (activeTab === 'recommendations') {
      fetchRecommendations();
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

  const fetchBooks = async () => {
    try {
      const response = await axios.get('/api/search-books');
      console.log('Fetched books:', response.data);
      setBooks(response.data);
    } catch (error) {
      console.error('Error fetching books:', error);
    }
    setLoading(false);
  };

  const fetchMyTransactions = async () => {
    try {
      const response = await axios.get('/api/transactions', {
        params: { email: credentials?.email, password: credentials?.password }
      });
      setMyTransactions(response.data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
    setLoading(false);
  };

  const fetchRecommendations = async () => {
    try {
      const response = await axios.post('/api/ai/recommend', {
        userId: user.id
      });
      setRecommendations(response.data);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      // Set fallback recommendations if AI fails
      setRecommendations([]);
    }
    setLoading(false);
  };

  const handleReserveBook = async (bookId) => {
    try {
      await axios.post('/api/reserve', {
        bookId,
        userId: user.id,
        email: credentials?.email,
        password: credentials?.password
      });
      alert('Book reserved successfully!');
    } catch (error) {
      console.error('Error reserving book:', error);
      alert('Error reserving book');
    }
  };

  const handleRequestBook = async (bookId) => {
    try {
      // Create a book request transaction
      await axios.post('/api/issue', {
        bookId,
        userId: user.id,
        email: credentials?.email,
        password: credentials?.password
      });
      alert('Book request sent! Librarian will approve and issue the book.');
      fetchBooks(); // Refresh books to update availability
    } catch (error) {
      console.error('Error requesting book:', error);
      alert('Error requesting book');
    }
  };

  const handleSmartSearch = async () => {
    try {
      const response = await axios.post('/api/ai/search', {
        query: searchQuery
      });
      setBooks(response.data);
    } catch (error) {
      console.error('Error in smart search:', error);
      // Fallback to normal search if AI fails
      const filteredBooks = books.filter(book => 
        book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setBooks(filteredBooks);
    }
  };

  const BookCard = ({ book, showReserve = false }) => (
    <div className="card hover:shadow-lg transition-shadow duration-200">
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
        <div className="flex justify-between items-start">
          <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 flex-1">{book.title}</h3>
          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full ml-2">
            {book.category}
          </span>
        </div>
        
        <p className="text-sm text-gray-600">by {book.author}</p>
        
        <p className="text-sm text-gray-500 line-clamp-2">
          {book.description || 'No description available'}
        </p>
        
        <div className="flex items-center justify-between">
          <span className={`text-sm font-medium ${
            book.availableCopies > 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {book.availableCopies > 0 ? `${book.availableCopies} available` : 'Not available'}
          </span>
          <span className="text-xs text-gray-500">
            {book.availableCopies}/{book.totalCopies}
          </span>
        </div>
        
        <div className="flex space-x-2 pt-2">
          {book.availableCopies > 0 ? (
            <button
              onClick={() => handleRequestBook(book._id)}
              className="flex-1 btn btn-primary text-sm flex items-center justify-center space-x-1"
            >
              <BookOpen size={16} />
              <span>Request</span>
            </button>
          ) : (
            showReserve && (
              <button
                onClick={() => handleReserveBook(book._id)}
                className="flex-1 btn btn-secondary text-sm flex items-center justify-center space-x-1"
              >
                <Bookmark size={16} />
                <span>Reserve</span>
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );

  const TransactionCard = ({ transaction }) => {
    const isOverdue = new Date() > new Date(transaction.dueDate) && transaction.status === 'issued';
    const daysOverdue = isOverdue ? Math.ceil((new Date() - new Date(transaction.dueDate)) / (1000 * 60 * 60 * 24)) : 0;
    const fine = daysOverdue * 5;

    return (
      <div className={`card ${isOverdue ? 'border-red-300 bg-red-50' : ''}`}>
        <div className="flex space-x-4">
          <div className="flex-shrink-0">
            {transaction.bookId?.image ? (
              <img 
                src={transaction.bookId.image} 
                alt={transaction.bookId?.title}
                className="h-32 w-24 object-cover rounded"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://picsum.photos/seed/book-cover/96/128.jpg';
                }}
              />
            ) : (
              <div className="h-32 w-24 bg-gray-200 rounded flex items-center justify-center">
                <BookOpen size={32} className="text-gray-400" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{transaction.bookId?.title}</h3>
                <p className="text-sm text-gray-600">by {transaction.bookId?.author}</p>
              </div>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                transaction.status === 'issued' ? 'bg-yellow-100 text-yellow-800' :
                'bg-green-100 text-green-800'
              }`}>
                {transaction.status}
              </span>
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex items-center text-gray-600">
                <Calendar size={16} className="mr-2" />
                Due: {new Date(transaction.dueDate).toLocaleDateString()}
              </div>
              
              {transaction.status === 'issued' && (
                <div className="flex items-center text-gray-600">
                  <DollarSign size={16} className="mr-2" />
                  {isOverdue ? `Fine: $${fine}` : 'No fine'}
                </div>
              )}
            </div>
            
            {isOverdue && (
              <div className="mt-3 p-2 bg-red-100 text-red-700 rounded text-sm">
                <strong>Overdue by {daysOverdue} days</strong>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const getFilteredBooks = () => {
    const filteredBooks = books.filter(book => 
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    console.log('Search query:', searchQuery);
    console.log('Total books:', books.length);
    console.log('Filtered books:', filteredBooks.length);
    
    return filteredBooks;
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Student Dashboard</h1>
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('search')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'search' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Search Books
          </button>
          <button
            onClick={() => setActiveTab('my-books')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'my-books' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            My Books
          </button>
          <button
            onClick={() => setActiveTab('recommendations')}
            className={`px-4 py-2 rounded-lg ${
              activeTab === 'recommendations' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Recommendations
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

      {activeTab === 'search' && (
        <div className="space-y-6">
          <SmartSearch
            searchQuery={searchQuery}
            onSearch={setSearchQuery}
            books={books}
            user={user}
            credentials={credentials}
          />
        </div>
      )}

      {activeTab === 'my-books' && (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">My Borrowed Books</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myTransactions.map((transaction) => (
              <TransactionCard key={transaction._id} transaction={transaction} />
            ))}
          </div>
        </div>
      )}

      {activeTab === 'recommendations' && (
        <div className="space-y-6">
          <div className="flex items-center space-x-2 mb-4">
            <Star className="text-yellow-500" size={24} />
            <h2 className="text-xl font-semibold text-gray-900">AI Recommendations for You</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.length > 0 ? (
              recommendations.map((book, index) => (
                <div key={index} className="card hover:shadow-lg transition-shadow duration-200">
                  <div className="flex space-x-4">
                    <div className="flex-shrink-0">
                      {book.image ? (
                        <img 
                          src={book.image} 
                          alt={book.title}
                          className="h-32 w-24 object-cover rounded"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://picsum.photos/seed/book-cover/96/128.jpg';
                          }}
                        />
                      ) : (
                        <div className="h-32 w-24 bg-gray-200 rounded flex items-center justify-center">
                          <BookOpen size={32} className="text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">{book.title}</h3>
                          <p className="text-sm text-gray-600">by {book.author}</p>
                        </div>
                        <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                          Recommended
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-500 mb-3">{book.category}</p>
                      
                      <div className="p-3 bg-purple-50 rounded text-sm text-purple-700">
                        <strong>Why you'll like it:</strong> {book.reason}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <p className="text-gray-500 text-lg">
                  AI recommendations are currently unavailable. Try the search feature instead!
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'ai' && <AIChatbot userId={user.id} />}
    </div>
  );
};

export default StudentDashboard;
