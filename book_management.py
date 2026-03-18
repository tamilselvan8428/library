import json
import datetime
from typing import List, Dict, Optional

class Book:
    def __init__(self, title: str, author: str, isbn: str = "", category: str = "", 
                 total_copies: int = 1, available_copies: int = 1, 
                 description: str = "", book_id: str = None):
        self.book_id = book_id or str(hash(title + author + isbn))
        self.title = title
        self.author = author
        self.isbn = isbn
        self.category = category
        self.total_copies = total_copies
        self.available_copies = available_copies
        self.description = description
        self.created_at = datetime.datetime.now()
        self.updated_at = datetime.datetime.now()
    
    def to_dict(self) -> Dict:
        return {
            'book_id': self.book_id,
            'title': self.title,
            'author': self.author,
            'isbn': self.isbn,
            'category': self.category,
            'total_copies': self.total_copies,
            'available_copies': self.available_copies,
            'description': self.description,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }
    
    def __str__(self):
        return f"{self.title} by {self.author}"
    
    def __repr__(self):
        return f"Book(id={self.book_id}, title='{self.title}', author='{self.author}')"

class BookManager:
    def __init__(self, data_file: str = "books.json"):
        self.data_file = data_file
        self.books: Dict[str, Book] = {}
        self.load_books()
    
    def load_books(self):
        """Load books from JSON file"""
        try:
            with open(self.data_file, 'r') as f:
                data = json.load(f)
                for book_data in data:
                    book = Book(**book_data)
                    self.books[book.book_id] = book
            print(f"Loaded {len(self.books)} books from {self.data_file}")
        except FileNotFoundError:
            print(f"Creating new book database at {self.data_file}")
            self.save_books()
        except json.JSONDecodeError:
            print("Error reading book data. Starting with empty database.")
            self.books = {}
    
    def save_books(self):
        """Save books to JSON file"""
        try:
            with open(self.data_file, 'w') as f:
                books_data = [book.to_dict() for book in self.books.values()]
                json.dump(books_data, f, indent=2, default=str)
            print(f"Saved {len(self.books)} books to {self.data_file}")
        except Exception as e:
            print(f"Error saving books: {e}")
    
    def add_book(self, title: str, author: str, **kwargs) -> bool:
        """Add a new book to the collection"""
        if not title.strip() or not author.strip():
            print("Error: Title and author are required")
            return False
        
        book = Book(title=title, author=author, **kwargs)
        self.books[book.book_id] = book
        self.save_books()
        print(f"Added book: {book}")
        return True
    
    def remove_book(self, book_id: str) -> bool:
        """Remove a book by ID"""
        if book_id in self.books:
            book = self.books.pop(book_id)
            self.save_books()
            print(f"Removed book: {book}")
            return True
        else:
            print(f"Book with ID {book_id} not found")
            return False
    
    def find_book(self, search_term: str) -> List[Book]:
        """Search for books by title, author, or ISBN"""
        if not search_term:
            return list(self.books.values())
        
        search_term = search_term.lower()
        results = []
        
        for book in self.books.values():
            if (search_term in book.title.lower() or 
                search_term in book.author.lower() or 
                search_term in book.isbn.lower() or
                search_term in book.category.lower()):
                results.append(book)
        
        return results
    
    def get_book(self, book_id: str) -> Optional[Book]:
        """Get a specific book by ID"""
        return self.books.get(book_id)
    
    def update_book(self, book_id: str, **kwargs) -> bool:
        """Update book information"""
        if book_id not in self.books:
            print(f"Book with ID {book_id} not found")
            return False
        
        book = self.books[book_id]
        for key, value in kwargs.items():
            if hasattr(book, key):
                setattr(book, key, value)
                book.updated_at = datetime.datetime.now()
        
        self.save_books()
        print(f"Updated book: {book}")
        return True
    
    def list_books(self, category: str = None) -> List[Book]:
        """List all books, optionally filtered by category"""
        books = list(self.books.values())
        if category:
            books = [book for book in books if book.category.lower() == category.lower()]
        return sorted(books, key=lambda x: x.title)
    
    def get_statistics(self) -> Dict:
        """Get library statistics"""
        total_books = len(self.books)
        total_copies = sum(book.total_copies for book in self.books.values())
        available_copies = sum(book.available_copies for book in self.books.values())
        issued_copies = total_copies - available_copies
        
        categories = {}
        for book in self.books.values():
            categories[book.category] = categories.get(book.category, 0) + 1
        
        return {
            'total_books': total_books,
            'total_copies': total_copies,
            'available_copies': available_copies,
            'issued_copies': issued_copies,
            'categories': categories
        }

