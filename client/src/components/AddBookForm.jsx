import React from 'react';
import StableInput from './StableInput';

const AddBookForm = React.memo(({ showAddBook, bookData, handleInputChange, handleAddBook, setShowAddBook }) => {
  if (!showAddBook) return null;

  return (
    <div className="mb-4 p-4 bg-gray-50 rounded-lg">
      <h4 className="font-semibold mb-3">Add New Book</h4>
      <form onSubmit={handleAddBook} className="grid grid-cols-2 gap-4">
        <StableInput
          placeholder="Title"
          required
          value={bookData.title}
          onChange={(e) => handleInputChange('title', e.target.value)}
        />
        <StableInput
          placeholder="Author"
          required
          value={bookData.author}
          onChange={(e) => handleInputChange('author', e.target.value)}
        />
        <StableInput
          placeholder="Category"
          required
          value={bookData.category}
          onChange={(e) => handleInputChange('category', e.target.value)}
        />
        <StableInput
          type="number"
          placeholder="Total Copies"
          required
          min="1"
          value={bookData.totalCopies}
          onChange={(e) => handleInputChange('totalCopies', parseInt(e.target.value) || 1)}
        />
        <StableInput
          placeholder="ISBN"
          value={bookData.isbn}
          onChange={(e) => handleInputChange('isbn', e.target.value)}
        />
        <StableInput
          placeholder="Description"
          value={bookData.description}
          onChange={(e) => handleInputChange('description', e.target.value)}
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
});

export default AddBookForm;
