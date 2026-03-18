import React from 'react';
import { Search } from 'lucide-react';

const SimpleSearchInput = ({ value, onChange }) => {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
      <input
        type="text"
        placeholder="Search books..."
        className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        value={value}
        onChange={onChange}
      />
    </div>
  );
};

export default SimpleSearchInput;