def main():
    """Main program interface"""
    manager = BookManager()
    
    print("📚 Digital Library Book Management System")
    print("=" * 50)
    
    while True:
        print("\n📋 Menu:")
        print("1. Add Book")
        print("2. Search Books")
        print("3. List All Books")
        print("4. Update Book")
        print("5. Remove Book")
        print("6. View Statistics")
        print("7. Exit")
        
        choice = input("\nEnter your choice (1-7): ").strip()
        
        if choice == '1':
            add_book_menu(manager)
        elif choice == '2':
            search_books_menu(manager)
        elif choice == '3':
            list_books_menu(manager)
        elif choice == '4':
            update_book_menu(manager)
        elif choice == '5':
            remove_book_menu(manager)
        elif choice == '6':
            show_statistics(manager)
        elif choice == '7':
            print("👋 Goodbye!")
            break
        else:
            print("❌ Invalid choice. Please try again.")

def add_book_menu(manager):
    """Menu for adding a new book"""
    print("\n📖 Add New Book")
    print("-" * 20)
    
    title = input("Title: ").strip()
    author = input("Author: ").strip()
    isbn = input("ISBN (optional): ").strip()
    category = input("Category (optional): ").strip()
    description = input("Description (optional): ").strip()
    
    try:
        total_copies = int(input("Total Copies (default 1): ").strip() or "1")
    except ValueError:
        total_copies = 1
    
    kwargs = {
        'isbn': isbn,
        'category': category,
        'description': description,
        'total_copies': total_copies,
        'available_copies': total_copies
    }
    
    if manager.add_book(title, author, **kwargs):
        print("✅ Book added successfully!")
    else:
        print("❌ Failed to add book.")

def search_books_menu(manager):
    """Menu for searching books"""
    print("\n🔍 Search Books")
    print("-" * 20)
    
    search_term = input("Enter search term (title, author, ISBN, or category): ").strip()
    results = manager.find_book(search_term)
    
    if results:
        print(f"\n📚 Found {len(results)} books:")
        for i, book in enumerate(results, 1):
            print(f"{i}. {book}")
            print(f"   ISBN: {book.isbn}")
            print(f"   Category: {book.category}")
            print(f"   Available: {book.available_copies}/{book.total_copies}")
    else:
        print("📭 No books found matching your search.")

def list_books_menu(manager):
    """Menu for listing books"""
    print("\n📋 All Books")
    print("-" * 20)
    
    category_filter = input("Filter by category (leave empty for all): ").strip()
    books = manager.list_books(category_filter if category_filter else None)
    
    if books:
        print(f"\n📚 Total books: {len(books)}")
        for i, book in enumerate(books, 1):
            print(f"{i}. {book}")
            print(f"   📖 ISBN: {book.isbn}")
            print(f"   📂 Category: {book.category}")
            print(f"   📊 Available: {book.available_copies}/{book.total_copies}")
    else:
        print("📭 No books found.")

