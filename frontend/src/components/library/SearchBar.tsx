import "./SearchBar.css";

import React from "react";
import { useDebounce } from "../../hooks/useDebounce";

interface SearchBarProps {
  placeholder?: string;
  delay?: number;
  onChange: (value: string) => void;
  className?: string;
  minLength?: number;
}

export default function SearchBar({
  placeholder = "Search...",
  delay = 300,
  onChange,
  className,
  minLength = 2,
}: SearchBarProps) {
  const [value, setValue] = React.useState("");
  const debouncedValue = useDebounce(value, delay);

  const lastValueRef = React.useRef<string>("");

  React.useEffect(() => {
    const shouldEmit =
      debouncedValue.length === 0 || debouncedValue.length >= minLength;

    if (shouldEmit && debouncedValue !== lastValueRef.current) {
      onChange(debouncedValue);
      lastValueRef.current = debouncedValue;
    }
  }, [debouncedValue, minLength, onChange]);

  return (
    <div className={`search-bar ${className ?? ""}`}>
      <span className="icon icon-search"></span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="clear-btn"
          onClick={() => setValue("")}
          aria-label="Clear search"
        >
          <span className="icon icon-close"></span>
        </button>
      )}
    </div>
  );
}
