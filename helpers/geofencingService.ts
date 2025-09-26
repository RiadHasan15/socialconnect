import { NextRequest } from 'next/server';

export interface GeoLocation {
  ipAddress: string;
  country: string;
  countryCode: string;
  region: string;
  regionCode: string;
  city: string;
  latitude: number;
  longitude: number;
  timezone: string;
  isp: string;
  organization: string;
  asn: string;
  accuracy: number; // 0-100
  source: string;
  timestamp: string;
}

export interface GeoRestriction {
  id: string;
  name: string;
  description: string;
  type: 'country' | 'region' | 'city' | 'coordinates' | 'isp' | 'asn';
  value: string;
  action: 'allow' | 'block' | 'challenge' | 'redirect';
  priority: number;
  enabled: boolean;
  redirectUrl?: string;
  challengeMessage?: string;
  created: string;
  updated: string;
}

export interface GeoFence {
  id: string;
  name: string;
  description: string;
  type: 'circle' | 'polygon' | 'rectangle';
  coordinates: Array<{ lat: number; lng: number }>;
  radius?: number; // for circle type
  action: 'allow' | 'block' | 'challenge' | 'redirect';
  priority: number;
  enabled: boolean;
  redirectUrl?: string;
  challengeMessage?: string;
  created: string;
  updated: string;
}

export interface GeoRestrictionResult {
  allowed: boolean;
  action: 'allow' | 'block' | 'challenge' | 'redirect';
  reason: string;
  restriction?: GeoRestriction;
  fence?: GeoFence;
  location: GeoLocation;
  redirectUrl?: string;
  challengeMessage?: string;
}

export class GeofencingService {
  private static readonly GEO_RESTRICTIONS: GeoRestriction[] = [
    // Country restrictions
    {
      id: 'block_high_risk_countries',
      name: 'Block High Risk Countries',
      description: 'Block access from high-risk countries',
      type: 'country',
      value: 'CN,RU,IR,KP,SY',
      action: 'block',
      priority: 1,
      enabled: false,
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    },
    {
      id: 'challenge_suspicious_countries',
      name: 'Challenge Suspicious Countries',
      description: 'Challenge access from suspicious countries',
      type: 'country',
      value: 'TR,UA,BY,MD',
      action: 'challenge',
      priority: 2,
      enabled: false,
      challengeMessage: 'Additional verification required for your region',
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    },

    // ISP restrictions
    {
      id: 'block_hosting_providers',
      name: 'Block Hosting Providers',
      description: 'Block known hosting providers',
      type: 'isp',
      value: 'Amazon,Google Cloud,Microsoft Azure,DigitalOcean,Linode',
      action: 'block',
      priority: 3,
      enabled: false,
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    },

    // ASN restrictions
    {
      id: 'block_tor_exit_nodes',
      name: 'Block Tor Exit Nodes',
      description: 'Block Tor exit node ASNs',
      type: 'asn',
      value: 'AS9009,AS16276,AS20485',
      action: 'block',
      priority: 1,
      enabled: false,
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    }
  ];

  private static readonly GEO_FENCES: GeoFence[] = [
    // Example: Block specific coordinates (e.g., known data centers)
    {
      id: 'block_data_center_region',
      name: 'Block Data Center Region',
      description: 'Block access from known data center regions',
      type: 'circle',
      coordinates: [{ lat: 37.7749, lng: -122.4194 }], // San Francisco
      radius: 50, // 50km radius
      action: 'block',
      priority: 1,
      enabled: false,
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    }
  ];

  private static readonly LOCATION_CACHE = new Map<string, GeoLocation>();
  private static readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
  private static readonly MAX_CACHE_SIZE = 10000;

