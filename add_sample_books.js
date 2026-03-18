const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  console.log('Connected to MongoDB');
  
  try {
    const bookSchema = new mongoose.Schema({
      title: { type: String, required: true },
      author: { type: String, required: true },
      category: { type: String, required: true },
      totalCopies: { type: Number, required: true, default: 1 },
      availableCopies: { type: Number, required: true, default: 1 },
      isbn: { type: String, unique: true },
      description: { type: String },
      image: { type: String, default: '' },
      createdAt: { type: Date, default: Date.now }
    });
    
    const Book = mongoose.model('Book', bookSchema);
    
    const sampleBooks = [
      {
        title: "The Great Gatsby",
        author: "F. Scott Fitzgerald",
        category: "Fiction",
        totalCopies: 3,
        availableCopies: 2,
        isbn: "9780743273565",
        description: "A classic American novel set in Jazz Age",
        image: "https://picsum.photos/seed/great-gatsby/200/267.jpg"
      },
      {
        title: "Sapiens",
        author: "Yuval Noah Harari",
        category: "History",
        totalCopies: 5,
        availableCopies: 4,
        isbn: "9780062316097",
        description: "A brief history of humankind",
        image: "https://picsum.photos/seed/sapiens-book/200/267.jpg"
      },
      {
        title: "The Lean Startup",
        author: "Eric Ries",
        category: "Technology",
        totalCopies: 2,
        availableCopies: 1,
        isbn: "9780307887894",
        description: "How today's entrepreneurs use continuous innovation",
        image: "https://picsum.photos/seed/lean-startup/200/267.jpg"
      },
      {
        title: "A Brief History of Time",
        author: "Stephen Hawking",
        category: "Science",
        totalCopies: 3,
        availableCopies: 3,
        isbn: "9780553380163",
        description: "From Big Bang to black holes",
        image: "https://picsum.photos/seed/brief-history-time/200/267.jpg"
      },
      {
        title: "To Kill a Mockingbird",
        author: "Harper Lee",
        category: "Fiction",
        totalCopies: 4,
        availableCopies: 2,
        isbn: "9780061120084",
        description: "A gripping tale of racial injustice and childhood innocence",
        image: "https://picsum.photos/seed/to-kill-mockingbird/200/267.jpg"
      },
      {
        title: "Clean Code",
        author: "Robert C. Martin",
        category: "Technology",
        totalCopies: 2,
        availableCopies: 1,
        isbn: "9780132350884",
        description: "A handbook of agile software craftsmanship",
        image: "https://picsum.photos/seed/clean-code/200/267.jpg"
      },
      {
        title: "The Hobbit",
        author: "J.R.R. Tolkien",
        category: "Fiction",
        totalCopies: 5,
        availableCopies: 3,
        isbn: "9780345339683",
        description: "A fantasy adventure of a hobbit's journey",
        image: "https://picsum.photos/seed/the-hobbit/200/267.jpg"
      },
      {
        title: "Cosmos",
        author: "Carl Sagan",
        category: "Science",
        totalCopies: 2,
        availableCopies: 2,
        isbn: "9780345331359",
        description: "A personal journey through universe",
        image: "https://picsum.photos/seed/cosmos-carl-sagan/200/267.jpg"
      }
    ];
    
    for (const bookData of sampleBooks) {
      const existingBook = await Book.findOne({ isbn: bookData.isbn });
      if (!existingBook) {
        const book = new Book(bookData);
        await book.save();
        console.log('Added book:', book.title);
      } else {
        console.log('Book already exists:', existingBook.title);
      }
    }
    
    console.log('Sample books added successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}).catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});
