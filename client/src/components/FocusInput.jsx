import React, { useRef, useState } from 'react';

const FocusInput = ({ placeholder, value, onChange, type = "text", required = false, min = null }) => {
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
    <input
      ref={inputRef}
      type={type}
      placeholder={placeholder}
      required={required}
      min={min}
      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
      value={internalValue}
      onChange={handleChange}
    />
  );
};

export default FocusInput;