  // Check geolocation restrictions
  static async checkGeolocationRestrictions(request: NextRequest): Promise<GeoRestrictionResult> {
    const ipAddress = this.getClientIP(request);
    
    // Get geolocation data
    const location = await this.getGeolocation(ipAddress);
    
    // Check restrictions in priority order
    const sortedRestrictions = this.GEO_RESTRICTIONS
      .filter(r => r.enabled)
      .sort((a, b) => a.priority - b.priority);

    for (const restriction of sortedRestrictions) {
      const matches = this.checkRestrictionMatch(location, restriction);
      if (matches) {
        return {
          allowed: restriction.action === 'allow',
          action: restriction.action,
          reason: `Matched restriction: ${restriction.name}`,
          restriction,
          location,
          redirectUrl: restriction.redirectUrl,
          challengeMessage: restriction.challengeMessage
        };
      }
    }

    // Check geofences
    const sortedFences = this.GEO_FENCES
      .filter(f => f.enabled)
      .sort((a, b) => a.priority - b.priority);

    for (const fence of sortedFences) {
      const matches = this.checkFenceMatch(location, fence);
      if (matches) {
        return {
          allowed: fence.action === 'allow',
          action: fence.action,
          reason: `Matched geofence: ${fence.name}`,
          fence,
          location,
          redirectUrl: fence.redirectUrl,
          challengeMessage: fence.challengeMessage
        };
      }
    }

    // Default: allow access
    return {
      allowed: true,
      action: 'allow',
      reason: 'No restrictions matched',
      location
    };
  }

  // Get geolocation data for IP
  private static async getGeolocation(ipAddress: string): Promise<GeoLocation> {
    // Check cache first
    const cached = this.LOCATION_CACHE.get(ipAddress);
    if (cached && this.isCacheValid(cached)) {
      return cached;
    }

    // Get location from multiple sources
    const location = await this.fetchGeolocation(ipAddress);
    
    // Cache the result
    this.cacheLocation(ipAddress, location);
    
    return location;
  }

  // Fetch geolocation from external service
  private static async fetchGeolocation(ipAddress: string): Promise<GeoLocation> {
    try {
      // Try IP-API first (free, no API key required)
      const response = await fetch(`http://ip-api.com/json/${ipAddress}?fields=status,message,country,countryCode,region,regionName,city,lat,lon,timezone,isp,org,as,query`);
      
      if (response.ok) {
        const data = await response.json();
        
        if (data.status === 'success') {
          return {
            ipAddress: data.query,
            country: data.country,
            countryCode: data.countryCode,
            region: data.regionName,
            regionCode: data.region,
            city: data.city,
            latitude: data.lat,
            longitude: data.lon,
            timezone: data.timezone,
            isp: data.isp,
            organization: data.org,
            asn: data.as,
            accuracy: 80, // IP-API accuracy estimate
            source: 'ip-api',
            timestamp: new Date().toISOString()
          };
        }
      }
    } catch (error) {
      console.error('Failed to fetch geolocation from IP-API:', error);
    }

    // Fallback to default location
    return {
      ipAddress,
      country: 'Unknown',
      countryCode: 'XX',
      region: 'Unknown',
      regionCode: 'XX',
      city: 'Unknown',
      latitude: 0,
      longitude: 0,
      timezone: 'UTC',
      isp: 'Unknown',
      organization: 'Unknown',
      asn: 'Unknown',
      accuracy: 0,
      source: 'fallback',
      timestamp: new Date().toISOString()
    };
  }

