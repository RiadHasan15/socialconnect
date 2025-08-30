/**
 * Location Service for User Discovery
 * Handles location data, filtering, and geographic search functionality
 */

export interface Country {
  code: string;
  name: string;
  flag: string;
  cities: City[];
}

export interface City {
  name: string;
  userCount: number;
  isPopular: boolean;
}

export interface LocationData {
  selectedCountry: string | null;
  selectedCity: string | null;
  userCount: number;
}

// Popular locations data
export const POPULAR_LOCATIONS: Country[] = [
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    cities: [
      { name: 'London', userCount: 1250, isPopular: true },
      { name: 'Manchester', userCount: 340, isPopular: true },
      { name: 'Birmingham', userCount: 280, isPopular: false },
      { name: 'Liverpool', userCount: 195, isPopular: false },
      { name: 'Bristol', userCount: 165, isPopular: false },
      { name: 'Edinburgh', userCount: 145, isPopular: false },
      { name: 'Leeds', userCount: 125, isPopular: false },
      { name: 'Glasgow', userCount: 110, isPopular: false }
    ]
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    cities: [
      { name: 'New York', userCount: 2100, isPopular: true },
      { name: 'Los Angeles', userCount: 1850, isPopular: true },
      { name: 'Chicago', userCount: 890, isPopular: true },
      { name: 'Miami', userCount: 720, isPopular: true },
      { name: 'Austin', userCount: 580, isPopular: true },
      { name: 'San Francisco', userCount: 650, isPopular: false },
      { name: 'Seattle', userCount: 420, isPopular: false },
      { name: 'Atlanta', userCount: 380, isPopular: false },
      { name: 'Denver', userCount: 290, isPopular: false },
      { name: 'Las Vegas', userCount: 350, isPopular: false }
    ]
  },
  {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    cities: [
      { name: 'Toronto', userCount: 450, isPopular: true },
      { name: 'Vancouver', userCount: 320, isPopular: true },
      { name: 'Montreal', userCount: 285, isPopular: true },
      { name: 'Calgary', userCount: 165, isPopular: false },
      { name: 'Ottawa', userCount: 125, isPopular: false },
      { name: 'Edmonton', userCount: 95, isPopular: false }
    ]
  },
  {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    cities: [
      { name: 'Sydney', userCount: 380, isPopular: true },
      { name: 'Melbourne', userCount: 340, isPopular: true },
      { name: 'Brisbane', userCount: 190, isPopular: true },
      { name: 'Perth', userCount: 145, isPopular: false },
      { name: 'Adelaide', userCount: 85, isPopular: false },
      { name: 'Canberra', userCount: 45, isPopular: false }
    ]
  },
  {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    cities: [
      { name: 'Berlin', userCount: 290, isPopular: true },
      { name: 'Munich', userCount: 185, isPopular: true },
      { name: 'Hamburg', userCount: 165, isPopular: false },
      { name: 'Frankfurt', userCount: 125, isPopular: false },
      { name: 'Cologne', userCount: 95, isPopular: false },
      { name: 'Stuttgart', userCount: 75, isPopular: false }
    ]
  },
  {
    code: 'FR',
    name: 'France',
    flag: '🇫🇷',
    cities: [
      { name: 'Paris', userCount: 420, isPopular: true },
      { name: 'Lyon', userCount: 145, isPopular: true },
      { name: 'Marseille', userCount: 125, isPopular: false },
      { name: 'Nice', userCount: 95, isPopular: false },
      { name: 'Toulouse', userCount: 85, isPopular: false },
      { name: 'Bordeaux', userCount: 75, isPopular: false }
    ]
  },
  {
    code: 'NL',
    name: 'Netherlands',
    flag: '🇳🇱',
    cities: [
      { name: 'Amsterdam', userCount: 185, isPopular: true },
      { name: 'Rotterdam', userCount: 85, isPopular: false },
      { name: 'The Hague', userCount: 65, isPopular: false },
      { name: 'Utrecht', userCount: 55, isPopular: false }
    ]
  },
  {
    code: 'ES',
    name: 'Spain',
    flag: '🇪🇸',
    cities: [
      { name: 'Madrid', userCount: 165, isPopular: true },
      { name: 'Barcelona', userCount: 155, isPopular: true },
      { name: 'Valencia', userCount: 75, isPopular: false },
      { name: 'Seville', userCount: 55, isPopular: false }
    ]
  }
];

