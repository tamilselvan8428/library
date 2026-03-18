const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  console.log('Connected to MongoDB');
  
  try {
    // Find and remove the book with duplicate ISBN "1"
    const Book = mongoose.model('Book', new mongoose.Schema({
      title: String,
      author: String,
      category: String,
      totalCopies: Number,
      availableCopies: Number,
      isbn: String,
      description: String,
      createdAt: Date
    }));
    
    const duplicateBook = await Book.findOne({ isbn: "1" });
    if (duplicateBook) {
      await Book.deleteOne({ isbn: "1" });
      console.log('Removed duplicate book with ISBN "1":', duplicateBook.title);
    } else {
      console.log('No book found with ISBN "1"');
    }
    
    console.log('Cleanup completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}).catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});
