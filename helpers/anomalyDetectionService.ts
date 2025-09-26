type Anomaly = {
  type: 'sudden_spike' | 'geo_mismatch' | 'impossible_rate' | 'privilege_escalation' | 'suspicious_sequence';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  metadata?: Record<string, any>;
};

export function detectAnomalies(samples: Array<{ timestamp: number; value: number }>): Anomaly[] {
  if (!samples || samples.length < 5) return [];
  const values = samples.map(s => s.value);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - avg) ** 2, 0) / values.length;
  const std = Math.sqrt(variance);
  const latest = values[values.length - 1];
  const anomalies: Anomaly[] = [];
  if (latest > avg + 4 * std) {
    anomalies.push({ type: 'sudden_spike', severity: 'high', message: 'Sudden spike detected', metadata: { latest, avg, std } });
  }
  return anomalies;
}


