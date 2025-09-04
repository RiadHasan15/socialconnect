/**
 * Platform Fee Manager Component
 * Advanced platform fee configuration and management interface
 * Created: January 3, 2025
 */

import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Calculator, 
  History, 
  AlertTriangle,
  CheckCircle,
  Info,
  Save,
  RefreshCw
} from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Alert, AlertDescription } from './Alert';
import { Badge } from './Badge';
import { usePlatformFee, useFeeHistory } from '../helpers/usePlatformFee';
import { FeeCalculationResult } from '../helpers/platformFeeService';
import styles from './PlatformFeeManager.module.css';

interface FeePreviewProps {
  amounts: number[];
  feeConfig: any;
}

const FeePreview: React.FC<FeePreviewProps> = ({ amounts, feeConfig }) => {
  const previewData = amounts.map(amount => {
    const fee = (amount * (feeConfig?.fee_percentage || 5)) / 100;
    const net = amount - fee;
    return { amount, fee, net };
  });

  return (
    <div className={styles.feePreview}>
      <h4 className={styles.previewTitle}>Fee Preview</h4>
      <div className={styles.previewGrid}>
        {previewData.map(({ amount, fee, net }) => (
          <div key={amount} className={styles.previewItem}>
            <div className={styles.amount}>£{amount.toFixed(2)}</div>
            <div className={styles.fee}>Fee: £{fee.toFixed(2)}</div>
            <div className={styles.net}>Net: £{net.toFixed(2)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ImpactAnalysisProps {
  currentFee: number;
  newFee: number;
}

const ImpactAnalysis: React.FC<ImpactAnalysisProps> = ({ currentFee, newFee }) => {
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { getImpactAnalysis } = usePlatformFee();

  useEffect(() => {
    if (newFee !== currentFee) {
      setLoading(true);
      getImpactAnalysis(newFee, 30).then(result => {
        setAnalysis(result);
        setLoading(false);
      });
    } else {
      setAnalysis(null);
    }
  }, [currentFee, newFee, getImpactAnalysis]);

  if (!analysis || loading) {
    return loading ? (
      <div className={styles.loadingAnalysis}>
        <RefreshCw size={16} className={styles.spinning} />
        Analyzing impact...
      </div>
    ) : null;
  }

  const isIncrease = analysis.revenueChange > 0;
  const isDecrease = analysis.revenueChange < 0;

  return (
    <div className={styles.impactAnalysis}>
      <h4 className={styles.analysisTitle}>Revenue Impact Analysis (30 days)</h4>
      <div className={styles.analysisGrid}>
        <div className={styles.analysisItem}>
          <div className={styles.analysisLabel}>Current Revenue</div>
          <div className={styles.analysisValue}>£{analysis.currentRevenue.toFixed(2)}</div>
        </div>
        <div className={styles.analysisItem}>
          <div className={styles.analysisLabel}>Projected Revenue</div>
          <div className={styles.analysisValue}>£{analysis.projectedRevenue.toFixed(2)}</div>
        </div>
        <div className={styles.analysisItem}>
          <div className={styles.analysisLabel}>Revenue Change</div>
          <div className={`${styles.analysisValue} ${isIncrease ? styles.increase : isDecrease ? styles.decrease : ''}`}>
            {isIncrease ? '+' : ''}£{analysis.revenueChange.toFixed(2)}
            <span className={styles.percentage}>
              ({isIncrease ? '+' : ''}{analysis.percentageChange.toFixed(1)}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PlatformFeeManager: React.FC = () => {
  const { 
    currentConfig, 
    loading, 
    error, 
    updating, 
    updateFeeConfig 
  } = usePlatformFee();
  
  const { history, loading: historyLoading } = useFeeHistory(5);

  const [formData, setFormData] = useState({
    feePercentage: 5.0,
    minimumFee: 0,
    maximumFee: 1000
  });
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  // Initialize form with current config
  useEffect(() => {
    if (currentConfig) {
      setFormData({
        feePercentage: currentConfig.fee_percentage,
        minimumFee: currentConfig.minimum_fee,
        maximumFee: currentConfig.maximum_fee
      });
    }
  }, [currentConfig]);

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    const numValue = parseFloat(value) || 0;
    setFormData(prev => ({
      ...prev,
      [field]: numValue
    }));
    
    // Clear validation errors when user starts typing
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
    setSuccess(null);
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    if (formData.feePercentage < 0 || formData.feePercentage > 100) {
      errors.push('Fee percentage must be between 0% and 100%');
    }

    if (formData.minimumFee < 0) {
      errors.push('Minimum fee cannot be negative');
    }

    if (formData.maximumFee < formData.minimumFee) {
      errors.push('Maximum fee must be greater than or equal to minimum fee');
    }

    if (formData.feePercentage > 50) {
      errors.push('Warning: Fee percentage above 50% may impact user experience');
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    const result = await updateFeeConfig(
      formData.feePercentage,
      formData.minimumFee,
      formData.maximumFee
    );

    if (result.success) {
      setSuccess(result.message);
      setTimeout(() => setSuccess(null), 5000);
    }
  };

  const previewAmounts = [10, 25, 50, 100, 250, 500, 1000];

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <RefreshCw size={24} className={styles.spinning} />
        <p>Loading platform fee configuration...</p>
      </div>
    );
  }

  return (
    <div className={styles.feeManagerContainer}>
      <div className={styles.feeManagerHeader}>
        <div className={styles.headerInfo}>
          <DollarSign size={24} className={styles.headerIcon} />
          <div>
            <h2 className={styles.headerTitle}>Platform Fee Management</h2>
            <p className={styles.headerDescription}>
              Configure and manage platform transaction fees
            </p>
          </div>
        </div>
        
        <div className={styles.currentFee}>
          <Badge variant="default" className={styles.feeBadge}>
            Current Fee: {currentConfig?.fee_percentage || 5}%
          </Badge>
        </div>
      </div>

      {error && (
        <Alert className={styles.alert}>
          <AlertTriangle size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className={styles.successAlert}>
          <CheckCircle size={16} />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className={styles.feeManagerGrid}>
        {/* Fee Configuration */}
        <Card className={styles.configCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <Calculator size={20} />
              Fee Configuration
            </CardTitle>
            <CardDescription>
              Set the platform fee percentage and limits
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <div className={styles.formGrid}>
              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Fee Percentage (%)</label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={formData.feePercentage}
                  onChange={(e) => handleInputChange('feePercentage', e.target.value)}
                  className={styles.numberInput}
                  placeholder="5.0"
                />
                <p className={styles.fieldHelp}>
                  Percentage of transaction amount taken as platform fee
                </p>
              </div>

              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Minimum Fee (£)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.minimumFee}
                  onChange={(e) => handleInputChange('minimumFee', e.target.value)}
                  className={styles.numberInput}
                  placeholder="0.00"
                />
                <p className={styles.fieldHelp}>
                  Minimum fee amount regardless of percentage
                </p>
              </div>

              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Maximum Fee (£)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.maximumFee}
                  onChange={(e) => handleInputChange('maximumFee', e.target.value)}
                  className={styles.numberInput}
                  placeholder="1000.00"
                />
                <p className={styles.fieldHelp}>
                  Maximum fee amount regardless of percentage
                </p>
              </div>
            </div>

            {validationErrors.length > 0 && (
              <Alert className={styles.validationAlert}>
                <AlertTriangle size={16} />
                <AlertDescription>
                  <ul className={styles.errorList}>
                    {validationErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div className={styles.formActions}>
              <Button
                onClick={handleSave}
                disabled={updating}
                className={styles.saveButton}
              >
                <Save size={16} />
                {updating ? 'Updating...' : 'Update Fee Configuration'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Fee Preview */}
        <Card className={styles.previewCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <TrendingUp size={20} />
              Fee Preview
            </CardTitle>
            <CardDescription>
              See how fees will be calculated for different amounts
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <FeePreview 
              amounts={previewAmounts} 
              feeConfig={formData} 
            />
          </CardContent>
        </Card>

        {/* Impact Analysis */}
        <Card className={styles.impactCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <TrendingDown size={20} />
              Revenue Impact
            </CardTitle>
            <CardDescription>
              Analyze the impact of fee changes on platform revenue
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <ImpactAnalysis 
              currentFee={currentConfig?.fee_percentage || 5}
              newFee={formData.feePercentage}
            />
          </CardContent>
        </Card>

        {/* Fee History */}
        <Card className={styles.historyCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <History size={20} />
              Fee History
            </CardTitle>
            <CardDescription>
              Recent platform fee changes
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            {historyLoading ? (
              <div className={styles.loadingHistory}>
                <RefreshCw size={16} className={styles.spinning} />
                Loading history...
              </div>
            ) : (
              <div className={styles.historyList}>
                {history.map((config, index) => (
                  <div key={config.id} className={styles.historyItem}>
                    <div className={styles.historyInfo}>
                      <div className={styles.historyFee}>
                        {config.fee_percentage}%
                      </div>
                      <div className={styles.historyDate}>
                        {new Date(config.effective_date).toLocaleDateString()}
                      </div>
                    </div>
                    <Badge variant={config.is_active ? 'default' : 'outline'}>
                      {config.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
