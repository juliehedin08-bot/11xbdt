import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X, Check } from 'lucide-react';
import { COUNTRIES, Country } from '../data/countries';

interface CountryCodeSelectProps {
  selectedCountry: Country;
  onSelectCountry: (country: Country) => void;
  id?: string;
}

export const CountryCodeSelect: React.FC<CountryCodeSelectProps> = ({
  selectedCountry,
  onSelectCountry,
  id = 'country-code-select'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      // Auto-focus search input when opened
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Filter countries based on search term
  const query = searchQuery.trim().toLowerCase();
  const filteredCountries = COUNTRIES.filter((c) => {
    if (!query) return true;
    return (
      c.name.toLowerCase().includes(query) ||
      (c.nameBn && c.nameBn.toLowerCase().includes(query)) ||
      c.dialCode.includes(query) ||
      c.code.toLowerCase().includes(query)
    );
  });

  const popularCountries = filteredCountries.filter((c) => c.popular);
  const otherCountries = filteredCountries.filter((c) => !c.popular);

  const handleSelect = (country: Country) => {
    onSelectCountry(country);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div ref={containerRef} className="relative shrink-0" id={id}>
      {/* Trigger Button */}
      <button
        type="button"
        id={`${id}-trigger`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Select Country Code"
        aria-expanded={isOpen}
        className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 md:py-4 border-r border-gray-300 bg-white hover:bg-gray-50 text-black text-xs md:text-base font-semibold transition-colors cursor-pointer select-none rounded-l-lg md:rounded-l-xl"
      >
        <span className="text-base sm:text-lg leading-none" role="img" aria-label={selectedCountry.name}>
          {selectedCountry.flag}
        </span>
        <span className="font-bold text-gray-900">{selectedCountry.dialCode}</span>
        <ChevronDown
          size={14}
          className={`text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div
          id={`${id}-dropdown`}
          className="absolute left-0 top-full mt-1 w-72 sm:w-80 max-w-[90vw] bg-white border border-gray-300 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col animate-in fade-in-0 zoom-in-95 duration-150 text-left"
        >
          {/* Header & Search */}
          <div className="p-2.5 bg-gray-50 border-b border-gray-200">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                id={`${id}-search`}
                placeholder="দেশ বা কান্ট্রি কোড খুঁজুন..."
                value={searchQuery}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-white border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFCC00] focus:border-transparent transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Countries List */}
          <div className="max-h-64 sm:max-h-72 overflow-y-auto divide-y divide-gray-100 overscroll-contain">
            {filteredCountries.length === 0 ? (
              <div className="py-6 px-4 text-center text-xs sm:text-sm text-gray-500">
                কোনো দেশ খুঁজে পাওয়া যায়নি
              </div>
            ) : (
              <>
                {/* Popular Group if no search query or if any popular matches query */}
                {popularCountries.length > 0 && !query && (
                  <div>
                    <div className="px-3 py-1.5 bg-gray-100/80 text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider">
                      জনপ্রিয় / Popular
                    </div>
                    {popularCountries.map((country) => (
                      <button
                        key={`pop-${country.code}-${country.dialCode}`}
                        type="button"
                        onClick={() => handleSelect(country)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs sm:text-sm transition-colors text-left hover:bg-[#FFCC00]/15 ${
                          selectedCountry.code === country.code ? 'bg-[#FFCC00]/25 font-bold text-black' : 'text-gray-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate pr-2">
                          <span className="text-lg shrink-0">{country.flag}</span>
                          <span className="truncate">
                            {country.name} {country.nameBn && <span className="text-gray-500 text-[11px]">({country.nameBn})</span>}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-mono font-bold text-gray-900">{country.dialCode}</span>
                          {selectedCountry.code === country.code && (
                            <Check className="w-4 h-4 text-black ml-1" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* All Countries */}
                <div>
                  {!query && popularCountries.length > 0 && (
                    <div className="px-3 py-1.5 bg-gray-100/80 text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider">
                      সকল দেশ / All Countries
                    </div>
                  )}
                  {(query ? filteredCountries : otherCountries).map((country) => (
                    <button
                      key={`${country.code}-${country.dialCode}`}
                      type="button"
                      onClick={() => handleSelect(country)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs sm:text-sm transition-colors text-left hover:bg-[#FFCC00]/15 ${
                        selectedCountry.code === country.code ? 'bg-[#FFCC00]/25 font-bold text-black' : 'text-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate pr-2">
                        <span className="text-lg shrink-0">{country.flag}</span>
                        <span className="truncate">
                          {country.name} {country.nameBn && <span className="text-gray-500 text-[11px]">({country.nameBn})</span>}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-mono font-bold text-gray-900">{country.dialCode}</span>
                        {selectedCountry.code === country.code && (
                          <Check className="w-4 h-4 text-black ml-1" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
