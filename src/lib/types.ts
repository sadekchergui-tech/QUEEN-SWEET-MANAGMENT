export type Unit = 'kg' | 'g' | 'l' | 'ml' | 'pc' | 'tray' | 'box';

export interface Product {
  id: number;
  name_ar: string;
  name_fr: string;
  image: string | null;
  price: number; // wholesale sale price
  cost: number; // production cost per unit (from recipe)
  qty: number; // finished-goods stock
  min_stock: number;
  unit: Unit;
  active: boolean;
  employee_id: number | null;
}

export interface Material {
  id: number;
  name_ar: string;
  name_fr: string;
  qty: number;
  unit: Unit;
  purchase_price: number; // last purchase price per unit
  avg_cost: number; // average cost per unit
  supplier: string;
  purchase_date: string;
  expiry: string;
  min_stock: number;
}

export interface RecipeItem {
  id: number;
  recipe_id: number;
  material_id: number;
  qty: number;
}

export interface Recipe {
  id: number;
  product_id: number;
  yield_qty: number; // number of units produced by the recipe
}

export interface Purchase {
  id: number;
  material_id: number;
  qty: number;
  unit_price: number;
  total: number;
  supplier: string;
  date: string;
  notes: string;
}

export interface ProductionItem {
  id: number;
  production_id: number;
  material_id: number;
  qty: number;
}

export interface Production {
  id: number;
  product_id: number;
  qty: number;
  cost: number;
  date: string;
  notes: string;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number;
  qty: number;
  unit_price: number;
}

export interface Sale {
  id: number;
  customer_id: number | null;
  customer_name: string;
  date: string;
  time: string;
  total: number;
  paid: number;
  notes: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
  notes: string;
}

export interface Employee {
  id: number;
  name: string;
  role: string;
  phone: string;
  salary: number;
  hired_date: string;
  active: boolean;
}

export interface EmployeePayment {
  id: number;
  employee_id: number;
  amount: number;
  date: string;
  note: string;
}

export interface EmployeeOvertime {
  id: number;
  employee_id: number;
  date: string;
  hours: number;
  boxes: number;
  rate: number;
  amount: number;
  note: string;
}

export interface EmployeeAttendance {
  id: number;
  employee_id: number;
  date: string;
  source: 'production' | 'manual';
  note: string;
}

export interface TreasuryTx {
  id: number;
  type: 'in' | 'out';
  source: 'sale' | 'purchase' | 'salary' | 'production' | 'other';
  amount: number;
  date: string;
  description: string;
}

export interface TruckLoad {
  id: number;
  date: string;
  status: 'out' | 'returned';
  notes: string;
}

export interface TruckItem {
  id: number;
  truck_id: number;
  product_id: number;
  qty: number;
  sold_qty: number;
  returned_qty: number;
}

export interface TruckSale {
  id: number;
  truck_id: number;
  sale_id: number;
}

export interface Settings {
  businessName: string;
  currency: string;
  lowStockAlerts: boolean;
}