export class LocationService {
  /**
   * Get all available countries
   */
  static getCountries(): Country[] {
    return POPULAR_LOCATIONS;
  }

  /**
   * Get cities for a specific country
   */
  static getCitiesForCountry(countryCode: string): City[] {
    const country = POPULAR_LOCATIONS.find(c => c.code === countryCode);
    return country?.cities || [];
  }

  /**
   * Get popular cities across all countries
   */
  static getPopularCities(): Array<City & { country: string; countryCode: string; flag: string }> {
    const popularCities: Array<City & { country: string; countryCode: string; flag: string }> = [];
    
    POPULAR_LOCATIONS.forEach(country => {
      country.cities
        .filter(city => city.isPopular)
        .forEach(city => {
          popularCities.push({
            ...city,
            country: country.name,
            countryCode: country.code,
            flag: country.flag
          });
        });
    });

    // Sort by user count descending
    return popularCities.sort((a, b) => b.userCount - a.userCount);
  }

  /**
   * Get total user count for a location
   */
  static getUserCountForLocation(countryCode?: string, cityName?: string): number {
    if (!countryCode) {
      return POPULAR_LOCATIONS.reduce((total, country) => 
        total + country.cities.reduce((cityTotal, city) => cityTotal + city.userCount, 0), 0
      );
    }

    const country = POPULAR_LOCATIONS.find(c => c.code === countryCode);
    if (!country) return 0;

    if (!cityName) {
      return country.cities.reduce((total, city) => total + city.userCount, 0);
    }

    const city = country.cities.find(c => c.name === cityName);
    return city?.userCount || 0;
  }

  /**
   * Format location string for display
   */
  static formatLocation(countryCode?: string, cityName?: string): string {
    if (!countryCode) return 'Worldwide';
    
    const country = POPULAR_LOCATIONS.find(c => c.code === countryCode);
    if (!country) return 'Unknown Location';

    if (!cityName) return country.name;

    return `${cityName}, ${country.name}`;
  }

  /**
   * Get location preferences from localStorage
   */
  static getStoredLocationPreference(): LocationData {
    try {
      const stored = localStorage.getItem('location_preference');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          selectedCountry: parsed.selectedCountry || null,
          selectedCity: parsed.selectedCity || null,
          userCount: this.getUserCountForLocation(parsed.selectedCountry, parsed.selectedCity)
        };
      }
    } catch (error) {
      console.error('Error loading location preference:', error);
    }
    
    return {
      selectedCountry: null,
      selectedCity: null,
      userCount: this.getUserCountForLocation()
    };
  }

  /**
   * Save location preferences to localStorage
   */
  static saveLocationPreference(countryCode: string | null, cityName: string | null): void {
    try {
      const preference = {
        selectedCountry: countryCode,
        selectedCity: cityName,
        lastUpdated: new Date().toISOString()
      };
      localStorage.setItem('location_preference', JSON.stringify(preference));
    } catch (error) {
      console.error('Error saving location preference:', error);
    }
  }

  /**
   * Search locations by query
   */
  static searchLocations(query: string): Array<{ country: Country; city?: City; match: string }> {
    const results: Array<{ country: Country; city?: City; match: string }> = [];
    const lowercaseQuery = query.toLowerCase();

    POPULAR_LOCATIONS.forEach(country => {
      // Check country name match
      if (country.name.toLowerCase().includes(lowercaseQuery)) {
        results.push({
          country,
          match: `${country.flag} ${country.name}`
        });
      }

      // Check city name matches
      country.cities.forEach(city => {
        if (city.name.toLowerCase().includes(lowercaseQuery)) {
          results.push({
            country,
            city,
            match: `${country.flag} ${city.name}, ${country.name}`
          });
        }
      });
    });

    return results;
  }

  /**
   * Get "Near Me" location using browser geolocation (if available)
   */
  static async getNearMeLocation(): Promise<LocationData | null> {
    if (!navigator.geolocation) {
      console.warn('Geolocation not supported');
      return null;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // In a real app, you'd reverse geocode these coordinates
          // For now, we'll just return a mock result
          console.log('Got coordinates:', position.coords.latitude, position.coords.longitude);
          
          // Mock: assume user is in London for demo
          resolve({
            selectedCountry: 'GB',
            selectedCity: 'London',
            userCount: this.getUserCountForLocation('GB', 'London')
          });
        },
        (error) => {
          console.error('Geolocation error:', error);
          resolve(null);
        },
        {
          timeout: 5000,
          enableHighAccuracy: false
        }
      );
    });
  }
}
