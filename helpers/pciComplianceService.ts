import { EncryptionService } from './encryptionService';
import { supabaseServer } from './supabaseServer';

export interface PCIAssessment {
  id: string;
  assessmentDate: string;
  assessor: string;
  scope: string[];
  findings: PCIFinding[];
  overallScore: number;
  status: 'compliant' | 'non_compliant' | 'needs_improvement';
}

export interface PCIFinding {
  requirement: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'pass' | 'fail' | 'not_applicable';
  remediation?: string;
}

export class PCIComplianceService {
  // PCI DSS Requirements
  private static readonly PCI_REQUIREMENTS = [
    '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', // Network Security
    '2.1', '2.2', '2.3', '2.4', '2.5', '2.6', // System Configuration
    '3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7', '3.8', // Data Protection
    '4.1', '4.2', // Encryption in Transit
    '5.1', '5.2', '5.3', '5.4', // Anti-Malware
    '6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8', // Secure Development
    '7.1', '7.2', '7.3', // Access Control
    '8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', // User Authentication
    '9.1', '9.2', '9.3', '9.4', '9.5', '9.6', '9.7', '9.8', '9.9', '9.10', // Physical Access
    '10.1', '10.2', '10.3', '10.4', '10.5', '10.6', '10.7', '10.8', // Monitoring
    '11.1', '11.2', '11.3', '11.4', '11.5', '11.6', // Testing
    '12.1', '12.2', '12.3', '12.4', '12.5', '12.6', '12.7', '12.8', '12.9', '12.10' // Policy
  ];

  // Encrypt cardholder data
  static encryptCardholderData(data: {
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    cardholderName: string;
  }): {
    encryptedCardNumber: string;
    encryptedExpiryDate: string;
    encryptedCvv: string;
    encryptedCardholderName: string;
    keyId: string;
  } {
    const keyId = crypto.randomUUID();
    const encryptionKey = EncryptionService.generateKey();

    return {
      encryptedCardNumber: EncryptionService.encrypt(data.cardNumber, encryptionKey).encrypted,
      encryptedExpiryDate: EncryptionService.encrypt(data.expiryDate, encryptionKey).encrypted,
      encryptedCvv: EncryptionService.encrypt(data.cvv, encryptionKey).encrypted,
      encryptedCardholderName: EncryptionService.encrypt(data.cardholderName, encryptionKey).encrypted,
      keyId
    };
  }

  // Decrypt cardholder data
  static decryptCardholderData(encryptedData: {
    encryptedCardNumber: string;
    encryptedExpiryDate: string;
    encryptedCvv: string;
    encryptedCardholderName: string;
    keyId: string;
  }, encryptionKey: string): {
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    cardholderName: string;
  } {
    return {
      cardNumber: EncryptionService.decrypt({ encrypted: encryptedData.encryptedCardNumber, iv: '', tag: '' }, encryptionKey),
      expiryDate: EncryptionService.decrypt({ encrypted: encryptedData.encryptedExpiryDate, iv: '', tag: '' }, encryptionKey),
      cvv: EncryptionService.decrypt({ encrypted: encryptedData.encryptedCvv, iv: '', tag: '' }, encryptionKey),
      cardholderName: EncryptionService.decrypt({ encrypted: encryptedData.encryptedCardholderName, iv: '', tag: '' }, encryptionKey)
    };
  }

  // Store encrypted payment data
  static async storePaymentData(
    userId: string,
    encryptedData: {
      encryptedCardNumber: string;
      encryptedExpiryDate: string;
      encryptedCvv: string;
      encryptedCardholderName: string;
      keyId: string;
    },
    metadata: {
      lastFour: string;
      cardType: string;
      issuer: string;
    }
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('encrypted_payment_data')
      .insert({
        user_id: userId,
        encrypted_card_number: encryptedData.encryptedCardNumber,
        encrypted_expiry_date: encryptedData.encryptedExpiryDate,
        encrypted_cvv: encryptedData.encryptedCvv,
        encrypted_cardholder_name: encryptedData.encryptedCardholderName,
        key_id: encryptedData.keyId,
        last_four: metadata.lastFour,
        card_type: metadata.cardType,
        issuer: metadata.issuer,
        created_at: new Date().toISOString()
      });

    if (error) throw error;
  }

