// Database Types based on the specified data model
export interface User {
  userId: string;
  email: string;
  companyName?: string;
  brandingLogoUrl?: string;
  subscriptionTier: 'free' | 'pro' | 'enterprise';
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  projectId: string;
  userId: string;
  customerName: string;
  customerContact: string;
  jobSiteAddress: string;
  dateCreated: string;
  status: 'draft' | 'active' | 'completed' | 'archived';
  updatedAt: string;
}

export interface JobPhoto {
  photoId: string;
  projectId: string;
  imageUrl: string;
  analysisData?: AnalysisData;
  uploadTimestamp: string;
  fileName: string;
  fileSize: number;
}

export interface Quote {
  quoteId: string;
  projectId: string;
  quoteData: QuoteData;
  generatedPdfUrl?: string;
  quoteStatus: 'draft' | 'sent' | 'accepted' | 'rejected';
  creationTimestamp: string;
  updatedAt: string;
}

// Analysis and Quote Data Types
export interface AnalysisData {
  dimensions: {
    length?: number;
    width?: number;
    height?: number;
    area?: number;
    perimeter?: number;
  };
  materials: MaterialIdentification[];
  confidence: number;
  notes?: string;
}

export interface MaterialIdentification {
  type: string;
  quantity?: number;
  unit?: string;
  confidence: number;
  location?: string;
}

export interface QuoteData {
  items: QuoteItem[];
  subtotal: number;
  tax: number;
  total: number;
  laborCost: number;
  materialCost: number;
  notes?: string;
  validUntil?: string;
}

export interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  category: 'labor' | 'material' | 'equipment' | 'other';
}

// Subscription and Payment Types
export interface SubscriptionTier {
  id: string;
  name: string;
  price: number;
  interval: 'month' | 'year';
  features: string[];
  quotesPerMonth: number | 'unlimited';
  stripePriceId: string;
}

// UI Component Types
export interface UploadProgress {
  file: File;
  progress: number;
  status: 'uploading' | 'analyzing' | 'complete' | 'error';
  error?: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AnalysisResponse {
  analysisData: AnalysisData;
  suggestedItems: QuoteItem[];
  processingTime: number;
}

// Form Types
export interface ProjectFormData {
  customerName: string;
  customerContact: string;
  jobSiteAddress: string;
}

export interface QuoteFormData {
  items: QuoteItem[];
  notes?: string;
  validUntil?: string;
  taxRate: number;
}

export interface UserProfileFormData {
  companyName: string;
  email: string;
  brandingLogo?: File;
}

// Farcaster Frame Types
export interface FrameData {
  untrustedData: {
    fid: number;
    url: string;
    messageHash: string;
    timestamp: number;
    network: number;
    buttonIndex: number;
    castId: {
      fid: number;
      hash: string;
    };
  };
  trustedData: {
    messageBytes: string;
  };
}

export interface FrameResponse {
  image: string;
  buttons?: FrameButton[];
  input?: {
    text: string;
  };
  postUrl?: string;
  aspectRatio?: '1.91:1' | '1:1';
}

export interface FrameButton {
  label: string;
  action?: 'post' | 'post_redirect' | 'link';
  target?: string;
}

// Error Types
export interface AppError {
  code: string;
  message: string;
  details?: any;
}

// Utility Types
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
