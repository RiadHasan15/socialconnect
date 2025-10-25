/**
 * TypeScript types for Rate My Fit feature
 */

export type FitEntryStatus = 'pending' | 'approved' | 'rejected' | 'disqualified';

export type AbuseFlagType = 
  | 'ip_cluster' 
  | 'device_cluster' 
  | 'velocity_spike' 
  | 'suspicious_pattern'
  | 'multiple_accounts'
  | 'vote_stuffing';

export type AbuseSeverity = 'low' | 'medium' | 'high' | 'critical';

export type ModerationAction = 
  | 'approve' 
  | 'reject' 
  | 'disqualify' 
  | 'edit' 
  | 'restore'
  | 'flag_review';

export type RateLimitKeyType = 'user' | 'ip' | 'device';
export type RateLimitActionType = 'like' | 'upload';

// ============================================================================
// Database Models
// ============================================================================

export interface FitEntry {
  id: string;
  user_id: string;
  image_url_original: string;
  image_url_large: string;
  image_url_thumb: string;
  promo_link: string | null;
  status: FitEntryStatus;
  month_key: string; // YYYY-MM format
  like_count: number;
  created_at: string;
  updated_at: string;
  moderation_notes: string | null;
  image_width: number | null;
  image_height: number | null;
  file_size: number | null; // bytes
  mime_type: string | null;
}

export interface FitLike {
  id: string;
  entry_id: string;
  user_id: string;
  created_at: string;
  ip_hash: string | null;
  device_hash: string | null;
  user_agent: string | null;
  suspicious: boolean;
  suspicion_reason: Record<string, any> | null;
  revoked: boolean;
  revoked_at: string | null;
  revoked_by: string | null;
  revoke_reason: string | null;
}

export interface FitPrize {
  id: string;
  month_key: string; // YYYY-MM format
  title: string;
  description: string | null;
  image_url: string | null;
  terms_md: string | null; // Markdown
  start_at: string;
  end_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export interface FitLeaderboardSnapshot {
  id: string;
  month_key: string;
  data_json: LeaderboardData;
  finalized_by: string;
  finalized_at: string;
  notes: string | null;
}

export interface FitModerationEvent {
  id: string;
  entry_id: string;
  moderator_id: string;
  action: ModerationAction;
  notes: string | null;
  previous_status: FitEntryStatus | null;
  new_status: FitEntryStatus | null;
  created_at: string;
}

export interface FitAbuseFlag {
  id: string;
  like_id: string | null;
  entry_id: string | null;
  user_id: string | null;
  flag_type: AbuseFlagType;
  details_json: Record<string, any> | null;
  severity: AbuseSeverity;
  resolved: boolean;
  resolved_at: string | null;
  resolver_id: string | null;
  resolution_notes: string | null;
  created_at: string;
}

export interface FitRateLimit {
  id: string;
  key_type: RateLimitKeyType;
  key_value: string;
  action_type: RateLimitActionType;
  count: number;
  window_start: string;
  window_end: string;
  created_at: string;
  updated_at: string;
}

export interface FitSettings {
  id: string;
  key: string;
  value: any; // JSONB
  description: string | null;
  updated_at: string;
  updated_by: string | null;
}

// ============================================================================
// Extended Models (with joined data)
// ============================================================================

export interface FitEntryWithUser extends FitEntry {
  user: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    is_verified: boolean;
  };
  user_has_liked?: boolean;
}

export interface FitLikeWithDetails extends FitLike {
  entry: {
    id: string;
    image_url_thumb: string;
    month_key: string;
  };
  user: {
    id: string;
    username: string;
  };
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface CreateFitEntryRequest {
  image: File | Blob;
  promo_link?: string;
}

export interface CreateFitEntryResponse {
  success: boolean;
  entry: FitEntry;
  message?: string;
}

export interface GetFitEntriesRequest {
  month_key?: string; // Default: current month
  sort?: 'top' | 'new'; // Default: top
  page?: number; // Default: 1
  limit?: number; // Default: 20
  status?: FitEntryStatus; // Default: approved (for public)
}

export interface GetFitEntriesResponse {
  success: boolean;
  entries: FitEntryWithUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_more: boolean;
  };
}

export interface ErrorResponse {
  error: string;
  code?: string;
}

export interface LikeFitEntryRequest {
  device_fingerprint?: string;
}

export interface LikeFitEntryResponse {
  success: boolean;
  like: FitLike;
  entry: {
    id: string;
    like_count: number;
  };
  message?: string;
}

export interface UnlikeFitEntryResponse {
  success: boolean;
  message?: string;
}

export interface GetLeaderboardRequest {
  month_key?: string; // Default: current month
  limit?: number; // Default: 100
}

export interface LeaderboardEntry {
  rank: number;
  entry: FitEntryWithUser;
  like_count: number;
}

export interface LeaderboardData {
  month_key: string;
  entries: LeaderboardEntry[];
  total_entries: number;
  generated_at: string;
}

export interface GetLeaderboardResponse {
  success: boolean;
  leaderboard: LeaderboardData;
}

