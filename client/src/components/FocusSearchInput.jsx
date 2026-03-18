import React, { useRef, useState } from 'react';
import { Search } from 'lucide-react';

const FocusSearchInput = ({ value, onChange }) => {
  const inputRef = useRef(null);
  const [internalValue, setInternalValue] = useState(value || '');

  const handleChange = (e) => {
    const newValue = e.target.value;
    setInternalValue(newValue);
    if (onChange) {
      onChange(newValue);
    }
  };

  // Update internal value when prop changes
  React.useEffect(() => {
    setInternalValue(value || '');
  }, [value]);

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
      <input
        ref={inputRef}
        type="text"
        placeholder="Search books..."
        className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        value={internalValue}
        onChange={handleChange}
      />
    </div>
  );
};

export default FocusSearchInput;
