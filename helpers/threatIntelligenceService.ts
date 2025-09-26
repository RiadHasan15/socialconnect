import { NextRequest } from 'next/server';

export interface ThreatIntelligenceData {
  ipAddress: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  isp: string;
  organization: string;
  asn: string;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  threatTypes: string[];
  reputation: number; // 0-100 (100 = good, 0 = bad)
  lastSeen: string;
  firstSeen: string;
  hitCount: number;
  isProxy: boolean;
  isTor: boolean;
  isVpn: boolean;
  isBotnet: boolean;
  isMalware: boolean;
  isSpam: boolean;
  isPhishing: boolean;
  isDDoS: boolean;
  isBruteForce: boolean;
  isScanning: boolean;
  confidence: number; // 0-100
}

export interface ThreatIntelligenceSource {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  priority: number;
  apiKey?: string;
  endpoint: string;
  rateLimit: number; // requests per minute
  lastUsed: string | null;
  successRate: number;
  responseTime: number;
}

export interface ThreatIntelligenceResult {
  isThreat: boolean;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  threatTypes: string[];
  reputation: number;
  sources: string[];
  recommendation: 'allow' | 'challenge' | 'block' | 'monitor';
  data: ThreatIntelligenceData;
}

export class ThreatIntelligenceService {
  private static readonly THREAT_SOURCES: ThreatIntelligenceSource[] = [
    {
      id: 'abuseipdb',
      name: 'AbuseIPDB',
      description: 'IP reputation and abuse database',
      enabled: true,
      priority: 1,
      endpoint: 'https://api.abuseipdb.com/api/v2/check',
      rateLimit: 1000,
      lastUsed: null,
      successRate: 0,
      responseTime: 0
    },
    {
      id: 'virustotal',
      name: 'VirusTotal',
      description: 'Malware and threat intelligence',
      enabled: true,
      priority: 2,
      endpoint: 'https://www.virustotal.com/vtapi/v2/ip-address/report',
      rateLimit: 500,
      lastUsed: null,
      successRate: 0,
      responseTime: 0
    },
    {
      id: 'ipqualityscore',
      name: 'IPQualityScore',
      description: 'IP reputation and fraud detection',
      enabled: true,
      priority: 3,
      endpoint: 'https://ipqualityscore.com/api/json/ip',
      rateLimit: 2000,
      lastUsed: null,
      successRate: 0,
      responseTime: 0
    },
    {
      id: 'ipapi',
      name: 'IP-API',
      description: 'IP geolocation and proxy detection',
      enabled: true,
      priority: 4,
      endpoint: 'http://ip-api.com/json',
      rateLimit: 1000,
      lastUsed: null,
      successRate: 0,
      responseTime: 0
    }
  ];

  private static readonly THREAT_CACHE = new Map<string, ThreatIntelligenceData>();
  private static readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
  private static readonly MAX_CACHE_SIZE = 10000;

  // Check IP against threat intelligence sources
  static async checkThreatIntelligence(ipAddress: string): Promise<ThreatIntelligenceResult> {
    // Check cache first
    const cached = this.THREAT_CACHE.get(ipAddress);
    if (cached && this.isCacheValid(cached)) {
      return this.processThreatData(cached, []);
    }

    // Check multiple sources
    const sources = this.THREAT_SOURCES.filter(source => source.enabled);
    const results = await Promise.allSettled(
      sources.map(source => this.checkSource(ipAddress, source))
    );

    // Combine results
    const threatData = this.combineThreatData(ipAddress, results);
    
    // Cache the result
    this.cacheThreatData(ipAddress, threatData);

    return this.processThreatData(threatData, sources.map(s => s.name));
  }