def update_book_menu(manager):
    """Menu for updating a book"""
    print("\n✏️ Update Book")
    print("-" * 20)
    
    book_id = input("Enter Book ID or search term: ").strip()
    
    # Try to find by ID first
    book = manager.get_book(book_id)
    
    # If not found by ID, search for it
    if not book:
        search_results = manager.find_book(book_id)
        if search_results:
            print("\n📚 Found books:")
            for i, result_book in enumerate(search_results, 1):
                print(f"{i}. {result_book} (ID: {result_book.book_id})")
            
            try:
                choice = int(input("\nSelect book to update (number): ")) - 1
                if 1 <= choice <= len(search_results):
                    book = search_results[choice - 1]
            except ValueError:
                print("❌ Invalid selection.")
                return
        else:
            print("❌ No books found.")
            return
    
    if book:
        print(f"\n📖 Current book details:")
        print(f"Title: {book.title}")
        print(f"Author: {book.author}")
        print(f"ISBN: {book.isbn}")
        print(f"Category: {book.category}")
        print(f"Total Copies: {book.total_copies}")
        print(f"Available Copies: {book.available_copies}")
        print(f"Description: {book.description}")
        
        print("\nEnter new values (leave empty to keep current):")
        
        new_title = input(f"Title [{book.title}]: ").strip()
        new_author = input(f"Author [{book.author}]: ").strip()
        new_isbn = input(f"ISBN [{book.isbn}]: ").strip()
        new_category = input(f"Category [{book.category}]: ").strip()
        new_description = input(f"Description [{book.description}]: ").strip()
        
        try:
            new_total = input(f"Total Copies [{book.total_copies}]: ").strip()
            new_total_copies = int(new_total) if new_total else book.total_copies
        except ValueError:
            new_total_copies = book.total_copies
        
        try:
            new_available = input(f"Available Copies [{book.available_copies}]: ").strip()
            new_available_copies = int(new_available) if new_available else book.available_copies
        except ValueError:
            new_available_copies = book.available_copies
        
        updates = {}
        if new_title: updates['title'] = new_title
        if new_author: updates['author'] = new_author
        if new_isbn: updates['isbn'] = new_isbn
        if new_category: updates['category'] = new_category
        if new_description: updates['description'] = new_description
        if new_total != str(book.total_copies): updates['total_copies'] = new_total_copies
        if new_available != str(book.available_copies): updates['available_copies'] = new_available_copies
        
        if manager.update_book(book.book_id, **updates):
            print("✅ Book updated successfully!")
        else:
            print("❌ Failed to update book.")

def remove_book_menu(manager):
    """Menu for removing a book"""
    print("\n🗑️ Remove Book")
    print("-" * 20)
    
    book_id = input("Enter Book ID or search term: ").strip()
    
    # Try to find by ID first
    book = manager.get_book(book_id)
    
    # If not found by ID, search for it
    if not book:
        search_results = manager.find_book(book_id)
        if search_results:
            print("\n📚 Found books:")
            for i, result_book in enumerate(search_results, 1):
                print(f"{i}. {result_book} (ID: {result_book.book_id})")
            
            try:
                choice = int(input("\nSelect book to remove (number): ")) - 1
                if 1 <= choice <= len(search_results):
                    book = search_results[choice - 1]
            except ValueError:
                print("❌ Invalid selection.")
                return
        else:
            print("❌ No books found.")
            return
    
    if book:
        print(f"\n📖 Book to remove:")
        print(f"{book}")
        print(f"ISBN: {book.isbn}")
        print(f"Category: {book.category}")
        
        confirm = input("\nAre you sure you want to remove this book? (yes/no): ").strip().lower()
        if confirm in ['yes', 'y']:
            if manager.remove_book(book.book_id):
                print("✅ Book removed successfully!")
            else:
                print("❌ Failed to remove book.")
        else:
            print("❌ Book removal cancelled.")

def show_statistics(manager):
    """Display library statistics"""
    print("\n📊 Library Statistics")
    print("-" * 30)
    
    stats = manager.get_statistics()
    
    print(f"📚 Total Books: {stats['total_books']}")
    print(f"📖 Total Copies: {stats['total_copies']}")
    print(f"✅ Available Copies: {stats['available_copies']}")
    print(f"📤 Issued Copies: {stats['issued_copies']}")
    
    print(f"\n📂 Books by Category:")
    for category, count in stats['categories'].items():
        print(f"  {category}: {count}")

if __name__ == "__main__":
    main()