export interface GetPrizeRequest {
  month_key?: string; // Default: current month
}

export interface GetPrizeResponse {
  success: boolean;
  prize: FitPrize | null;
}

// ============================================================================
// Admin API Types
// ============================================================================

export interface AdminGetEntriesRequest {
  month_key?: string;
  sort?: 'top' | 'new';
  page?: number;
  limit?: number;
  status?: FitEntryStatus | 'all';
  user_id?: string;
}

export interface AdminUpdateEntryRequest {
  status?: FitEntryStatus;
  moderation_notes?: string;
  promo_link?: string;
}

export interface AdminUpdateEntryResponse {
  success: boolean;
  entry: FitEntry;
  moderation_event: FitModerationEvent;
  message?: string;
}

export interface AdminCreatePrizeRequest {
  month_key: string;
  title: string;
  description?: string;
  image_url?: string;
  terms_md?: string;
  start_at: string;
  end_at: string;
}

export interface AdminUpdatePrizeRequest extends Partial<AdminCreatePrizeRequest> {
  is_active?: boolean;
}

export interface AdminPrizeResponse {
  success: boolean;
  prize: FitPrize;
  message?: string;
}

export interface AdminFinalizeRequest {
  month_key: string;
  notes?: string;
}

export interface AdminFinalizeResponse {
  success: boolean;
  snapshot: FitLeaderboardSnapshot;
  winner: FitEntryWithUser;
  message?: string;
}

export interface AdminGetAbuseFlagsRequest {
  resolved?: boolean;
  severity?: AbuseSeverity;
  flag_type?: AbuseFlagType;
  page?: number;
  limit?: number;
}

export interface AdminGetAbuseFlagsResponse {
  success: boolean;
  flags: (FitAbuseFlag & {
    like?: FitLikeWithDetails;
    entry?: FitEntryWithUser;
  })[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface AdminBulkRevokeLikesRequest {
  like_ids?: string[];
  entry_id?: string;
  user_id?: string;
  ip_hash?: string;
  device_hash?: string;
  reason: string;
}

export interface AdminBulkRevokeLikesResponse {
  success: boolean;
  revoked_count: number;
  message?: string;
}

export interface AdminResolveAbuseFlagRequest {
  resolution_notes: string;
}

export interface AdminResolveAbuseFlagResponse {
  success: boolean;
  flag: FitAbuseFlag;
  message?: string;
}

// ============================================================================
// Validation & Business Logic Types
// ============================================================================

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  width?: number;
  height?: number;
  size?: number;
  mime_type?: string;
}

export interface PromoLinkValidationResult {
  valid: boolean;
  error?: string;
  sanitized_url?: string;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  reason?: string;
  retry_after?: number; // seconds
  current_count?: number;
  limit?: number;
}

export interface AbuseDetectionResult {
  suspicious: boolean;
  flags: AbuseFlagType[];
  severity: AbuseSeverity;
  details: Record<string, any>;
}

// ============================================================================
// Client-Side Types
// ============================================================================

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
  status: 'idle' | 'uploading' | 'processing' | 'success' | 'error';
  error?: string;
}

export interface FitEntryCardProps {
  entry: FitEntryWithUser;
  showLikeButton?: boolean;
  showPromoLink?: boolean;
  onLike?: (entryId: string) => void;
  onUnlike?: (entryId: string) => void;
  isLiked?: boolean;
  isLoading?: boolean;
}

export interface LeaderboardFilters {
  month_key: string;
  sort: 'top' | 'new';
}

// ============================================================================
// Settings Configuration
// ============================================================================

export interface FitSettingsConfig {
  moderation_enabled: boolean;
  max_file_size_mb: number;
  allowed_mime_types: string[];
  min_image_dimensions: {
    width: number;
    height: number;
  };
  rate_limit_likes_per_minute: number;
  rate_limit_likes_per_day_user: number;
  rate_limit_likes_per_day_ip: number;
  rate_limit_likes_per_day_device: number;
  abuse_detection_enabled: boolean;
  captcha_threshold: number;
}

// ============================================================================
// Utility Types
// ============================================================================

export type MonthKey = string; // YYYY-MM format

export interface MonthOption {
  value: MonthKey;
  label: string;
  isCurrent: boolean;
}

// ============================================================================
// Error Types
// ============================================================================

export interface RateMyFitError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

export type RateMyFitErrorCode =
  | 'UNAUTHORIZED'
  | 'INVALID_IMAGE'
  | 'FILE_TOO_LARGE'
  | 'INVALID_DIMENSIONS'
  | 'INVALID_MIME_TYPE'
  | 'INVALID_PROMO_LINK'
  | 'ALREADY_LIKED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'ENTRY_NOT_FOUND'
  | 'ENTRY_NOT_APPROVED'
  | 'MODERATION_PENDING'
  | 'SUSPICIOUS_ACTIVITY'
  | 'CAPTCHA_REQUIRED'
  | 'MONTH_FINALIZED'
  | 'DUPLICATE_ENTRY'
  | 'SERVER_ERROR';

