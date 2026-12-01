export type Role = "admin" | "auditor" | "technician";

export interface User {
  id: number;
  username: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
}

export interface Pallet {
  number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  updated_at?: string;
  location?: string;
}

export interface Location {
  code: string;
  row: number;
  column: number;
  is_transfer: boolean;
  status: "transfer" | "free" | "occupied";
  pallet: Pallet | null;
}

export interface Shuttle {
  identifier: string;
  status: string;
  battery_percent: number;
  updated_at: string;
}

export interface OccupancyDay {
  date: string;
  occupied: number;
  free: number;
  is_sample: boolean;
}

export interface Dashboard {
  occupied: number;
  free: number;
  capacity: number;
  history: OccupancyDay[];
  sample_history_note: string;
}