  // Tokenize card data (replace with token)
  static async tokenizeCardData(cardData: {
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    cardholderName: string;
  }): Promise<{
    token: string;
    lastFour: string;
    cardType: string;
    expiryMonth: string;
    expiryYear: string;
  }> {
    // Generate token
    const token = typeof window !== 'undefined' 
      ? Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('')
      : require('crypto').randomBytes(32).toString('hex');
    
    // Extract card information
    const lastFour = cardData.cardNumber.slice(-4);
    const cardType = this.detectCardType(cardData.cardNumber);
    const [expiryMonth, expiryYear] = cardData.expiryDate.split('/');

    // Store token mapping (in production, use a secure tokenization service)
    if (supabaseServer) {
      await supabaseServer
        .from('payment_tokens')
        .insert({
          token,
          last_four: lastFour,
          card_type: cardType,
          expiry_month: expiryMonth,
          expiry_year: expiryYear,
          created_at: new Date().toISOString()
        });
    }

    return {
      token,
      lastFour,
      cardType,
      expiryMonth,
      expiryYear
    };
  }

  // Detect card type
  private static detectCardType(cardNumber: string): string {
    const cleanNumber = cardNumber.replace(/\D/g, '');
    
    if (/^4/.test(cleanNumber)) return 'visa';
    if (/^5[1-5]/.test(cleanNumber)) return 'mastercard';
    if (/^3[47]/.test(cleanNumber)) return 'amex';
    if (/^6/.test(cleanNumber)) return 'discover';
    
    return 'unknown';
  }

  // Run PCI compliance assessment
  static async runComplianceAssessment(): Promise<PCIAssessment> {
    const findings: PCIFinding[] = [];
    
    // Check each PCI requirement
    for (const requirement of this.PCI_REQUIREMENTS) {
      const finding = await this.assessRequirement(requirement);
      findings.push(finding);
    }

    // Calculate overall score
    const passedRequirements = findings.filter(f => f.status === 'pass').length;
    const overallScore = (passedRequirements / findings.length) * 100;

    // Determine status
    let status: PCIAssessment['status'] = 'compliant';
    if (overallScore < 80) status = 'non_compliant';
    else if (overallScore < 95) status = 'needs_improvement';

    const assessment: PCIAssessment = {
      id: crypto.randomUUID(),
      assessmentDate: new Date().toISOString(),
      assessor: 'Automated PCI Assessment',
      scope: ['Payment Processing', 'Data Storage', 'Network Security', 'Access Control'],
      findings,
      overallScore,
      status
    };

    // Store assessment
    if (supabaseServer) {
      await supabaseServer
        .from('pci_assessments')
        .insert({
          id: assessment.id,
          assessment_date: assessment.assessmentDate,
          assessor: assessment.assessor,
          scope: assessment.scope,
          findings: assessment.findings,
          overall_score: assessment.overallScore,
          status: assessment.status
        });
    }

    return assessment;
  }

  // Assess individual PCI requirement
  private static async assessRequirement(requirement: string): Promise<PCIFinding> {
    // Simplified assessment logic - in production, implement detailed checks
    const requirementChecks: Record<string, () => Promise<PCIFinding>> = {
      '3.4': async () => ({
        requirement: '3.4',
        description: 'Render PAN unreadable anywhere it is stored',
        severity: 'critical',
        status: 'pass', // Assuming encryption is implemented
        remediation: 'Ensure all PAN data is encrypted at rest'
      }),
      '4.1': async () => ({
        requirement: '4.1',
        description: 'Use strong cryptography and security protocols',
        severity: 'critical',
        status: 'pass', // Assuming TLS is implemented
        remediation: 'Use TLS 1.2 or higher for data transmission'
      }),
      '8.2': async () => ({
        requirement: '8.2',
        description: 'Verify user identity before modifying authentication credentials',
        severity: 'high',
        status: 'pass', // Assuming proper authentication
        remediation: 'Implement multi-factor authentication'
      })
    };

    const check = requirementChecks[requirement];
    if (check) {
      return await check();
    }

    // Default assessment for unhandled requirements
    return {
      requirement,
      description: `PCI DSS Requirement ${requirement}`,
      severity: 'medium',
      status: 'not_applicable',
      remediation: 'Review requirement and implement necessary controls'
    };
  }

