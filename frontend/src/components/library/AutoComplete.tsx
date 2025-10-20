import "./AutoComplete.css";

import React from "react";
import { useDebounce } from "../../hooks/useDebounce";

interface AutocompleteProps<T> {
  placeholder?: string;
  delay?: number;
  fetchResults: (query: string) => Promise<T[]>;
  renderItem: (item: T) => React.ReactNode;
  onSelect: (item: T) => void;
}

export default function Autocomplete<T>({
  placeholder = "Search...",
  delay = 300,
  fetchResults,
  renderItem,
  onSelect,
}: AutocompleteProps<T>) {
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<T[]>([]);
  const [showDropdown, setShowDropdown] = React.useState(false);
  const [highlightIndex, setHighlightIndex] = React.useState(-1);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, delay);

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      if (debouncedQuery.length < 2) {
        setResults([]);
        setShowDropdown(false);
        return;
      }

      try {
        const data = await fetchResults(debouncedQuery);
        if (!cancelled) {
          setResults(data);
          setShowDropdown(true);
        }
      } catch (e) {
        if (!cancelled) {
          console.error("Autocomplete fetch failed:", e);
          setResults([]);
          setShowDropdown(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, fetchResults]);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (item: T) => {
    onSelect(item);
    setQuery("");
    setResults([]);
    setShowDropdown(false);
    setHighlightIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || results.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightIndex((prev) => (prev + 1) % results.length);
        break;

      case "ArrowUp":
        e.preventDefault();
        setHighlightIndex((prev) => (prev - 1 + results.length) % results.length);
        break;

      case "Enter":
        e.preventDefault();
        if (highlightIndex >= 0) handleSelect(results[highlightIndex]);
        break;

      case "Escape":
        e.preventDefault();
        setQuery("");
        setResults([]);
        setShowDropdown(false);
        setHighlightIndex(-1);
        break;
    }
  };

  return (
    <div className="autocomplete" ref={wrapperRef}>
      <div className="autocomplete-input-wrapper">
        <span className="icon icon-search"></span>
        <input
          type="text"
          value={query}
          placeholder={placeholder}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        {query && (
          <button
            type="button"
            className="clear-btn"
            onClick={() => {
              setQuery("");
              setShowDropdown(false);
            }}
            aria-label="Clear search"
          >
            <span className="icon icon-close"></span>
          </button>
        )}
      </div>

      {showDropdown && (
        <ul className="autocomplete-dropdown">
          {results.length > 0 ? (
            results.map((item, i) => (
              <li
                key={i}
                className={i === highlightIndex ? "highlighted" : ""}
                onMouseEnter={() => setHighlightIndex(i)}
                onMouseLeave={() => setHighlightIndex(-1)}
                onClick={() => handleSelect(item)}
              >
                {renderItem(item)}
              </li>
            ))
          ) : (
            <li className="no-results" aria-disabled="true">
              <em>No results</em>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
