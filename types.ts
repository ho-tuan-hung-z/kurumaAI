
import type { Content } from '@google/genai';

export interface GraphData {
  type: 'bar';
  title: string;
  items: { label: string; value: number; }[];
  unit: string;
}

export interface ProsConsData {
  title: string;
  pros: string[];
  cons: string[];
}

export interface ComparisonData {
    title: string;
    cars: [Car, Car];
    features: {
        feature: string;
        values: [string, string];
    }[];
}

export interface Message {
  id: string;
  text?: string;
  sender: 'user' | 'bot';
  quickReplies?: string[];
  graphData?: GraphData;
  tableData?: { header: string[]; rows: string[][] };
  prosConsData?: ProsConsData;
  comparisonData?: ComparisonData;
  cars?: Car[];
}

export interface Car {
  id: string;
  name: string;
  grade: string;
  year: number;
  mileage: number;
  price: number; // In 万円
  imageUrl: string;
  images: string[];
  description: string;
  specs: {
    engine: string;
    bodyType: string;
    transmission: string;
  };
  features: string[];
  isFavorite?: boolean;
  priceDropNotification?: boolean;
}

// Raw data structure from data_sample.json or Gemini API
export interface RawCarData {
  global_key: string;
  maker_name: string;
  car_model_name: string;
  grade1: string;
  model_year: string;
  mileage: number;
  price: number;
  photo_files: string[];
  information: string;
  displacement: number;
  body_type_name: string;
  mission_type_name: string;
  engine_type: string;
  equip_names: string[];
  [key: string]: any;
}

export interface ApiResponse {
  responseType: 'CONVERSATION' | 'CAR_RESULTS';
  message: string;
  cars: Car[];
  quickReplies?: string[];
  graphData?: GraphData;
  prosConsData?: ProsConsData;
  comparisonData?: ComparisonData;
}

export type GeminiHistory = Content[];

export type Tab = 'recommend' | 'chat' | 'search' | 'my-page';