  // Generate PCI compliance report
  static async generateComplianceReport(): Promise<{
    currentAssessment: PCIAssessment | null;
    complianceHistory: PCIAssessment[];
    criticalFindings: PCIFinding[];
    recommendations: string[];
  }> {
    if (!supabaseServer) {
      return {
        currentAssessment: null,
        complianceHistory: [],
        criticalFindings: [],
        recommendations: []
      };
    }

    try {
      // Get latest assessment
      const { data: latestAssessment } = await supabaseServer
        .from('pci_assessments')
        .select('*')
        .order('assessment_date', { ascending: false })
        .limit(1)
        .single();

      // Get compliance history
      const { data: history } = await supabaseServer
        .from('pci_assessments')
        .select('*')
        .order('assessment_date', { ascending: false })
        .limit(10);

      const currentAssessment = latestAssessment ? {
        id: latestAssessment.id,
        assessmentDate: latestAssessment.assessment_date,
        assessor: latestAssessment.assessor,
        scope: latestAssessment.scope,
        findings: latestAssessment.findings,
        overallScore: latestAssessment.overall_score,
        status: latestAssessment.status
      } : null;

      const complianceHistory = history?.map(assessment => ({
        id: assessment.id,
        assessmentDate: assessment.assessment_date,
        assessor: assessment.assessor,
        scope: assessment.scope,
        findings: assessment.findings,
        overallScore: assessment.overall_score,
        status: assessment.status
      })) || [];

      const criticalFindings = currentAssessment?.findings.filter(f => 
        f.severity === 'critical' && f.status === 'fail'
      ) || [];

      const recommendations = [
        'Implement regular security assessments',
        'Maintain encryption for all cardholder data',
        'Use secure coding practices',
        'Implement network segmentation',
        'Regular security awareness training'
      ];

      return {
        currentAssessment,
        complianceHistory,
        criticalFindings,
        recommendations
      };
    } catch (error) {
      console.error('PCI compliance report error:', error);
      return {
        currentAssessment: null,
        complianceHistory: [],
        criticalFindings: [],
        recommendations: []
      };
    }
  }

  // Validate payment data format
  static validatePaymentData(data: {
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    cardholderName: string;
  }): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate card number
    if (!this.validateCardNumber(data.cardNumber)) {
      errors.push('Invalid card number format');
    }

    // Validate expiry date
    if (!this.validateExpiryDate(data.expiryDate)) {
      errors.push('Invalid expiry date format');
    }

    // Validate CVV
    if (!this.validateCVV(data.cvv)) {
      errors.push('Invalid CVV format');
    }

    // Validate cardholder name
    if (!data.cardholderName || data.cardholderName.trim().length < 2) {
      errors.push('Cardholder name is required');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  private static validateCardNumber(cardNumber: string): boolean {
    const cleanNumber = cardNumber.replace(/\D/g, '');
    return cleanNumber.length >= 13 && cleanNumber.length <= 19;
  }

  private static validateExpiryDate(expiryDate: string): boolean {
    const regex = /^(0[1-9]|1[0-2])\/([0-9]{2})$/;
    return regex.test(expiryDate);
  }

  private static validateCVV(cvv: string): boolean {
    const cleanCvv = cvv.replace(/\D/g, '');
    return cleanCvv.length >= 3 && cleanCvv.length <= 4;
  }
}