  // Check if restriction matches location
  private static checkRestrictionMatch(location: GeoLocation, restriction: GeoRestriction): boolean {
    switch (restriction.type) {
      case 'country':
        const countries = restriction.value.split(',').map(c => c.trim().toUpperCase());
        return countries.includes(location.countryCode.toUpperCase());
      
      case 'region':
        const regions = restriction.value.split(',').map(r => r.trim().toLowerCase());
        return regions.includes(location.region.toLowerCase());
      
      case 'city':
        const cities = restriction.value.split(',').map(c => c.trim().toLowerCase());
        return cities.includes(location.city.toLowerCase());
      
      case 'isp':
        const isps = restriction.value.split(',').map(i => i.trim().toLowerCase());
        return isps.some(isp => location.isp.toLowerCase().includes(isp));
      
      case 'asn':
        const asns = restriction.value.split(',').map(a => a.trim().toUpperCase());
        return asns.some(asn => location.asn.toUpperCase().includes(asn));
      
      case 'coordinates':
        // Parse coordinate restrictions (format: "lat1,lng1,lat2,lng2" for rectangle)
        const coords = restriction.value.split(',').map(c => parseFloat(c.trim()));
        if (coords.length === 4) {
          const [minLat, minLng, maxLat, maxLng] = coords;
          return location.latitude >= minLat && location.latitude <= maxLat &&
                 location.longitude >= minLng && location.longitude <= maxLng;
        }
        return false;
      
      default:
        return false;
    }
  }

  // Check if geofence matches location
  private static checkFenceMatch(location: GeoLocation, fence: GeoFence): boolean {
    switch (fence.type) {
      case 'circle':
        if (fence.coordinates.length === 1 && fence.radius) {
          const center = fence.coordinates[0];
          const distance = this.calculateDistance(
            location.latitude, location.longitude,
            center.lat, center.lng
          );
          return distance <= fence.radius;
        }
        return false;
      
      case 'rectangle':
        if (fence.coordinates.length === 2) {
          const [corner1, corner2] = fence.coordinates;
          const minLat = Math.min(corner1.lat, corner2.lat);
          const maxLat = Math.max(corner1.lat, corner2.lat);
          const minLng = Math.min(corner1.lng, corner2.lng);
          const maxLng = Math.max(corner1.lng, corner2.lng);
          
          return location.latitude >= minLat && location.latitude <= maxLat &&
                 location.longitude >= minLng && location.longitude <= maxLng;
        }
        return false;
      
      case 'polygon':
        return this.isPointInPolygon(
          { lat: location.latitude, lng: location.longitude },
          fence.coordinates
        );
      
      default:
        return false;
    }
  }

  // Calculate distance between two points (Haversine formula)
  private static calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Convert degrees to radians
  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Check if point is inside polygon (ray casting algorithm)
  private static isPointInPolygon(point: { lat: number; lng: number }, polygon: Array<{ lat: number; lng: number }>): boolean {
    let inside = false;
    
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      if (((polygon[i].lng > point.lng) !== (polygon[j].lng > point.lng)) &&
          (point.lat < (polygon[j].lat - polygon[i].lat) * (point.lng - polygon[i].lng) / (polygon[j].lng - polygon[i].lng) + polygon[i].lat)) {
        inside = !inside;
      }
    }
    
