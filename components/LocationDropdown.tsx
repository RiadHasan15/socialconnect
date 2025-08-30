import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, MapPin, Search, Users, Globe, Navigation } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { LocationService, Country, City, LocationData } from '../helpers/locationService';
import styles from './LocationDropdown.module.css';

interface LocationDropdownProps {
  onLocationChange: (countryCode: string | null, cityName: string | null) => void;
  selectedLocation: LocationData;
}

export const LocationDropdown: React.FC<LocationDropdownProps> = ({
  onLocationChange,
  selectedLocation
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [isLoadingNearMe, setIsLoadingNearMe] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const countries = LocationService.getCountries();
  const popularCities = LocationService.getPopularCities();
  const searchResults = searchQuery ? LocationService.searchLocations(searchQuery) : [];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load initial country selection
  useEffect(() => {
    if (selectedLocation.selectedCountry) {
      const country = countries.find(c => c.code === selectedLocation.selectedCountry);
      setSelectedCountry(country || null);
    }
  }, [selectedLocation.selectedCountry, countries]);

  const handleLocationSelect = (countryCode: string | null, cityName: string | null) => {
    onLocationChange(countryCode, cityName);
    LocationService.saveLocationPreference(countryCode, cityName);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleNearMeClick = async () => {
    setIsLoadingNearMe(true);
    try {
      const nearLocation = await LocationService.getNearMeLocation();
      if (nearLocation) {
        handleLocationSelect(nearLocation.selectedCountry, nearLocation.selectedCity);
      }
    } catch (error) {
      console.error('Error getting near me location:', error);
    } finally {
      setIsLoadingNearMe(false);
    }
  };

  const formatDisplayLocation = () => {
    if (!selectedLocation.selectedCountry) {
      return 'Worldwide';
    }
    return LocationService.formatLocation(selectedLocation.selectedCountry, selectedLocation.selectedCity);
  };

  const formatUserCount = (count: number) => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}k`;
    }
    return count.toString();
  };

  return (
    <div className={styles.locationDropdown} ref={dropdownRef}>
      <Button
        variant="outline"
        className={styles.dropdownTrigger}
        onClick={() => setIsOpen(!isOpen)}
      >
        <MapPin size={16} />
        <span className={styles.locationText}>
          {formatDisplayLocation()}
          <span className={styles.userCount}>
            ({formatUserCount(selectedLocation.userCount)} creators)
          </span>
        </span>
        <ChevronDown size={16} className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`} />
      </Button>

      {isOpen && (
        <div className={styles.dropdownContent}>
          {/* Search Input */}
          <div className={styles.searchSection}>
            <div className={styles.searchInputWrapper}>
              <Search size={16} className={styles.searchIcon} />
              <Input
                type="text"
                placeholder="Search locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>

          {/* Search Results */}
          {searchQuery && searchResults.length > 0 && (
            <div className={styles.section}>
              <div className={styles.sectionTitle}>Search Results</div>
              {searchResults.slice(0, 5).map((result, index) => (
                <button
                  key={index}
                  className={styles.locationItem}
                  onClick={() => handleLocationSelect(
                    result.country.code,
                    result.city?.name || null
                  )}
                >
                  <span className={styles.locationName}>{result.match}</span>
                  <span className={styles.userCount}>
                    {formatUserCount(
                      LocationService.getUserCountForLocation(
                        result.country.code,
                        result.city?.name
                      )
                    )} creators
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Options */}
          {!searchQuery && (
            <>
              <div className={styles.section}>
                <button
                  className={`${styles.locationItem} ${styles.specialItem}`}
                  onClick={() => handleLocationSelect(null, null)}
                >
                  <Globe size={16} />
                  <span className={styles.locationName}>Worldwide</span>
                  <span className={styles.userCount}>
                    {formatUserCount(LocationService.getUserCountForLocation())} creators
                  </span>
                </button>

                <button
                  className={`${styles.locationItem} ${styles.specialItem}`}
                  onClick={handleNearMeClick}
                  disabled={isLoadingNearMe}
                >
                  <Navigation size={16} />
                  <span className={styles.locationName}>
                    {isLoadingNearMe ? 'Finding location...' : 'Near Me'}
                  </span>
                  {!isLoadingNearMe && (
                    <span className={styles.userCount}>Use my location</span>
                  )}
                </button>
              </div>

              {/* Popular Cities */}
              <div className={styles.section}>
                <div className={styles.sectionTitle}>Popular Cities</div>
                {popularCities.slice(0, 6).map((city) => (
                  <button
                    key={`${city.countryCode}-${city.name}`}
                    className={`${styles.locationItem} ${
                      selectedLocation.selectedCountry === city.countryCode &&
                      selectedLocation.selectedCity === city.name
                        ? styles.selectedItem
                        : ''
                    }`}
                    onClick={() => handleLocationSelect(city.countryCode, city.name)}
                  >
                    <span className={styles.locationName}>
                      {city.flag} {city.name}, {city.country}
                    </span>
                    <span className={styles.userCount}>
                      {formatUserCount(city.userCount)} creators
                    </span>
                  </button>
                ))}
              </div>

              {/* Countries */}
              <div className={styles.section}>
                <div className={styles.sectionTitle}>Browse by Country</div>
                {countries.map((country) => (
                  <div key={country.code} className={styles.countrySection}>
                    <button
                      className={`${styles.locationItem} ${styles.countryItem} ${
                        selectedLocation.selectedCountry === country.code &&
                        !selectedLocation.selectedCity
                          ? styles.selectedItem
                          : ''
                      }`}
                      onClick={() => {
                        if (selectedCountry?.code === country.code) {
                          setSelectedCountry(null);
                        } else {
                          setSelectedCountry(country);
                          handleLocationSelect(country.code, null);
                        }
                      }}
                    >
                      <span className={styles.locationName}>
                        {country.flag} {country.name}
                      </span>
                      <span className={styles.userCount}>
                        {formatUserCount(
                          LocationService.getUserCountForLocation(country.code)
                        )} creators
                      </span>
                    </button>

                    {/* Show cities if country is expanded */}
                    {selectedCountry?.code === country.code && (
                      <div className={styles.cityList}>
                        {country.cities.map((city) => (
                          <button
                            key={city.name}
                            className={`${styles.locationItem} ${styles.cityItem} ${
                              selectedLocation.selectedCountry === country.code &&
                              selectedLocation.selectedCity === city.name
                                ? styles.selectedItem
                                : ''
                            }`}
                            onClick={() => handleLocationSelect(country.code, city.name)}
                          >
                            <span className={styles.locationName}>{city.name}</span>
                            <span className={styles.userCount}>
                              {formatUserCount(city.userCount)} creators
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* No Results */}
          {searchQuery && searchResults.length === 0 && (
            <div className={styles.noResults}>
              <Users size={24} className={styles.noResultsIcon} />
              <span>No locations found</span>
              <small>Try searching for a different city or country</small>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