  // Check single threat intelligence source
  private static async checkSource(ipAddress: string, source: ThreatIntelligenceSource): Promise<ThreatIntelligenceData | null> {
    const startTime = Date.now();
    
    try {
      // Rate limiting check
      if (!this.checkRateLimit(source)) {
        return null;
      }

      let response: Response;
      
      switch (source.id) {
        case 'abuseipdb':
          response = await this.checkAbuseIPDB(ipAddress, source);
          break;
        case 'virustotal':
          response = await this.checkVirusTotal(ipAddress, source);
          break;
        case 'ipqualityscore':
          response = await this.checkIPQualityScore(ipAddress, source);
          break;
        case 'ipapi':
          response = await this.checkIPAPI(ipAddress, source);
          break;
        default:
          return null;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const threatData = this.parseSourceResponse(source.id, data, ipAddress);
      
      // Update source statistics
      this.updateSourceStats(source, startTime, true);
      
      return threatData;
    } catch (error) {
      console.error(`Threat intelligence source ${source.name} failed:`, error);
      this.updateSourceStats(source, startTime, false);
      return null;
    }
  }

  // Check AbuseIPDB
  private static async checkAbuseIPDB(ipAddress: string, source: ThreatIntelligenceSource): Promise<Response> {
    const url = `${source.endpoint}?ipAddress=${ipAddress}&maxAgeInDays=90&verbose`;
    const headers: Record<string, string> = {
      'Accept': 'application/json'
    };

    if (source.apiKey) {
      headers['Key'] = source.apiKey;
    }

    return fetch(url, { headers });
  }

  // Check VirusTotal
  private static async checkVirusTotal(ipAddress: string, source: ThreatIntelligenceSource): Promise<Response> {
    const url = `${source.endpoint}?apikey=${source.apiKey}&ip=${ipAddress}`;
    return fetch(url);
  }

  // Check IPQualityScore
  private static async checkIPQualityScore(ipAddress: string, source: ThreatIntelligenceSource): Promise<Response> {
    const url = `${source.endpoint}/${source.apiKey}/${ipAddress}`;
    return fetch(url);
  }

  // Check IP-API
  private static async checkIPAPI(ipAddress: string, source: ThreatIntelligenceSource): Promise<Response> {
    const url = `${source.endpoint}/${ipAddress}`;
    return fetch(url);
  }

  // Parse source response
  private static parseSourceResponse(sourceId: string, data: any, ipAddress: string): ThreatIntelligenceData {
    const baseData: ThreatIntelligenceData = {
      ipAddress,
      country: 'Unknown',
      countryCode: 'XX',
      region: 'Unknown',
      city: 'Unknown',
      isp: 'Unknown',
      organization: 'Unknown',
      asn: 'Unknown',
      threatLevel: 'low',
      threatTypes: [],
      reputation: 50,
      lastSeen: new Date().toISOString(),
      firstSeen: new Date().toISOString(),
      hitCount: 1,
      isProxy: false,
      isTor: false,
      isVpn: false,
      isBotnet: false,
      isMalware: false,
      isSpam: false,
      isPhishing: false,
      isDDoS: false,
      isBruteForce: false,
      isScanning: false,
      confidence: 0
    };

    switch (sourceId) {
      case 'abuseipdb':
        return this.parseAbuseIPDBResponse(data, baseData);
      case 'virustotal':
        return this.parseVirusTotalResponse(data, baseData);
      case 'ipqualityscore':
        return this.parseIPQualityScoreResponse(data, baseData);
      case 'ipapi':
        return this.parseIPAPIResponse(data, baseData);
      default:
        return baseData;
    }
  }

  // Parse AbuseIPDB response
  private static parseAbuseIPDBResponse(data: any, baseData: ThreatIntelligenceData): ThreatIntelligenceData {
    if (data.data) {
      const abuseData = data.data;
      baseData.reputation = Math.max(0, 100 - (abuseData.abuseConfidencePercentage || 0));
      baseData.confidence = abuseData.abuseConfidencePercentage || 0;
      
      if (abuseData.abuseConfidencePercentage > 75) {
        baseData.threatLevel = 'critical';
        baseData.threatTypes.push('abuse');
      } else if (abuseData.abuseConfidencePercentage > 50) {
        baseData.threatLevel = 'high';
        baseData.threatTypes.push('abuse');
      } else if (abuseData.abuseConfidencePercentage > 25) {
        baseData.threatLevel = 'medium';
        baseData.threatTypes.push('suspicious');
      }

      if (abuseData.usageType === 'hosting') {
        baseData.threatTypes.push('hosting');
      }
    }
    
    return baseData;
  }

  // Parse VirusTotal response
  private static parseVirusTotalResponse(data: any, baseData: ThreatIntelligenceData): ThreatIntelligenceData {
    if (data.detected_urls) {
      const detectedCount = data.detected_urls.length;
      if (detectedCount > 0) {
        baseData.threatTypes.push('malware');
        baseData.isMalware = true;
        
        if (detectedCount > 5) {
          baseData.threatLevel = 'critical';
        } else if (detectedCount > 2) {
          baseData.threatLevel = 'high';
        } else {
          baseData.threatLevel = 'medium';
        }
      }
    }

    if (data.detected_samples) {
      const sampleCount = data.detected_samples.length;
      if (sampleCount > 0) {
        baseData.threatTypes.push('malware');
        baseData.isMalware = true;
      }
    }
    
    return baseData;
  }

  // Parse IPQualityScore response
  private static parseIPQualityScoreResponse(data: any, baseData: ThreatIntelligenceData): ThreatIntelligenceData {
    if (data.success) {
      baseData.reputation = data.fraud_score || 50;
      baseData.confidence = data.fraud_score || 0;
      
      if (data.fraud_score > 75) {
        baseData.threatLevel = 'critical';
        baseData.threatTypes.push('fraud');
      } else if (data.fraud_score > 50) {
        baseData.threatLevel = 'high';
        baseData.threatTypes.push('suspicious');
      }

      if (data.proxy) {
        baseData.isProxy = true;
        baseData.threatTypes.push('proxy');
      }
      
      if (data.tor) {
        baseData.isTor = true;
        baseData.threatTypes.push('tor');
      }
      
      if (data.vpn) {
        baseData.isVpn = true;
        baseData.threatTypes.push('vpn');
      }
      
      if (data.bot_status) {
        baseData.threatTypes.push('bot');
      }
    }
    
    return baseData;
  }

  // Parse IP-API response
  private static parseIPAPIResponse(data: any, baseData: ThreatIntelligenceData): ThreatIntelligenceData {
    if (data.status === 'success') {
      baseData.country = data.country || 'Unknown';
      baseData.countryCode = data.countryCode || 'XX';
      baseData.region = data.regionName || 'Unknown';
      baseData.city = data.city || 'Unknown';
      baseData.isp = data.isp || 'Unknown';
      baseData.organization = data.org || 'Unknown';
      baseData.asn = data.as || 'Unknown';
    }
    
    return baseData;
  }

  // Combine threat data from multiple sources
  private static combineThreatData(ipAddress: string, results: PromiseSettledResult<ThreatIntelligenceData | null>[]): ThreatIntelligenceData {
    const successfulResults = results
      .filter((result): result is PromiseFulfilledResult<ThreatIntelligenceData> => 
        result.status === 'fulfilled' && result.value !== null
      )
      .map(result => result.value);

    if (successfulResults.length === 0) {
      return {
        ipAddress,
        country: 'Unknown',
        countryCode: 'XX',
        region: 'Unknown',
        city: 'Unknown',
        isp: 'Unknown',
        organization: 'Unknown',
        asn: 'Unknown',
        threatLevel: 'low',
        threatTypes: [],
        reputation: 50,
        lastSeen: new Date().toISOString(),
        firstSeen: new Date().toISOString(),
        hitCount: 1,
        isProxy: false,
        isTor: false,
        isVpn: false,
        isBotnet: false,
        isMalware: false,
        isSpam: false,
        isPhishing: false,
        isDDoS: false,
        isBruteForce: false,
        isScanning: false,
        confidence: 0
      };
    }

    // Combine data from all sources
    const combined: ThreatIntelligenceData = {
      ipAddress,
      country: successfulResults[0].country,
      countryCode: successfulResults[0].countryCode,
      region: successfulResults[0].region,
      city: successfulResults[0].city,
      isp: successfulResults[0].isp,
      organization: successfulResults[0].organization,
      asn: successfulResults[0].asn,
      threatLevel: 'low',
      threatTypes: [],
      reputation: 50,
      lastSeen: new Date().toISOString(),
      firstSeen: new Date().toISOString(),
      hitCount: 1,
      isProxy: false,
      isTor: false,
      isVpn: false,
      isBotnet: false,
      isMalware: false,
      isSpam: false,
      isPhishing: false,
      isDDoS: false,
      isBruteForce: false,
      isScanning: false,
      confidence: 0
    };

    // Aggregate threat data
    let totalReputation = 0;
    let totalConfidence = 0;
    const threatTypes = new Set<string>();
    let maxThreatLevel = 0;

    for (const result of successfulResults) {
      totalReputation += result.reputation;
      totalConfidence += result.confidence;
      
      result.threatTypes.forEach(type => threatTypes.add(type));
      
      const threatLevelValue = this.getThreatLevelValue(result.threatLevel);
      maxThreatLevel = Math.max(maxThreatLevel, threatLevelValue);
      
      // Combine boolean flags
      combined.isProxy = combined.isProxy || result.isProxy;
      combined.isTor = combined.isTor || result.isTor;
      combined.isVpn = combined.isVpn || result.isVpn;
      combined.isBotnet = combined.isBotnet || result.isBotnet;
      combined.isMalware = combined.isMalware || result.isMalware;
      combined.isSpam = combined.isSpam || result.isSpam;
      combined.isPhishing = combined.isPhishing || result.isPhishing;
      combined.isDDoS = combined.isDDoS || result.isDDoS;
      combined.isBruteForce = combined.isBruteForce || result.isBruteForce;
      combined.isScanning = combined.isScanning || result.isScanning;
    }

    combined.reputation = Math.round(totalReputation / successfulResults.length);
    combined.confidence = Math.round(totalConfidence / successfulResults.length);
    combined.threatTypes = Array.from(threatTypes);
    combined.threatLevel = this.getThreatLevelFromValue(maxThreatLevel);

    return combined;
  }

  // Get threat level value
  private static getThreatLevelValue(level: string): number {
    switch (level) {
      case 'low': return 1;
      case 'medium': return 2;
      case 'high': return 3;
      case 'critical': return 4;
      default: return 0;
    }
  }

  // Get threat level from value
  private static getThreatLevelFromValue(value: number): 'low' | 'medium' | 'high' | 'critical' {
    switch (value) {
      case 4: return 'critical';
      case 3: return 'high';
      case 2: return 'medium';
      default: return 'low';
    }
  }

  // Process threat data into result
  private static processThreatData(data: ThreatIntelligenceData, sources: string[]): ThreatIntelligenceResult {
    const isThreat = data.threatLevel !== 'low' || 
                    data.reputation < 30 || 
                    data.threatTypes.length > 0;

    let recommendation: 'allow' | 'challenge' | 'block' | 'monitor' = 'allow';
    
    if (data.threatLevel === 'critical' || data.reputation < 10) {
      recommendation = 'block';
    } else if (data.threatLevel === 'high' || data.reputation < 30) {
      recommendation = 'challenge';
    } else if (data.threatLevel === 'medium' || data.reputation < 50) {
      recommendation = 'monitor';
    }

    return {
      isThreat,
      threatLevel: data.threatLevel,
      confidence: data.confidence,
      threatTypes: data.threatTypes,
      reputation: data.reputation,
      sources,
      recommendation,
      data
    };
  }

  // Check rate limit for source
  private static checkRateLimit(source: ThreatIntelligenceSource): boolean {
    if (!source.lastUsed) return true;
    
    const timeSinceLastUse = Date.now() - new Date(source.lastUsed).getTime();
    const rateLimitMs = (60 * 1000) / source.rateLimit; // Convert to milliseconds per request
    
    return timeSinceLastUse >= rateLimitMs;
  }

  // Update source statistics
  private static updateSourceStats(source: ThreatIntelligenceSource, startTime: number, success: boolean): void {
    const responseTime = Date.now() - startTime;
    source.lastUsed = new Date().toISOString();
    source.responseTime = responseTime;
    
    if (success) {
      source.successRate = Math.min(100, source.successRate + 1);
    } else {
      source.successRate = Math.max(0, source.successRate - 1);
    }
  }

  // Check if cache is valid
  private static isCacheValid(data: ThreatIntelligenceData): boolean {
    const age = Date.now() - new Date(data.lastSeen).getTime();
    return age < this.CACHE_TTL;
  }

  // Cache threat data
  private static cacheThreatData(ipAddress: string, data: ThreatIntelligenceData): void {
    this.THREAT_CACHE.set(ipAddress, data);
    
    // Clean up old cache entries
    if (this.THREAT_CACHE.size > this.MAX_CACHE_SIZE) {
      const entries = Array.from(this.THREAT_CACHE.entries());
      entries.sort((a, b) => new Date(a[1].lastSeen).getTime() - new Date(b[1].lastSeen).getTime());
      
      const toDelete = entries.slice(0, entries.length - this.MAX_CACHE_SIZE);
      toDelete.forEach(([ip]) => this.THREAT_CACHE.delete(ip));
    }
  }

  // Get threat intelligence statistics
  static getThreatIntelligenceStats(): {
    totalChecks: number;
    threatCount: number;
    threatLevels: Record<string, number>;
    topThreatTypes: Array<{ type: string; count: number }>;
    sourceStats: Array<{ name: string; successRate: number; responseTime: number }>;
    cacheStats: { size: number; hitRate: number };
  } {
    const cacheEntries = Array.from(this.THREAT_CACHE.values());
    const threats = cacheEntries.filter(entry => entry.threatLevel !== 'low');
    
    const threatLevels: Record<string, number> = {};
    const threatTypeCounts: Record<string, number> = {};
    
    for (const entry of cacheEntries) {
      threatLevels[entry.threatLevel] = (threatLevels[entry.threatLevel] || 0) + 1;
      
      for (const type of entry.threatTypes) {
        threatTypeCounts[type] = (threatTypeCounts[type] || 0) + 1;
      }
    }

    const topThreatTypes = Object.entries(threatTypeCounts)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const sourceStats = this.THREAT_SOURCES.map(source => ({
      name: source.name,
      successRate: source.successRate,
      responseTime: source.responseTime
    }));

    return {
      totalChecks: cacheEntries.length,
      threatCount: threats.length,
      threatLevels,
      topThreatTypes,
      sourceStats,
      cacheStats: {
        size: this.THREAT_CACHE.size,
        hitRate: 0 // Would need to track cache hits/misses
      }
    };
  }

  // Get client IP address
  private static getClientIP(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0] ||
           request.headers.get('x-real-ip') ||
           request.ip ||
           'unknown';
  }

  // Create threat intelligence middleware
  static createThreatIntelligenceMiddleware() {
    return async (request: NextRequest): Promise<{
      allowed: boolean;
      action: string;
      threatLevel: string;
      confidence: number;
      reputation: number;
      threatTypes: string[];
    }> => {
      const ipAddress = this.getClientIP(request);
      const result = await this.checkThreatIntelligence(ipAddress);

      return {
        allowed: result.recommendation !== 'block',
        action: result.recommendation,
        threatLevel: result.threatLevel,
        confidence: result.confidence,
        reputation: result.reputation,
        threatTypes: result.threatTypes
      };
    };
  }
}