    return inside;
  }

  // Check if cache is valid
  private static isCacheValid(location: GeoLocation): boolean {
    const age = Date.now() - new Date(location.timestamp).getTime();
    return age < this.CACHE_TTL;
  }

  // Cache location data
  private static cacheLocation(ipAddress: string, location: GeoLocation): void {
    this.LOCATION_CACHE.set(ipAddress, location);
    
    // Clean up old cache entries
    if (this.LOCATION_CACHE.size > this.MAX_CACHE_SIZE) {
      const entries = Array.from(this.LOCATION_CACHE.entries());
      entries.sort((a, b) => new Date(a[1].timestamp).getTime() - new Date(b[1].timestamp).getTime());
      
      const toDelete = entries.slice(0, entries.length - this.MAX_CACHE_SIZE);
      toDelete.forEach(([ip]) => this.LOCATION_CACHE.delete(ip));
    }
  }

  // Get client IP address
  private static getClientIP(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0] ||
           request.headers.get('x-real-ip') ||
           request.ip ||
           'unknown';
  }

  // Add geo restriction
  static addGeoRestriction(restriction: Omit<GeoRestriction, 'id' | 'created' | 'updated'>): GeoRestriction {
    const newRestriction: GeoRestriction = {
      ...restriction,
      id: crypto.randomUUID(),
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    };

    this.GEO_RESTRICTIONS.push(newRestriction);
    return newRestriction;
  }

  // Update geo restriction
  static updateGeoRestriction(restrictionId: string, updates: Partial<GeoRestriction>): boolean {
    const restrictionIndex = this.GEO_RESTRICTIONS.findIndex(r => r.id === restrictionId);
    if (restrictionIndex === -1) return false;

    this.GEO_RESTRICTIONS[restrictionIndex] = {
      ...this.GEO_RESTRICTIONS[restrictionIndex],
      ...updates,
      updated: new Date().toISOString()
    };
    return true;
  }

  // Add geo fence
  static addGeoFence(fence: Omit<GeoFence, 'id' | 'created' | 'updated'>): GeoFence {
    const newFence: GeoFence = {
      ...fence,
      id: crypto.randomUUID(),
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    };

    this.GEO_FENCES.push(newFence);
    return newFence;
  }

  // Update geo fence
  static updateGeoFence(fenceId: string, updates: Partial<GeoFence>): boolean {
    const fenceIndex = this.GEO_FENCES.findIndex(f => f.id === fenceId);
    if (fenceIndex === -1) return false;

    this.GEO_FENCES[fenceIndex] = {
      ...this.GEO_FENCES[fenceIndex],
      ...updates,
      updated: new Date().toISOString()
    };
    return true;
  }

  // Get all geo restrictions
  static getAllGeoRestrictions(): GeoRestriction[] {
    return [...this.GEO_RESTRICTIONS];
  }

  // Get all geo fences
  static getAllGeoFences(): GeoFence[] {
    return [...this.GEO_FENCES];
  }

  // Get geofencing statistics
  static getGeofencingStats(): {
    totalRestrictions: number;
    activeRestrictions: number;
    totalFences: number;
    activeFences: number;
    restrictionsByType: Record<string, number>;
    restrictionsByAction: Record<string, number>;
    topCountries: Array<{ country: string; count: number }>;
    cacheStats: { size: number; hitRate: number };
  } {
    const activeRestrictions = this.GEO_RESTRICTIONS.filter(r => r.enabled);
    const activeFences = this.GEO_FENCES.filter(f => f.enabled);

    const restrictionsByType: Record<string, number> = {};
    const restrictionsByAction: Record<string, number> = {};
    const countryCounts: Record<string, number> = {};

    for (const restriction of this.GEO_RESTRICTIONS) {
      restrictionsByType[restriction.type] = (restrictionsByType[restriction.type] || 0) + 1;
      restrictionsByAction[restriction.action] = (restrictionsByAction[restriction.action] || 0) + 1;
      
      if (restriction.type === 'country') {
        const countries = restriction.value.split(',');
        for (const country of countries) {
          countryCounts[country.trim()] = (countryCounts[country.trim()] || 0) + 1;
        }
      }
    }

    const topCountries = Object.entries(countryCounts)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalRestrictions: this.GEO_RESTRICTIONS.length,
      activeRestrictions: activeRestrictions.length,
      totalFences: this.GEO_FENCES.length,
      activeFences: activeFences.length,
      restrictionsByType,
      restrictionsByAction,
      topCountries,
      cacheStats: {
        size: this.LOCATION_CACHE.size,
        hitRate: 0 // Would need to track cache hits/misses
      }
    };
  }

  // Create geofencing middleware
  static createGeofencingMiddleware() {
    return async (request: NextRequest): Promise<{
      allowed: boolean;
      action: string;
      reason: string;
      location: GeoLocation;
      redirectUrl?: string;
      challengeMessage?: string;
    }> => {
      const result = await this.checkGeolocationRestrictions(request);

      return {
        allowed: result.allowed,
        action: result.action,
        reason: result.reason,
        location: result.location,
        redirectUrl: result.redirectUrl,
        challengeMessage: result.challengeMessage
      };
    };
  }
}
