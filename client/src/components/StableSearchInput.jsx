import React, { useRef, useCallback } from 'react';
import { Search } from 'lucide-react';

const StableSearchInput = React.memo(({ value, onChange }) => {
  const inputRef = useRef(null);
  
  const handleChange = useCallback((e) => {
    onChange(e);
  }, [onChange]);
  
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
      <input
        ref={inputRef}
        type="text"
        placeholder="Search books..."
        className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        value={value}
        onChange={handleChange}
      />
    </div>
  );
});

export default StableSearchInput;
