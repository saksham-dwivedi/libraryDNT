import { useState, useEffect } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import { Search, Plus, BookOpen, Clock, AlertCircle } from 'lucide-react';
import PdfThumbnail from './PdfThumbnail';

export default function Dashboard({ user, token }) {
  const [books, setBooks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Admin Form state
  const [newBook, setNewBook] = useState({ title: '', author: '', description: '', totalCopies: 1, pdf: null });
  const [showAddForm, setShowAddForm] = useState(false);

  const fetchBooks = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/books`);
      setBooks(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTransactions = async () => {
    try {
      const endpoint = user.role === 'admin' ? '/api/transactions/all' : '/api/transactions/my';
      const res = await axios.get(`${import.meta.env.VITE_API_URL}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransactions(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchBooks(), fetchTransactions()]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', newBook.title);
      formData.append('author', newBook.author);
      if (newBook.description) formData.append('description', newBook.description);
      formData.append('totalCopies', newBook.totalCopies);
      formData.append('availableCopies', newBook.totalCopies);
      if (newBook.pdf) formData.append('pdf', newBook.pdf);

      await axios.post(`${import.meta.env.VITE_API_URL}/api/books`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setShowAddForm(false);
      setNewBook({ title: '', author: '', description: '', totalCopies: 1, pdf: null });
      fetchBooks();
    } catch (err) {
      alert('Error adding book: ' + err.response?.data?.message || err.message);
    }
  };

  const handleBorrow = async (bookId) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/borrow`, { bookId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error borrowing');
    }
  };

  const handleReturn = async (transactionId) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/return/${transactionId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadData();
    } catch (err) {
      alert('Error returning book');
    }
  };

  const handleDownloadReceipt = (tx) => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text("LibraSync - Transaction Receipt", 20, 30);
    doc.setFontSize(12);
    doc.text(`Receipt ID: ${tx._id}`, 20, 50);
    doc.text(`Date of Return: ${new Date(tx.returnDate).toLocaleDateString()}`, 20, 60);
    doc.setLineWidth(0.5);
    doc.line(20, 65, 190, 65);
    doc.setFontSize(14);
    doc.text(`Book Title: ${tx.book?.title}`, 20, 80);
    doc.text(`Account User: ${tx.user?.name || user.name}`, 20, 90);
    doc.text(`Borrowed On: ${new Date(tx.borrowDate).toLocaleDateString()}`, 20, 100);
    doc.text(`Due By: ${new Date(tx.dueDate).toLocaleDateString()}`, 20, 110);
    doc.setFont("helvetica", "bold");
    doc.text(`Late Fine Addressed: Rs. ${tx.fine}`, 20, 130);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.text("Thank you for using LibraSync Digital Library!", 20, 150);
    doc.save(`Receipt-${tx._id}.pdf`);
  };

  const filteredBooks = books.filter(b => b.title.toLowerCase().includes(searchTerm.toLowerCase()) || b.author.toLowerCase().includes(searchTerm.toLowerCase()));

  if (loading) return <div className="flex justify-center mt-20"><div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-8">
      {/* Top Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Library Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {user.role === 'admin' ? 'Manage your library catalog and monitor transactions.' : 'Explore our collection and manage your borrowings.'}
          </p>
        </div>
        
        {user.role === 'admin' && (
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus className="h-5 w-5" /> Add New Book
          </button>
        )}
      </div>

      {user.role === 'admin' && showAddForm && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-lg font-bold mb-4 dark:text-white">Add a New Book</h3>
          <form onSubmit={handleAddBook} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input 
              type="text" placeholder="Title" required
              value={newBook.title} onChange={e => setNewBook({...newBook, title: e.target.value})}
              className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg dark:text-white"
            />
            <input 
              type="text" placeholder="Author" required
              value={newBook.author} onChange={e => setNewBook({...newBook, author: e.target.value})}
              className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg dark:text-white"
            />
            <input 
              type="number" placeholder="Total Copies" required min="1"
              value={newBook.totalCopies} onChange={e => setNewBook({...newBook, totalCopies: parseInt(e.target.value)})}
              className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg dark:text-white"
            />
             <input 
              type="text" placeholder="Description (optional)"
              value={newBook.description} onChange={e => setNewBook({...newBook, description: e.target.value})}
              className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg dark:text-white md:col-span-2"
            />
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Upload PDF (optional)</label>
              <input 
                type="file" accept="application/pdf"
                onChange={e => setNewBook({...newBook, pdf: e.target.files[0]})}
                className="w-full text-sm text-gray-500 dark:text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-gray-700 dark:file:text-gray-300 transition-all"
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
               <button type="submit" className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium">Save Book</button>
            </div>
          </form>
        </div>
      )}

      {/* Book Catalog */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold dark:text-white flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-blue-500" /> Book Catalog
          </h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input 
              type="text" placeholder="Search books..."
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full focus:ring-2 focus:ring-blue-500 w-64 dark:text-white transition-shadow"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredBooks.map(book => (
            <div key={book._id} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col hover:shadow-md transition-shadow">
              <div className="mb-4">
                <PdfThumbnail
                  pdfUrl={book.pdfUrl ? `${import.meta.env.VITE_API_URL}${book.pdfUrl}` : null}
                  height="160px"
                />
              </div>
              <h3 className="font-bold text-lg dark:text-white truncate" title={book.title}>{book.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 truncate">by {book.author}</p>
              <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center">
                <span className={`text-xs font-medium px-2 py-1 rounded-md ${book.availableCopies > 0 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                  {book.availableCopies} left
                </span>
                <div className="flex gap-2">
                  {book.pdfUrl && (
                    <a href={`http://localhost:5001${book.pdfUrl}`} target="_blank" rel="noopener noreferrer" className="text-xs bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-400 px-3 py-1.5 rounded-lg font-medium transition-colors">
                      View PDF
                    </a>
                  )}
                  {user.role === 'user' && book.availableCopies > 0 && (
                    <button onClick={() => handleBorrow(book._id)} className="text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 px-3 py-1.5 rounded-lg font-medium transition-colors">
                      Borrow
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filteredBooks.length === 0 && <div className="col-span-full py-10 text-center text-gray-500">No books found.</div>}
        </div>
      </div>

      {/* Transactions Section */}
      <div className="pt-8">
         <h2 className="text-xl font-bold dark:text-white flex items-center gap-2 mb-6">
            <Clock className="h-6 w-6 text-purple-500" /> 
            {user.role === 'admin' ? 'All Transactions' : 'My Borrowings'}
         </h2>
         <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200">
                  <tr>
                    <th className="px-6 py-4 font-medium">Book</th>
                    {user.role === 'admin' && <th className="px-6 py-4 font-medium">User</th>}
                    <th className="px-6 py-4 font-medium">Borrowed On</th>
                    <th className="px-6 py-4 font-medium">Due By</th>
                    <th className="px-6 py-4 font-medium">Status & Fine</th>
                    <th className="px-6 py-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {transactions.map(tx => (
                    <tr key={tx._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/20 transition-colors">
                      <td className="px-6 py-4 font-medium dark:text-white">{tx.book?.title}</td>
                      {user.role === 'admin' && <td className="px-6 py-4">{tx.user?.name}</td>}
                      <td className="px-6 py-4">{new Date(tx.borrowDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4">{new Date(tx.dueDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        {tx.returnDate ? (
                          <div className="flex flex-col gap-2">
                            <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-md text-xs font-medium w-fit">
                              Returned (Fine: ₹{tx.fine})
                            </span>
                            <button onClick={() => handleDownloadReceipt(tx)} className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400 px-2 py-1 rounded-md font-medium transition-colors w-fit border border-indigo-200 dark:border-indigo-800">
                              Download Receipt
                            </button>
                          </div>
                        ) : (
                          new Date() > new Date(tx.dueDate) ? 
                            <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-md text-xs font-medium">
                              <AlertCircle className="w-3 h-3" /> Overdue (Fine: ₹{Math.ceil(Math.abs(new Date() - new Date(tx.dueDate)) / (1000 * 60 * 60 * 24)) * 5})
                            </span>
                          : <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-md text-xs font-medium">
                              Active
                            </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {!tx.returnDate && user.role === 'user' && (
                          <button onClick={() => handleReturn(tx._id)} className="text-orange-600 hover:text-orange-700 dark:text-orange-400 hover:underline font-medium">
                            Return Book
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan={user.role === 'admin' ? 6 : 5} className="px-6 py-8 text-center text-gray-500">
                        No transactions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
         </div>
      </div>
    </div>
  );
}
