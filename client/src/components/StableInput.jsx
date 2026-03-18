import React, { useRef, useCallback } from 'react';

const StableInput = React.memo(({ placeholder, value, onChange, type = "text", required = false, min = null, className = "" }) => {
  const inputRef = useRef(null);
  
  const handleChange = useCallback((e) => {
    onChange(e);
  }, [onChange]);
  
  return (
    <input
      ref={inputRef}
      type={type}
      placeholder={placeholder}
      required={required}
      min={min}
      className={`px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 ${className}`}
      value={value}
      onChange={handleChange}
    />
  );
});

export default StableInput;
