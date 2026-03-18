import React from 'react';
import { BookOpen, Bookmark } from 'lucide-react';

const BookResultCard = ({ book, onRequestBook, onReserveBook }) => {
  const isAvailable = book.availableCopies > 0;
  const availabilityStatus = isAvailable ? 'Available' : 'Not Available';
  const availabilityColor = isAvailable ? 'text-green-600' : 'text-red-600';
  
  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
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
          <div className="flex justify-between items-start mb-2">
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">{book.title}</h4>
              <p className="text-sm text-gray-600">by {book.author}</p>
            </div>
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
              isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              {availabilityStatus}
            </span>
          </div>
          
          <p className="text-sm text-gray-500 mb-3">
            {book.description || 'No description available'}
          </p>
          
          <div className="flex justify-between items-center text-sm mb-3">
            <span className="text-gray-500">
              Available: {book.availableCopies}/{book.totalCopies}
            </span>
            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
              {book.category}
            </span>
          </div>

          <div className="flex space-x-2">
            {isAvailable ? (
              <button
                onClick={() => onRequestBook(book._id)}
                className="btn btn-primary text-sm flex items-center space-x-1"
              >
                <BookOpen size={16} />
                <span>Request Book</span>
              </button>
            ) : (
              <button
                onClick={() => onReserveBook(book._id)}
                className="btn btn-secondary text-sm flex items-center space-x-1"
              >
                <Bookmark size={16} />
                <span>Reserve</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookResultCard;
