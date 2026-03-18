import React from 'react';

const SimpleInput = ({ placeholder, value, onChange, type = "text", required = false, min = null }) => {
  return (
    <input
      type={type}
      placeholder={placeholder}
      required={required}
      min={min}
      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
      value={value}
      onChange={onChange}
    />
  );
};

export default SimpleInput;
