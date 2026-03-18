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
    
    const bookUpdates = [
      {
        isbn: "9780743273565",
        image: "https://picsum.photos/seed/great-gatsby/200/267.jpg"
      },
      {
        isbn: "9780062316097",
        image: "https://picsum.photos/seed/sapiens-book/200/267.jpg"
      },
      {
        isbn: "9780307887894",
        image: "https://picsum.photos/seed/lean-startup/200/267.jpg"
      },
      {
        isbn: "9780553380163",
        image: "https://picsum.photos/seed/brief-history-time/200/267.jpg"
      },
      {
        isbn: "9780061120084",
        image: "https://picsum.photos/seed/to-kill-mockingbird/200/267.jpg"
      },
      {
        isbn: "9780132350884",
        image: "https://picsum.photos/seed/clean-code/200/267.jpg"
      },
      {
        isbn: "9780345339683",
        image: "https://picsum.photos/seed/the-hobbit/200/267.jpg"
      },
      {
        isbn: "9780345331359",
        image: "https://picsum.photos/seed/cosmos-carl-sagan/200/267.jpg"
      }
    ];
    
    for (const update of bookUpdates) {
      const book = await Book.findOne({ isbn: update.isbn });
      if (book) {
        book.image = update.image;
        await book.save();
        console.log('Updated book image:', book.title);
      } else {
        console.log('Book not found with ISBN:', update.isbn);
      }
    }
    
    console.log('Book images updated successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}).catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});
