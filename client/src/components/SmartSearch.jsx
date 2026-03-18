import React, { useState } from 'react';
import { Search, BookOpen, ExternalLink, AlertCircle, TrendingUp, Bookmark } from 'lucide-react';
import BookResultCard from './BookResultCard';

const SmartSearch = ({ searchQuery, onSearch, books, user, credentials }) => {
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [onlineSources, setOnlineSources] = useState([]);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  // Initialize with all books when component mounts or books change
  React.useEffect(() => {
    if (books.length > 0 && !searchQuery) {
      setSearchResults(books);
      setAnalysis(`Browse our collection of ${books.length} books`);
    }
  }, [books, searchQuery]);

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => {
      setMessage('');
      setMessageType('');
    }, 3000);
  };

  const handleRequestBook = async (bookId) => {
    try {
      const response = await fetch('/api/request-book', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId,
          userId: user.id,
          email: credentials?.email,
          password: credentials?.password
        })
      });

      if (response.ok) {
        showMessage('Book request submitted! Librarian will approve and issue the book.', 'success');
        // Refresh the books to update availability
        setTimeout(() => window.location.reload(), 1500);
      } else {
        const errorData = await response.json();
        showMessage(errorData.message || 'Error requesting book', 'error');
      }
    } catch (error) {
      console.error('Error requesting book:', error);
      showMessage('Error requesting book', 'error');
    }
  };

  const handleReserveBook = async (bookId) => {
    try {
      const response = await fetch('/api/reserve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId,
          userId: user.id,
          email: credentials?.email,
          password: credentials?.password
        })
      });

      if (response.ok) {
        showMessage('Book reserved successfully!', 'success');
      } else {
        const errorData = await response.json();
        showMessage(errorData.message || 'Error reserving book', 'error');
      }
    } catch (error) {
      console.error('Error reserving book:', error);
      showMessage('Error reserving book', 'error');
    }
  };

  const handleSmartSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const response = await fetch('/api/ai/smart-search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: searchQuery,
          userId: user.id,
          userEmail: credentials?.email,
          userPassword: credentials?.password
        })
      });

      const data = await response.json();
      
      setSearchResults(data.books || []);
      setAnalysis(data.analysis || '');
      setOnlineSources(data.onlineSources || []);
      
    } catch (error) {
      console.error('Smart search error:', error);
      // Fallback to basic search
      const filteredBooks = books.filter(book => 
        book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setSearchResults(filteredBooks);
      setAnalysis('Basic search results for: ' + searchQuery);
      setOnlineSources([]);
    } finally {
      setIsSearching(false);
    }
  };

  const OnlineSourceCard = ({ source }) => (
    <div className="border rounded-lg p-3 bg-green-50">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 text-sm">{source.title}</h4>
          <p className="text-xs text-gray-600">{source.platform}</p>
          <p className="text-xs text-gray-500 mt-1">{source.description}</p>
        </div>
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-2 p-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          <ExternalLink size={16} />
        </a>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {message && (
        <div className={`p-4 rounded-lg border ${
          messageType === 'success' 
            ? 'bg-green-50 border-green-200 text-green-800' 
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {message}
        </div>
      )}

      <div className="flex space-x-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Ask for books, topics, or get recommendations..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSmartSearch()}
          />
        </div>
        <button
          onClick={handleSmartSearch}
          disabled={isSearching || !searchQuery.trim()}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Search size={20} />
          <span>{isSearching ? 'Searching...' : 'Smart Search'}</span>
        </button>
      </div>

      {analysis && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center mb-2">
            <TrendingUp size={20} className="text-blue-600 mr-2" />
            <h3 className="font-semibold text-blue-900">Book Analysis</h3>
          </div>
          <p className="text-blue-800">{analysis}</p>
        </div>
      )}

      {isSearching && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
            <p className="text-blue-800">Searching for books...</p>
          </div>
        </div>
      )}

      {searchResults.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 flex items-center">
            <BookOpen size={20} className="mr-2" />
            Available Books ({searchResults.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {searchResults.map((book) => (
              <BookResultCard 
                key={book._id} 
                book={book} 
                onRequestBook={handleRequestBook}
                onReserveBook={handleReserveBook}
              />
            ))}
          </div>
        </div>
      )}

      {searchResults.length === 0 && !isSearching && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle size={20} className="text-yellow-600 mr-2" />
            <p className="text-yellow-800">
              {searchQuery ? 'No books found matching your search.' : 'No books available in the library.'}
            </p>
          </div>
        </div>
      )}

      {onlineSources.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 flex items-center">
            <ExternalLink size={20} className="mr-2 text-green-600" />
            Online Sources
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {onlineSources.map((source, index) => (
              <OnlineSourceCard key={index} source={source} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartSearch;
