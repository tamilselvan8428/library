import React from 'react';
import FocusInput from './FocusInput';

const NewAddBookForm = ({ showAddBook, bookData, handleInputChange, handleAddBook, setShowAddBook }) => {
  if (!showAddBook) return null;

  return (
    <div className="mb-4 p-4 bg-gray-50 rounded-lg">
      <h4 className="font-semibold mb-3">Add New Book</h4>
      <form onSubmit={handleAddBook} className="grid grid-cols-2 gap-4">
        <FocusInput
          placeholder="Title"
          required
          value={bookData.title}
          onChange={(value) => handleInputChange('title', value)}
        />
        <FocusInput
          placeholder="Author"
          required
          value={bookData.author}
          onChange={(value) => handleInputChange('author', value)}
        />
        <FocusInput
          placeholder="Category"
          required
          value={bookData.category}
          onChange={(value) => handleInputChange('category', value)}
        />
        <FocusInput
          type="number"
          placeholder="Total Copies"
          required
          min="1"
          value={bookData.totalCopies}
          onChange={(value) => handleInputChange('totalCopies', parseInt(value) || 1)}
        />
        <FocusInput
          placeholder="ISBN"
          value={bookData.isbn}
          onChange={(value) => handleInputChange('isbn', value)}
        />
        <FocusInput
          placeholder="Description"
          value={bookData.description}
          onChange={(value) => handleInputChange('description', value)}
        />
        <div className="col-span-2 flex space-x-2">
          <button type="submit" className="btn btn-primary">Add Book</button>
          <button
            type="button"
            onClick={() => setShowAddBook(false)}
            className="btn btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewAddBookForm;
