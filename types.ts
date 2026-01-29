
export type LogoPosition = 'TOP_LEFT' | 'TOP_RIGHT' | 'BOTTOM_LEFT' | 'BOTTOM_RIGHT';

export interface ProcessingState {
  id: string;
  name: string;
  status: 'pending' | 'analyzing' | 'processing' | 'completed' | 'error';
  progress: number;
  resultUrl?: string;
  error?: string;
}

export interface ProcessingOptions {
  logo?: string; // base64
  watermark?: string; // base64
  watermarkOpacity: number;
  quality: number;
}
