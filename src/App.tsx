/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Scale,
  TrendingUp,
  Receipt,
  Package,
  ChefHat,
  Layers,
  Calculator,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  Check,
  AlertTriangle,
  Info,
  Sparkles,
  ShoppingBag,
  ArrowUpRight,
  Download,
  Search,
  X,
  Copy,
  DollarSign,
  Clock,
  Percent,
  CheckCircle2,
  Calendar,
  Save,
  PieChart,
  Globe,
  Sliders,
  Cake,
  ArrowRight
} from 'lucide-react';

// ==========================================
// CONFIGURACIÓN DE DIVISAS GLOBALES
// ==========================================

export interface CurrencyOption {
  value: string;
  label: string;
  symbol: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { value: 'Bs.', label: 'Boliviano (Bs.)', symbol: 'Bs.' },
  { value: 'USD', label: 'Dólar (USD)', symbol: 'USD' },
  { value: '€', label: 'Euro (€)', symbol: '€' },
  { value: 'R$', label: 'Real Brasileño (R$)', symbol: 'R$' },
  { value: 'ARS', label: 'Peso Argentino (ARS)', symbol: 'ARS' },
  { value: '$U', label: 'Peso Uruguayo ($U)', symbol: '$U' },
  { value: 'CLP', label: 'Peso Chileno (CLP)', symbol: 'CLP' },
  { value: 'MXN', label: 'Peso Mexicano (MXN)', symbol: 'MXN' },
  { value: 'S/', label: 'Sol Peruano (S/)', symbol: 'S/' },
];

const DEFAULT_CURRENCY = 'Bs.';

// ==========================================
// TIPOS E INTERFACES DEL MODELO RELACIONAL
// ==========================================

/**
 * Entrada individual de compra de materia prima al inventario
 */
export interface InventoryPurchase {
  id: string;
  date: string; // YYYY-MM-DD
  ingredientName: string; // ej. "Harina de trigo especial"
  unit: string; // "g", "ml", "unid"
  quantityBought: number; // Cantidad total comprada en la unidad especificada
  totalCostPaid: number; // Costo total pagado en la divisa seleccionada
  notes?: string;
}

/**
 * Vista consolidada de cada ingrediente calculada al vuelo
 * El Costo Unitario Promedio Ponderado es la única fuente de verdad para toda la app.
 */
export interface ConsolidatedInventoryItem {
  name: string;
  unit: string;
  totalQuantityBought: number;
  totalCostPaid: number;
  averageUnitCost: number; // totalCostPaid / totalQuantityBought
  purchaseCount: number;
  lastPurchaseDate: string;
  totalQuantityConsumed: number;
  currentStock: number;
}

/**
 * Ingrediente dentro de una receta:
 * Guarda estrictamente el nombre/referencia al inventario y la cantidad usada.
 */
export interface RecipeIngredient {
  id: string;
  inventoryName: string; // Enlace relacional al inventario
  quantityUsed: number; // Cantidad requerida en la unidad del insumo (g, ml, unid)
}

export interface Recipe {
  id: string;
  name: string;
  category: string;
  portions: number;
  portionsLabel?: string;
  prepTimeMinutes?: number;
  notes?: string;
  ingredients: RecipeIngredient[];
  targetMargin: number; // Margen porcentual sugerido (ej. 45%)
  marginType: 'sales' | 'markup'; // 'sales': s/ venta | 'markup': s/ costo
  pricingMode?: 'margin' | 'manual';
  manualPrice?: number;
  savedFinalPrice: number; // PRECIO OFICIAL CONFIRMADO Y GUARDADO PERMANENTEMENTE
}

export interface OperationalExpense {
  id: string;
  name: string;
  amount: number; // Monto mensual
  category: 'fixed' | 'variable';
}

export interface SaleRecord {
  id: string;
  recipeId: string;
  recipeName: string;
  quantity: number;
  rawMaterialUnitCost: number; // Costo de materia prima al momento de la venta
  unitCost: number; // Costo total unitario (MP + Cuota operativa)
  unitPrice: number; // Precio de venta acordado
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  customerNote?: string;
  date: string; // YYYY-MM-DD
}

// ==========================================
// DATOS SEMILLA DIDÁCTICOS (REPOSTERÍA REAL)
// ==========================================

const INITIAL_PURCHASES: InventoryPurchase[] = [
  { id: 'pur-1', date: '2026-11-01', ingredientName: 'Harina de trigo especial', unit: 'g', quantityBought: 5000, totalCostPaid: 50.00, notes: 'Bolsa mayorista 5kg' },
  { id: 'pur-2', date: '2026-11-01', ingredientName: 'Azúcar morena', unit: 'g', quantityBought: 3000, totalCostPaid: 25.50, notes: 'Fardo 3kg' },
  { id: 'pur-3', date: '2026-11-02', ingredientName: 'Zanahoria fresca rallada', unit: 'g', quantityBought: 4000, totalCostPaid: 24.00, notes: 'Mercado de productores' },
  { id: 'pur-4', date: '2026-11-02', ingredientName: 'Aceite de girasol', unit: 'ml', quantityBought: 3000, totalCostPaid: 48.00, notes: 'Bidón 3 litros' },
  { id: 'pur-5', date: '2026-11-03', ingredientName: 'Huevos de granja', unit: 'unid', quantityBought: 90, totalCostPaid: 84.00, notes: '3 maples de 30 unid' },
  { id: 'pur-6', date: '2026-11-03', ingredientName: 'Nueces mariposa picadas', unit: 'g', quantityBought: 1000, totalCostPaid: 88.00, notes: 'Caja 1kg seleccionada' },
  { id: 'pur-7', date: '2026-11-04', ingredientName: 'Queso Crema premium (frosting)', unit: 'g', quantityBought: 2000, totalCostPaid: 136.00, notes: '4 tarrinas 500g Philadelphia' },
  { id: 'pur-8', date: '2026-11-04', ingredientName: 'Mantequilla pura sin sal', unit: 'g', quantityBought: 2000, totalCostPaid: 160.00, notes: '10 bloques de 200g' },
  { id: 'pur-9', date: '2026-11-04', ingredientName: 'Azúcar impalpable', unit: 'g', quantityBought: 3000, totalCostPaid: 42.00, notes: '6 bolsas de 500g' },
  { id: 'pur-10', date: '2026-11-05', ingredientName: 'Esencia pura de vainilla y canela', unit: 'ml', quantityBought: 500, totalCostPaid: 75.00, notes: 'Extracto natural de repostería' },
  { id: 'pur-11', date: '2026-11-05', ingredientName: 'Harina de almendras extra fina', unit: 'g', quantityBought: 2000, totalCostPaid: 192.00, notes: 'Importada especial macarons' },
  { id: 'pur-12', date: '2026-11-05', ingredientName: 'Claras de huevo pasteurizadas', unit: 'ml', quantityBought: 2000, totalCostPaid: 80.00, notes: 'Botellas pasteurizadas refrigeradas' },
  { id: 'pur-13', date: '2026-11-05', ingredientName: 'Azúcar blanca refinada', unit: 'g', quantityBought: 5000, totalCostPaid: 35.00, notes: 'Bolsa 5kg primera calidad' },
  { id: 'pur-14', date: '2026-11-06', ingredientName: 'Chocolate blanco cobertura 31%', unit: 'g', quantityBought: 2000, totalCostPaid: 144.00, notes: 'Gotas cobertura belga' },
  { id: 'pur-15', date: '2026-11-06', ingredientName: 'Pulpa natural de frambuesa', unit: 'g', quantityBought: 2000, totalCostPaid: 104.00, notes: 'Pulpa pura congelada sin azúcar' },
  { id: 'pur-16', date: '2026-11-06', ingredientName: 'Colorante liposoluble frambuesa', unit: 'g', quantityBought: 120, totalCostPaid: 72.00, notes: 'Polvo liposoluble grado pastelero' },
  { id: 'pur-17', date: '2026-11-06', ingredientName: 'Chocolate cobertura 70% amargo', unit: 'g', quantityBought: 3000, totalCostPaid: 195.00, notes: 'Gotas amargas 70% cacao' },
  { id: 'pur-18', date: '2026-11-07', ingredientName: 'Harina 0000', unit: 'g', quantityBought: 4000, totalCostPaid: 32.00, notes: 'Harina pastelera 0000 suave' },
  { id: 'pur-19', date: '2026-11-07', ingredientName: 'Cacao amargo en polvo alcalinizado', unit: 'g', quantityBought: 1000, totalCostPaid: 96.00, notes: 'Cacao holandés premium' },
  { id: 'pur-20', date: '2026-11-07', ingredientName: 'Nueces seleccionadas', unit: 'g', quantityBought: 1000, totalCostPaid: 88.00, notes: 'Trozos de nuez para brownies' },
];

const INITIAL_EXPENSES: OperationalExpense[] = [
  // Costos Fijos
  { id: 'f-1', name: 'Alquiler del taller / cocina de repostería', amount: 1800, category: 'fixed' },
  { id: 'f-2', name: 'Sueldo mano de obra maestro pastelero', amount: 2600, category: 'fixed' },
  { id: 'f-3', name: 'Sueldo ayudante y decorador', amount: 1200, category: 'fixed' },
  { id: 'f-4', name: 'Internet comercial y software de pedidos', amount: 220, category: 'fixed' },
  { id: 'f-5', name: 'Mantenimiento preventivo batidoras y hornos', amount: 180, category: 'fixed' },
  // Costos Variables (Overhead)
  { id: 'v-1', name: 'Electricidad de hornos y refrigeradores', amount: 550, category: 'variable' },
  { id: 'v-2', name: 'Gas para horneado (industrial / GLP)', amount: 260, category: 'variable' },
  { id: 'v-3', name: 'Agua y saneamiento', amount: 110, category: 'variable' },
  { id: 'v-4', name: 'Cajas de torta, blondas y bases rígidas', amount: 480, category: 'variable' },
  { id: 'v-5', name: 'Cintas, papel antigrasa y stickers de marca', amount: 170, category: 'variable' },
  { id: 'v-6', name: 'Insumos de higiene y desinfección grado alimentario', amount: 130, category: 'variable' },
];

const INITIAL_RECIPES: Recipe[] = [
  {
    id: 'rec-1',
    name: 'Pastel de Zanahoria con Frosting de Queso Crema',
    category: 'Tortas y Pasteles',
    portions: 1,
    portionsLabel: '1 Pastel de 22cm (12 porciones)',
    prepTimeMinutes: 75,
    notes: 'Bizcocho especiado con canela, nueces tostadas y frosting suave de Philadelphia.',
    targetMargin: 45,
    marginType: 'sales',
    savedFinalPrice: 215.00,
    ingredients: [
      { id: 'ing-1', inventoryName: 'Harina de trigo especial', quantityUsed: 300 },
      { id: 'ing-2', inventoryName: 'Azúcar morena', quantityUsed: 250 },
      { id: 'ing-3', inventoryName: 'Zanahoria fresca rallada', quantityUsed: 350 },
      { id: 'ing-4', inventoryName: 'Aceite de girasol', quantityUsed: 220 },
      { id: 'ing-5', inventoryName: 'Huevos de granja', quantityUsed: 4 },
      { id: 'ing-6', inventoryName: 'Nueces mariposa picadas', quantityUsed: 80 },
      { id: 'ing-7', inventoryName: 'Queso Crema premium (frosting)', quantityUsed: 300 },
      { id: 'ing-8', inventoryName: 'Mantequilla pura sin sal', quantityUsed: 100 },
      { id: 'ing-9', inventoryName: 'Azúcar impalpable', quantityUsed: 150 },
      { id: 'ing-10', inventoryName: 'Esencia pura de vainilla y canela', quantityUsed: 15 },
    ],
  },
  {
    id: 'rec-2',
    name: 'Caja de Macarons de Frambuesa y Chocolate Blanco',
    category: 'Galletas y Macarons',
    portions: 1,
    portionsLabel: '1 Caja (12 unidades)',
    prepTimeMinutes: 90,
    notes: 'Conchas lisas con pie perfecto, rellenas de ganache montada de frambuesa natural.',
    targetMargin: 50,
    marginType: 'sales',
    savedFinalPrice: 195.00,
    ingredients: [
      { id: 'ing-11', inventoryName: 'Harina de almendras extra fina', quantityUsed: 150 },
      { id: 'ing-12', inventoryName: 'Azúcar impalpable', quantityUsed: 150 },
      { id: 'ing-13', inventoryName: 'Claras de huevo pasteurizadas', quantityUsed: 110 },
      { id: 'ing-14', inventoryName: 'Azúcar blanca refinada', quantityUsed: 100 },
      { id: 'ing-15', inventoryName: 'Chocolate blanco cobertura 31%', quantityUsed: 160 },
      { id: 'ing-16', inventoryName: 'Pulpa natural de frambuesa', quantityUsed: 90 },
      { id: 'ing-17', inventoryName: 'Colorante liposoluble frambuesa', quantityUsed: 2 },
    ],
  },
  {
    id: 'rec-3',
    name: 'Molde de Brownie Fudge 70% Cacao con Nueces',
    category: 'Brownies y Cuadrados',
    portions: 1,
    portionsLabel: '1 Molde rectangular (16 brownies)',
    prepTimeMinutes: 45,
    notes: 'Textura húmeda y densa, costra crujiente con chocolate belga y trozos de nuez.',
    targetMargin: 40,
    marginType: 'sales',
    savedFinalPrice: 185.00,
    ingredients: [
      { id: 'ing-18', inventoryName: 'Chocolate cobertura 70% amargo', quantityUsed: 250 },
      { id: 'ing-19', inventoryName: 'Mantequilla pura sin sal', quantityUsed: 180 },
      { id: 'ing-20', inventoryName: 'Azúcar blanca refinada', quantityUsed: 260 },
      { id: 'ing-21', inventoryName: 'Huevos de granja', quantityUsed: 3 },
      { id: 'ing-22', inventoryName: 'Harina 0000', quantityUsed: 90 },
      { id: 'ing-23', inventoryName: 'Cacao amargo en polvo alcalinizado', quantityUsed: 45 },
      { id: 'ing-24', inventoryName: 'Nueces seleccionadas', quantityUsed: 75 },
    ],
  },
];

const INITIAL_SALES: SaleRecord[] = [
  {
    id: 'sale-1',
    recipeId: 'rec-1',
    recipeName: 'Pastel de Zanahoria con Frosting de Queso Crema',
    quantity: 3,
    rawMaterialUnitCost: 54.27,
    unitCost: 116.64,
    unitPrice: 215.00,
    totalRevenue: 645.00,
    totalCost: 349.92,
    netProfit: 295.08,
    customerNote: 'Cumpleaños familia Mendoza',
    date: new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0],
  },
  {
    id: 'sale-2',
    recipeId: 'rec-2',
    recipeName: 'Caja de Macarons de Frambuesa y Chocolate Blanco',
    quantity: 5,
    rawMaterialUnitCost: 40.36,
    unitCost: 102.73,
    unitPrice: 195.00,
    totalRevenue: 975.00,
    totalCost: 513.65,
    netProfit: 461.35,
    customerNote: 'Regalo corporativo aniversario',
    date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
  },
  {
    id: 'sale-3',
    recipeId: 'rec-3',
    recipeName: 'Molde de Brownie Fudge 70% Cacao con Nueces',
    quantity: 2,
    rawMaterialUnitCost: 46.25,
    unitCost: 108.62,
    unitPrice: 185.00,
    totalRevenue: 370.00,
    totalCost: 217.24,
    netProfit: 152.76,
    customerNote: 'Mesa de postres fin de semana',
    date: new Date(Date.now() - 86400000 * 1).toISOString().split('T')[0],
  },
];

// Helper para formatear montos en la divisa configurada
export const formatCurrency = (amount: number, currency: string = DEFAULT_CURRENCY): string => {
  if (isNaN(amount) || !isFinite(amount)) return `${currency} 0.00`;
  return `${currency} ${amount.toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatPercent = (val: number): string => {
  if (isNaN(val) || !isFinite(val)) return '0.0%';
  return `${val.toFixed(1)}%`;
};

// ==========================================
// COMPONENTE: CONTADOR ANIMADO
// ==========================================

export function AnimatedNumber({
  value,
  formatFn,
  className = '',
  isAnimating = false,
}: {
  value: number;
  formatFn: (val: number) => string;
  className?: string;
  isAnimating?: boolean;
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = React.useRef(value);

  useEffect(() => {
    const start = prevValueRef.current;
    const end = value;
    prevValueRef.current = end;

    if (Math.abs(start - end) < 0.001) {
      setDisplayValue(end);
      return;
    }

    const duration = 400;
    const startTime = performance.now();
    let animId: number;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = start + (end - start) * ease;
      setDisplayValue(current);

      if (progress < 1) {
        animId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(end);
      }
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [value]);

  return (
    <span
      className={`inline-block transition-all duration-400 ease-in-out ${
        isAnimating ? 'opacity-30 scale-95 filter blur-[0.2px]' : 'opacity-100 scale-100'
      } ${className}`}
    >
      {formatFn(displayValue)}
    </span>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL (SINGLE PAGE APP)
// ==========================================

export default function App() {
  // 1. Navegación Principal (5 PESTAÑAS ESTRUCTURALES)
  const [activeTab, setActiveTab] = useState<
    'dashboard-sales' | 'inventory' | 'recipes' | 'overhead' | 'pricing'
  >('dashboard-sales');

  // 2. Estado de Divisa Global
  const [currency, setCurrency] = useState<string>(() => {
    const saved = localStorage.getItem('balanza_currency') || localStorage.getItem('dulcecosto_currency');
    if (!saved) return DEFAULT_CURRENCY;
    if (saved === '$') return 'USD';
    return saved;
  });

  // 3. Estado: Inventario de Compras (Pestaña 2)
  const [purchases, setPurchases] = useState<InventoryPurchase[]>(() => {
    const saved = localStorage.getItem('balanza_purchases');
    return saved ? JSON.parse(saved) : INITIAL_PURCHASES;
  });

  // 3b. Estado: Stock Mínimo por Insumo (para cálculo dinámico de semáforo de inventario)
  const [minStockMap, setMinStockMap] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('balanza_min_stock');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return {};
      }
    }
    return {};
  });

  // 4. Estado: Recetas (Pestaña 3)
  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    const saved = localStorage.getItem('balanza_recipes') || localStorage.getItem('dulcecosto_recipes');
    if (!saved) return INITIAL_RECIPES;
    try {
      const parsed = JSON.parse(saved);
      return parsed.map((r: any) => ({
        ...r,
        savedFinalPrice: typeof r.savedFinalPrice === 'number' && r.savedFinalPrice > 0
          ? r.savedFinalPrice
          : (r.manualPrice || 200),
        ingredients: Array.isArray(r.ingredients)
          ? r.ingredients.map((ing: any) => ({
              id: ing.id || 'ing-' + Math.random().toString(36).substr(2, 9),
              inventoryName: ing.inventoryName || ing.name || 'Harina de trigo especial',
              quantityUsed: Number(ing.quantityUsed) || 0,
            }))
          : [],
      }));
    } catch {
      return INITIAL_RECIPES;
    }
  });

  // 5. Estado: Costos Operativos y Producción Mensual (Pestaña 4)
  const [expenses, setExpenses] = useState<OperationalExpense[]>(() => {
    const saved = localStorage.getItem('balanza_expenses') || localStorage.getItem('dulcecosto_expenses');
    return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
  });

  const [monthlyProduction, setMonthlyProduction] = useState<number>(() => {
    const saved = localStorage.getItem('balanza_production') || localStorage.getItem('dulcecosto_production');
    return saved ? Number(saved) : 120;
  });

  // 6. Estado: Registro de Ventas (Pestaña 1)
  const [sales, setSales] = useState<SaleRecord[]>(() => {
    const saved = localStorage.getItem('balanza_sales') || localStorage.getItem('dulcecosto_sales');
    return saved ? JSON.parse(saved) : INITIAL_SALES;
  });

  // 7. Notificaciones Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 8. Estado para Dashboard: Mes activo y filtros
  const [dashboardMonth, setDashboardMonth] = useState<string>(() => {
    const saved = localStorage.getItem('balanza_dashboard_month') || localStorage.getItem('dulcecosto_dashboard_month');
    if (saved) return saved;
    if (sales.length > 0 && sales[0].date && sales[0].date.length >= 7) {
      return sales[0].date.substring(0, 7);
    }
    return new Date().toISOString().substring(0, 7);
  });

  const [isAnimatingMonth, setIsAnimatingMonth] = useState(false);
  const [hoveredSliceIdx, setHoveredSliceIdx] = useState<number | null>(null);

  // Filtro de ventas por periodo en el historial
  const [salesFilterPeriod, setSalesFilterPeriod] = useState<'all' | 'month' | 'today' | 'customMonth'>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('');

  // Formulario de Registrar Nueva Venta (Pestaña 1)
  const [selectedRecipeForSale, setSelectedRecipeForSale] = useState<string>('');
  const [saleQuantity, setSaleQuantity] = useState<number | ''>(1);
  const [customSalePrice, setCustomSalePrice] = useState<number | ''>('');
  const [saleCustomerNote, setSaleCustomerNote] = useState<string>('');
  const [saleDate, setSaleDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [saleSuccessMessage, setSaleSuccessMessage] = useState<string | null>(null);

  // Formulario de Compras (Pestaña 2)
  const [purchaseForm, setPurchaseForm] = useState<{
    date: string;
    ingredientName: string;
    unit: string;
    quantityBought: number | '';
    totalCostPaid: number | '';
    notes: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    ingredientName: '',
    unit: 'g',
    quantityBought: '',
    totalCostPaid: '',
    notes: '',
  });

  // Filtro y búsqueda en inventario
  const [inventorySearch, setInventorySearch] = useState('');

  // Filtro por fecha en Historial de Entradas de Compra (Pestaña 2)
  const [purchaseDateFilter, setPurchaseDateFilter] = useState('');

  // Formulario de Recetas (Pestaña 3)
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [recipeForm, setRecipeForm] = useState<{
    name: string;
    category: string;
    portions: number;
    portionsLabel: string;
    prepTimeMinutes: number;
    notes: string;
    targetMargin: number;
    marginType: 'sales' | 'markup';
    ingredients: Array<{
      id: string;
      inventoryName: string;
      quantityUsed: number;
    }>;
  }>({
    name: '',
    category: 'Tortas y Pasteles',
    portions: 1,
    portionsLabel: '1 Pastel (12 porciones)',
    prepTimeMinutes: 60,
    notes: '',
    targetMargin: 45,
    marginType: 'sales',
    ingredients: [
      { id: 'init-1', inventoryName: 'Harina de trigo especial', quantityUsed: 250 },
      { id: 'init-2', inventoryName: 'Azúcar blanca refinada', quantityUsed: 200 },
      { id: 'init-3', inventoryName: 'Huevos de granja', quantityUsed: 4 },
      { id: 'init-4', inventoryName: 'Mantequilla pura sin sal', quantityUsed: 100 },
    ],
  });

  const [recipeSearch, setRecipeSearch] = useState('');
  const [recipeCategoryFilter, setRecipeCategoryFilter] = useState('Todas');

  // Formulario de Costos Operativos (Pestaña 4)
  const [newExpenseName, setNewExpenseName] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState<number | ''>('');
  const [newExpenseCategory, setNewExpenseCategory] = useState<'fixed' | 'variable'>('fixed');

  // Estado Local de Simulación para Precios y Márgenes (Pestaña 5)
  const [simulatedPricing, setSimulatedPricing] = useState<
    Record<
      string,
      {
        pricingMode: 'margin' | 'manual';
        targetMargin: number;
        marginType: 'sales' | 'markup';
        manualPrice: number;
      }
    >
  >({});

  // ==========================================
  // PERSISTENCIA EN LOCALSTORAGE
  // ==========================================

  useEffect(() => {
    localStorage.setItem('balanza_currency', currency);
    localStorage.setItem('dulcecosto_currency', currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('balanza_purchases', JSON.stringify(purchases));
  }, [purchases]);

  useEffect(() => {
    localStorage.setItem('balanza_min_stock', JSON.stringify(minStockMap));
  }, [minStockMap]);

  useEffect(() => {
    localStorage.setItem('balanza_recipes', JSON.stringify(recipes));
    localStorage.setItem('dulcecosto_recipes', JSON.stringify(recipes));
  }, [recipes]);

  useEffect(() => {
    localStorage.setItem('balanza_expenses', JSON.stringify(expenses));
    localStorage.setItem('dulcecosto_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('balanza_production', monthlyProduction.toString());
    localStorage.setItem('dulcecosto_production', monthlyProduction.toString());
  }, [monthlyProduction]);

  useEffect(() => {
    localStorage.setItem('balanza_sales', JSON.stringify(sales));
    localStorage.setItem('dulcecosto_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('balanza_dashboard_month', dashboardMonth);
  }, [dashboardMonth]);

  // ==========================================
  // ARQUITECTURA RELACIONAL: MOTOR DE INVENTARIO
  // ==========================================

  /**
   * Consolidación del Inventario a partir de las Compras
   * Agrupa por 'Nombre del Insumo' para calcular el Costo Unitario Promedio Ponderado.
   * Este valor es la ÚNICA FUENTE DE VERDAD para el costeo de recetas en toda la app.
   */
  const consolidatedInventory = useMemo<ConsolidatedInventoryItem[]>(() => {
    const map = new Map<
      string,
      {
        name: string;
        unit: string;
        totalQuantityBought: number;
        totalCostPaid: number;
        purchaseCount: number;
        lastPurchaseDate: string;
      }
    >();

    purchases.forEach((p) => {
      const key = p.ingredientName.trim().toLowerCase();
      if (!key) return;

      if (!map.has(key)) {
        map.set(key, {
          name: p.ingredientName.trim(),
          unit: p.unit || 'g',
          totalQuantityBought: 0,
          totalCostPaid: 0,
          purchaseCount: 0,
          lastPurchaseDate: p.date,
        });
      }

      const item = map.get(key)!;
      item.totalQuantityBought += Number(p.quantityBought) || 0;
      item.totalCostPaid += Number(p.totalCostPaid) || 0;
      item.purchaseCount += 1;
      if (p.date > item.lastPurchaseDate) {
        item.lastPurchaseDate = p.date;
      }
    });

    // Calcular consumo acumulado según las ventas registradas
    const consumedMap = new Map<string, number>();
    sales.forEach((s) => {
      const rec = recipes.find((r) => r.id === s.recipeId);
      if (!rec) return;
      rec.ingredients.forEach((ing) => {
        const key = ing.inventoryName.trim().toLowerCase();
        const consumed = (Number(ing.quantityUsed) || 0) * (s.quantity || 1);
        consumedMap.set(key, (consumedMap.get(key) || 0) + consumed);
      });
    });

    return Array.from(map.values())
      .map((item) => {
        const key = item.name.toLowerCase();
        const avgCost = item.totalQuantityBought > 0 ? item.totalCostPaid / item.totalQuantityBought : 0;
        const totalConsumed = consumedMap.get(key) || 0;
        const currentStock = Math.max(0, item.totalQuantityBought - totalConsumed);

        return {
          name: item.name,
          unit: item.unit,
          totalQuantityBought: item.totalQuantityBought,
          totalCostPaid: item.totalCostPaid,
          averageUnitCost: avgCost,
          purchaseCount: item.purchaseCount,
          lastPurchaseDate: item.lastPurchaseDate,
          totalQuantityConsumed: totalConsumed,
          currentStock,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [purchases, sales, recipes]);

  /**
   * Helper para obtener el Stock Mínimo de un insumo
   */
  const getMinStock = (ingredientName: string, unit: string): number => {
    const key = ingredientName.trim().toLowerCase();
    if (minStockMap[key] !== undefined && !isNaN(minStockMap[key])) {
      return minStockMap[key];
    }
    // Valores por defecto inteligentes según unidad
    if (unit === 'g') return 1000;
    if (unit === 'ml') return 1000;
    if (unit === 'unid') return 12;
    if (unit === 'kg' || unit === 'L') return 1;
    return 100;
  };

  /**
   * Actualizar el Stock Mínimo de un insumo dinámicamente
   */
  const handleUpdateMinStock = (ingredientName: string, value: number) => {
    const key = ingredientName.trim().toLowerCase();
    setMinStockMap((prev) => ({
      ...prev,
      [key]: Math.max(0, value),
    }));
  };

  /**
   * Evaluación de semáforo para el Estado del Stock:
   * - 'critical': Stock muy bajo (menor al 30% del mínimo) o en 0
   * - 'alert': Stock medio (menor o igual al mínimo)
   * - 'stable': Stock óptimo (por encima del mínimo)
   */
  const getStockStatus = (
    currentStock: number,
    minStock: number
  ): 'critical' | 'alert' | 'stable' => {
    if (currentStock <= 0 || currentStock < minStock * 0.3) {
      return 'critical';
    }
    if (currentStock <= minStock) {
      return 'alert';
    }
    return 'stable';
  };

  /**
   * Eliminación completa de un insumo consolidado en el Inventario Actual
   * Borra todas las compras asociadas y limpia la referencia en minStockMap
   */
  const handleDeleteConsolidatedIngredient = (ingredientName: string) => {
    const key = ingredientName.trim().toLowerCase();
    setPurchases((prev) =>
      prev.filter((p) => p.ingredientName.trim().toLowerCase() !== key)
    );
    setMinStockMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    showToast(`Insumo "${ingredientName}" eliminado del inventario.`);
  };

  /**
   * Copiar Pedido al Portapapeles (WhatsApp ready):
   * Extrae los insumos en estado 'Crítico' y 'Alerta' con cantidades sugeridas a comprar.
   */
  const handleCopyOrder = () => {
    const neededItems = consolidatedInventory.filter((item) => {
      const min = getMinStock(item.name, item.unit);
      const status = getStockStatus(item.currentStock, min);
      return status === 'critical' || status === 'alert';
    });

    if (neededItems.length === 0) {
      showToast('¡Todo el inventario está en nivel Estable! No hay insumos pendientes de compra.');
      return;
    }

    const criticalItems = neededItems.filter((i) => {
      const min = getMinStock(i.name, i.unit);
      return getStockStatus(i.currentStock, min) === 'critical';
    });

    const alertItems = neededItems.filter((i) => {
      const min = getMinStock(i.name, i.unit);
      return getStockStatus(i.currentStock, min) === 'alert';
    });

    const today = new Date().toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

    let message = `🛒 *LISTA DE COMPRAS - BALANZA*\n📅 Fecha: ${today}\n\n`;

    if (criticalItems.length > 0) {
      message += `🔴 *URGENTE / STOCK CRÍTICO (${criticalItems.length}):*\n`;
      criticalItems.forEach((item) => {
        const min = getMinStock(item.name, item.unit);
        const toBuy = Math.max(0, min - item.currentStock);
        message += `• *${item.name}*: Stock actual ${item.currentStock} ${item.unit} (Mín: ${min} ${item.unit}) ➔ Comprar: *${toBuy > 0 ? toBuy : min} ${item.unit}*\n`;
      });
      message += '\n';
    }

    if (alertItems.length > 0) {
      message += `🟡 *ALERTA / PRÓXIMO A AGOTAR (${alertItems.length}):*\n`;
      alertItems.forEach((item) => {
        const min = getMinStock(item.name, item.unit);
        const toBuy = Math.max(0, min - item.currentStock);
        message += `• *${item.name}*: Stock actual ${item.currentStock} ${item.unit} (Mín: ${min} ${item.unit}) ➔ Comprar: *${toBuy} ${item.unit}*\n`;
      });
      message += '\n';
    }

    message += `_Total de insumos a reponer: ${neededItems.length}_\nGenerado con Balanza Repostería.`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(message)
        .then(() => {
          showToast('✓ ¡Pedido copiado al portapapeles listo para WhatsApp!');
        })
        .catch(() => {
          fallbackCopyTextToClipboard(message);
        });
    } else {
      fallbackCopyTextToClipboard(message);
    }
  };

  const fallbackCopyTextToClipboard = (text: string) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
      showToast('✓ ¡Pedido copiado al portapapeles listo para WhatsApp!');
    } catch {
      showToast('No se pudo copiar automáticamente. Por favor copia manualmente.');
    }
    document.body.removeChild(textArea);
  };

  /**
   * Mapa indexado por nombre para lecturas ultra-rápidas O(1) de Costo Promedio
   */
  const inventoryMap = useMemo(() => {
    const map = new Map<string, ConsolidatedInventoryItem>();
    consolidatedInventory.forEach((item) => {
      map.set(item.name.toLowerCase(), item);
    });
    return map;
  }, [consolidatedInventory]);

  /**
   * Lista de nombres de insumos disponibles en el inventario para alimentar los <select>
   */
  const availableInventoryNames = useMemo(() => {
    return consolidatedInventory.map((i) => i.name);
  }, [consolidatedInventory]);

  /**
   * Filtro del Historial de Entradas de Compra por fecha específica
   */
  const filteredPurchases = useMemo(() => {
    if (!purchaseDateFilter) return purchases;
    return purchases.filter((p) => p.date === purchaseDateFilter);
  }, [purchases, purchaseDateFilter]);

  // ==========================================
  // CÁLCULOS DE COSTEO DE RECETAS "AL VUELO"
  // ==========================================

  /**
   * Cálculo relacional del Costo Directo de Materia Prima de una receta
   * Multiplica la cantidad usada por el Costo Unitario Promedio del Inventario
   */
  const calcRecipeDirectCost = (recipe: { ingredients: RecipeIngredient[] }): number => {
    if (!recipe.ingredients || recipe.ingredients.length === 0) return 0;
    return recipe.ingredients.reduce((total, ing) => {
      const invItem = inventoryMap.get(ing.inventoryName.trim().toLowerCase());
      const unitCost = invItem ? invItem.averageUnitCost : 0;
      return total + (Number(ing.quantityUsed) || 0) * unitCost;
    }, 0);
  };

  // Totales de Costos Operativos Fijos y Variables
  const totalFixedCosts = useMemo(() => {
    return expenses
      .filter((e) => e.category === 'fixed')
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }, [expenses]);

  const totalVariableCosts = useMemo(() => {
    return expenses
      .filter((e) => e.category === 'variable')
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }, [expenses]);

  const totalMonthlyOperationalCosts = totalFixedCosts + totalVariableCosts;

  // Prorrateo: Cuota de Costo Operativo por Unidad
  const operationalCostPerUnit = useMemo(() => {
    const prod = monthlyProduction > 0 ? monthlyProduction : 1;
    return totalMonthlyOperationalCosts / prod;
  }, [totalMonthlyOperationalCosts, monthlyProduction]);

  // Costo Total del Producto = Materia Prima + Cuota Operativa
  const calcProductTotalCost = (recipe: Recipe): number => {
    const rawMaterialCost = calcRecipeDirectCost(recipe);
    return rawMaterialCost + operationalCostPerUnit;
  };

  // Fórmula matemática de cálculo de precio según margen
  const calcSellingPrice = (
    totalCost: number,
    targetMarginPercent: number,
    marginType: 'sales' | 'markup'
  ): number => {
    if (totalCost <= 0) return 0;
    if (marginType === 'sales') {
      const marginDecimal = targetMarginPercent / 100;
      if (marginDecimal >= 0.999) return totalCost * 10;
      return totalCost / (1 - marginDecimal);
    } else {
      return totalCost * (1 + targetMarginPercent / 100);
    }
  };

  /**
   * Obtiene el Precio de Venta Oficial de una receta
   * Devuelve estrictamente el `savedFinalPrice` guardado de forma permanente.
   */
  const getRecipeOfficialPrice = (recipe: Recipe): number => {
    if (typeof recipe.savedFinalPrice === 'number' && recipe.savedFinalPrice > 0) {
      return recipe.savedFinalPrice;
    }
    const direct = calcRecipeDirectCost(recipe);
    const total = direct + operationalCostPerUnit;
    return Number(calcSellingPrice(total, recipe.targetMargin || 45, recipe.marginType || 'sales').toFixed(2));
  };

  // Regla de Oro Gastronómica (30% - 35% Food Cost)
  const calcGoldStandardPricing = (rawMaterialCost: number) => {
    if (rawMaterialCost <= 0) {
      return { minPrice: 0, maxPrice: 0, recommendedPrice: 0, foodCostPercentAtRecommended: 33 };
    }
    const minPrice = rawMaterialCost / 0.35; // 35% costo insumos
    const maxPrice = rawMaterialCost / 0.30; // 30% costo insumos
    const recommendedPrice = rawMaterialCost / 0.33; // 33% promedio ideal
    return { minPrice, maxPrice, recommendedPrice, foodCostPercentAtRecommended: 33 };
  };

  // ==========================================
  // MÉTRICAS Y DATOS PARA DASHBOARD & VENTAS
  // ==========================================

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    sales.forEach((s) => {
      if (s.date && s.date.length >= 7) {
        const ym = s.date.substring(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) {
          set.add(ym);
        }
      }
    });
    if (set.size === 0) {
      set.add(new Date().toISOString().substring(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [sales]);

  const formatMonthLabel = (ym: string): string => {
    const [year, month] = ym.split('-');
    const monthNum = parseInt(month, 10);
    const monthNames = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const name = monthNames[monthNum - 1] || ym;
    return `${name} ${year}`;
  };

  const dashboardMonthSales = useMemo(() => {
    if (!dashboardMonth) return [];
    return sales.filter((s) => s.date && s.date.startsWith(dashboardMonth));
  }, [sales, dashboardMonth]);

  const dashboardFinancialMetrics = useMemo(() => {
    const totalRevenue = dashboardMonthSales.reduce((acc, s) => acc + s.totalRevenue, 0);
    const totalCost = dashboardMonthSales.reduce((acc, s) => acc + s.totalCost, 0);
    const totalNetProfit = totalRevenue - totalCost;

    const totalRawMaterialCost = dashboardMonthSales.reduce((acc, s) => {
      return acc + (Number(s.rawMaterialUnitCost) || 0) * s.quantity;
    }, 0);
    const totalGrossProfit = totalRevenue - totalRawMaterialCost;
    const overallMargin = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;
    const totalUnits = dashboardMonthSales.reduce((acc, s) => acc + s.quantity, 0);

    return {
      totalRevenue,
      totalCost,
      totalRawMaterialCost,
      totalGrossProfit,
      totalNetProfit,
      overallMargin,
      totalUnits,
      salesCount: dashboardMonthSales.length,
    };
  }, [dashboardMonthSales]);

  const topProductsOfMonth = useMemo(() => {
    const productMap: Record<
      string,
      { recipeId: string; name: string; revenue: number; quantity: number; netProfit: number }
    > = {};

    dashboardMonthSales.forEach((s) => {
      if (!productMap[s.recipeName]) {
        productMap[s.recipeName] = {
          recipeId: s.recipeId,
          name: s.recipeName,
          revenue: 0,
          quantity: 0,
          netProfit: 0,
        };
      }
      productMap[s.recipeName].revenue += s.totalRevenue;
      productMap[s.recipeName].quantity += s.quantity;
      productMap[s.recipeName].netProfit += s.netProfit;
    });

    const list = Object.values(productMap);
    list.sort((a, b) => b.revenue - a.revenue);
    return list.slice(0, 5);
  }, [dashboardMonthSales]);

  const handleDashboardMonthChange = (newMonth: string) => {
    if (newMonth === dashboardMonth) return;
    setIsAnimatingMonth(true);
    setDashboardMonth(newMonth);
    setTimeout(() => setIsAnimatingMonth(false), 450);
  };

  const donutChartData = useMemo(() => {
    const totalRev = dashboardFinancialMetrics.totalRevenue;
    if (totalRev <= 0 || topProductsOfMonth.length === 0) return [];

    const palette = [
      { fill: '#8B4513', label: 'Chocolate Artesanal' },
      { fill: '#9F1239', label: 'Frambuesa Silvestre' },
      { fill: '#D97706', label: 'Caramelo Toffee' },
      { fill: '#059669', label: 'Pistacho Glaseado' },
      { fill: '#6366F1', label: 'Mora y Arándano' },
    ];

    const circumference = 2 * Math.PI * 75;
    let accumulatedFraction = 0;

    const slices = topProductsOfMonth.map((prod, idx) => {
      const fraction = prod.revenue / totalRev;
      const percentage = fraction * 100;
      const strokeLength = fraction * circumference;
      const strokeDasharray = `${strokeLength.toFixed(3)} ${(circumference - strokeLength).toFixed(3)}`;
      const strokeDashoffset = - (accumulatedFraction * circumference);
      accumulatedFraction += fraction;

      return {
        id: prod.recipeId || `prod-${idx}`,
        name: prod.name,
        revenue: prod.revenue,
        quantity: prod.quantity,
        netProfit: prod.netProfit,
        percentage,
        color: palette[idx % palette.length].fill,
        strokeDasharray,
        strokeDashoffset,
        isOther: false,
        rank: idx + 1,
      };
    });

    const topRevSum = topProductsOfMonth.reduce((sum, p) => sum + p.revenue, 0);
    const otherRevenue = Math.max(0, totalRev - topRevSum);
    if (otherRevenue > 0.01) {
      const fraction = otherRevenue / totalRev;
      const strokeLength = fraction * circumference;
      const strokeDasharray = `${strokeLength.toFixed(3)} ${(circumference - strokeLength).toFixed(3)}`;
      const strokeDashoffset = - (accumulatedFraction * circumference);

      slices.push({
        id: 'other-products',
        name: 'Otros Productos del Mes',
        revenue: otherRevenue,
        quantity: Math.max(
          0,
          dashboardFinancialMetrics.totalUnits - topProductsOfMonth.reduce((sum, p) => sum + p.quantity, 0)
        ),
        netProfit: 0,
        percentage: fraction * 100,
        color: '#A8A29E',
        strokeDasharray,
        strokeDashoffset,
        isOther: true,
        rank: slices.length + 1,
      });
    }

    return slices;
  }, [topProductsOfMonth, dashboardFinancialMetrics.totalRevenue, dashboardFinancialMetrics.totalUnits]);

  const filteredSalesMetrics = useMemo(() => {
    let list = [...sales];
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonthStr = todayStr.substring(0, 7);

    if (salesFilterPeriod === 'today') {
      list = list.filter((s) => s.date === todayStr);
    } else if (salesFilterPeriod === 'month') {
      list = list.filter((s) => s.date.startsWith(currentMonthStr));
    } else if (salesFilterPeriod === 'customMonth' && selectedMonth) {
      list = list.filter((s) => s.date.startsWith(selectedMonth));
    }

    const totalRevenue = list.reduce((acc, s) => acc + s.totalRevenue, 0);
    const totalCost = list.reduce((acc, s) => acc + s.totalCost, 0);
    const totalNetProfit = totalRevenue - totalCost;
    const totalRawMaterialCost = list.reduce((acc, s) => acc + (Number(s.rawMaterialUnitCost) || 0) * s.quantity, 0);
    const totalGrossProfit = totalRevenue - totalRawMaterialCost;
    const overallMargin = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;
    const totalUnits = list.reduce((acc, s) => acc + s.quantity, 0);

    return {
      filteredSales: list,
      totalRevenue,
      totalCost,
      totalRawMaterialCost,
      totalGrossProfit,
      totalNetProfit,
      overallMargin,
      totalUnits,
    };
  }, [sales, salesFilterPeriod, selectedMonth]);

  // ==========================================
  // MANEJADORES: PESTAÑA 1 (VENTAS)
  // ==========================================

  const handleSelectRecipeForSale = (recipeId: string) => {
    setSelectedRecipeForSale(recipeId);
    if (recipeId) {
      const rec = recipes.find((r) => r.id === recipeId);
      if (rec) {
        const officialPrice = getRecipeOfficialPrice(rec);
        setCustomSalePrice(Number(officialPrice.toFixed(2)));
      }
    } else {
      setCustomSalePrice('');
    }
  };

  const handleRegisterSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipeForSale) {
      showToast('Selecciona el producto que vendiste.');
      return;
    }
    const rec = recipes.find((r) => r.id === selectedRecipeForSale);
    if (!rec) return;

    const qty = typeof saleQuantity === 'number' ? saleQuantity : parseInt(saleQuantity, 10);
    if (!qty || isNaN(qty) || qty <= 0) {
      showToast('La cantidad vendida debe ser mayor a 0.');
      return;
    }

    const unitPrice = Number(customSalePrice);
    if (unitPrice <= 0) {
      showToast('El precio de venta unitario debe ser mayor a 0.');
      return;
    }

    const rawUnitCost = calcRecipeDirectCost(rec);
    const unitCost = calcProductTotalCost(rec);
    const totalRev = unitPrice * qty;
    const totalCst = unitCost * qty;
    const netProf = totalRev - totalCst;

    const newSale: SaleRecord = {
      id: 'sale-' + Date.now(),
      recipeId: rec.id,
      recipeName: rec.name,
      quantity: qty,
      rawMaterialUnitCost: rawUnitCost,
      unitCost,
      unitPrice,
      totalRevenue: totalRev,
      totalCost: totalCst,
      netProfit: netProf,
      customerNote: saleCustomerNote.trim(),
      date: saleDate || new Date().toISOString().split('T')[0],
    };

    setSales((prev) => [newSale, ...prev]);
    setSaleSuccessMessage(
      `¡Venta registrada! Ingreso: ${formatCurrency(totalRev, currency)} · Utilidad neta: ${formatCurrency(netProf, currency)}`
    );
    showToast('✓ Venta registrada e inventario actualizado.');
    setSaleCustomerNote('');
    setSaleQuantity(1);
    setTimeout(() => setSaleSuccessMessage(null), 5000);
  };

  const handleDeleteSale = (saleId: string) => {
    setSales((prev) => prev.filter((s) => s.id !== saleId));
    showToast('Registro de venta eliminado del historial.');
  };

  const handleExportSalesCSV = () => {
    if (sales.length === 0) {
      showToast('No hay ventas registradas para exportar.');
      return;
    }
    const headers = [
      'ID',
      'Fecha',
      'Producto',
      'Cantidad',
      `Precio Unitario (${currency})`,
      `Costo Unitario (${currency})`,
      `Ingreso Total (${currency})`,
      `Costo Total (${currency})`,
      `Utilidad Bruta (${currency})`,
      `Utilidad Neta (${currency})`,
      'Notas',
    ];
    const rows = sales.map((s) => {
      const grossProfit = s.totalRevenue - (s.rawMaterialUnitCost || 0) * s.quantity;
      return [
        s.id,
        s.date,
        `"${s.recipeName.replace(/"/g, '""')}"`,
        s.quantity,
        s.unitPrice.toFixed(2),
        s.unitCost.toFixed(2),
        s.totalRevenue.toFixed(2),
        s.totalCost.toFixed(2),
        grossProfit.toFixed(2),
        s.netProfit.toFixed(2),
        `"${(s.customerNote || '').replace(/"/g, '""')}"`,
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Ventas_Balanza_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Reporte CSV descargado con éxito.');
  };

  // ==========================================
  // MANEJADORES: PESTAÑA 2 (INVENTARIO & COMPRAS)
  // ==========================================

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const name = purchaseForm.ingredientName.trim();
    if (!name) {
      showToast('Por favor escribe el nombre del insumo comprado.');
      return;
    }
    const qty = Number(purchaseForm.quantityBought);
    if (!qty || qty <= 0) {
      showToast('La cantidad comprada debe ser mayor a 0.');
      return;
    }
    const cost = Number(purchaseForm.totalCostPaid);
    if (cost < 0 || isNaN(cost)) {
      showToast('Ingresa el monto pagado válido.');
      return;
    }

    const newPurchase: InventoryPurchase = {
      id: 'pur-' + Date.now(),
      date: purchaseForm.date || new Date().toISOString().split('T')[0],
      ingredientName: name,
      unit: purchaseForm.unit,
      quantityBought: qty,
      totalCostPaid: cost,
      notes: purchaseForm.notes.trim(),
    };

    setPurchases((prev) => [newPurchase, ...prev]);
    setPurchaseForm({
      date: new Date().toISOString().split('T')[0],
      ingredientName: '',
      unit: purchaseForm.unit,
      quantityBought: '',
      totalCostPaid: '',
      notes: '',
    });
    showToast(`✓ Compra de "${name}" registrada. Costo promedio recalculado.`);
  };

  const handleDeletePurchase = (purchaseId: string, name: string) => {
    setPurchases((prev) => prev.filter((p) => p.id !== purchaseId));
    showToast(`Entrada de compra de "${name}" eliminada.`);
  };

  // ==========================================
  // MANEJADORES: PESTAÑA 3 (RECETAS)
  // ==========================================

  const handleAddIngredientRow = () => {
    const defaultName = availableInventoryNames[0] || 'Harina de trigo especial';
    setRecipeForm((prev) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        {
          id: 'ing-' + Date.now(),
          inventoryName: defaultName,
          quantityUsed: 100,
        },
      ],
    }));
  };

  const handleRemoveIngredientRow = (id: string) => {
    if (recipeForm.ingredients.length <= 1) {
      showToast('Una receta debe tener al menos un ingrediente.');
      return;
    }
    setRecipeForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((i) => i.id !== id),
    }));
  };

  const handleIngredientChange = (
    id: string,
    field: 'inventoryName' | 'quantityUsed',
    value: any
  ) => {
    setRecipeForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing) => {
        if (ing.id === id) {
          return {
            ...ing,
            [field]: field === 'inventoryName' ? value : Math.max(0, Number(value) || 0),
          };
        }
        return ing;
      }),
    }));
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeForm.name.trim()) {
      showToast('Por favor ingresa un nombre para la receta.');
      return;
    }

    const validIngredients = recipeForm.ingredients.filter(
      (i) => i.inventoryName.trim() !== '' && i.quantityUsed > 0
    );
    if (validIngredients.length === 0) {
      showToast('Agrega al menos un ingrediente con insumo seleccionado y cantidad mayor a 0.');
      return;
    }

    const tempRecipeForCost = { ingredients: validIngredients };
    const directCost = calcRecipeDirectCost(tempRecipeForCost);
    const totalCost = directCost + operationalCostPerUnit;
    const initialPrice = Number(calcSellingPrice(totalCost, recipeForm.targetMargin, recipeForm.marginType).toFixed(2));

    if (editingRecipeId) {
      setRecipes((prev) =>
        prev.map((r) => {
          if (r.id === editingRecipeId) {
            return {
              ...r,
              ...recipeForm,
              ingredients: validIngredients,
              savedFinalPrice: r.savedFinalPrice > 0 ? r.savedFinalPrice : initialPrice,
            };
          }
          return r;
        })
      );
      showToast(`Receta "${recipeForm.name}" actualizada con éxito.`);
      setEditingRecipeId(null);
    } else {
      const newRecipe: Recipe = {
        id: 'rec-' + Date.now(),
        ...recipeForm,
        ingredients: validIngredients,
        savedFinalPrice: initialPrice,
      };
      setRecipes((prev) => [newRecipe, ...prev]);
      showToast(`¡Receta "${recipeForm.name}" guardada con éxito!`);
    }

    resetRecipeForm();
  };

  const resetRecipeForm = () => {
    setEditingRecipeId(null);
    setRecipeForm({
      name: '',
      category: 'Tortas y Pasteles',
      portions: 1,
      portionsLabel: '1 Pastel (12 porciones)',
      prepTimeMinutes: 60,
      notes: '',
      targetMargin: 45,
      marginType: 'sales',
      ingredients: [
        { id: 'new-1', inventoryName: availableInventoryNames[0] || 'Harina de trigo especial', quantityUsed: 250 },
        { id: 'new-2', inventoryName: availableInventoryNames[1] || 'Azúcar blanca refinada', quantityUsed: 200 },
        { id: 'new-3', inventoryName: availableInventoryNames[2] || 'Huevos de granja', quantityUsed: 4 },
      ],
    });
  };

  const handleEditRecipe = (recipe: Recipe) => {
    setEditingRecipeId(recipe.id);
    setRecipeForm({
      name: recipe.name,
      category: recipe.category,
      portions: recipe.portions,
      portionsLabel: recipe.portionsLabel || '1 Unidad',
      prepTimeMinutes: recipe.prepTimeMinutes || 60,
      notes: recipe.notes || '',
      targetMargin: recipe.targetMargin,
      marginType: recipe.marginType,
      ingredients: recipe.ingredients.map((ing) => ({ ...ing })),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Editando receta "${recipe.name}".`);
  };

  const handleDuplicateRecipe = (recipe: Recipe) => {
    const duplicated: Recipe = {
      ...recipe,
      id: 'rec-' + Date.now(),
      name: `${recipe.name} (Copia)`,
      ingredients: recipe.ingredients.map((ing) => ({
        ...ing,
        id: 'ing-' + Math.random().toString(36).substr(2, 9),
      })),
    };
    setRecipes((prev) => [duplicated, ...prev]);
    showToast(`Receta duplicada: "${duplicated.name}".`);
  };

  const handleDeleteRecipe = (id: string, name: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== id));
    if (editingRecipeId === id) {
      resetRecipeForm();
    }
    showToast(`Receta "${name}" eliminada.`);
  };

  // ==========================================
  // MANEJADORES: PESTAÑA 4 (COSTOS OPERATIVOS)
  // ==========================================

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseName.trim() || !newExpenseAmount || Number(newExpenseAmount) <= 0) {
      showToast('Ingresa un concepto y un monto mensual válido.');
      return;
    }

    const newExpense: OperationalExpense = {
      id: 'exp-' + Date.now(),
      name: newExpenseName.trim(),
      amount: Number(newExpenseAmount),
      category: newExpenseCategory,
    };

    setExpenses((prev) => [...prev, newExpense]);
    setNewExpenseName('');
    setNewExpenseAmount('');
    showToast(`Gasto agregado: ${newExpense.name} (${formatCurrency(newExpense.amount, currency)})`);
  };

  const handleUpdateExpenseAmount = (id: string, newAmount: number) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, amount: Math.max(0, newAmount) } : e))
    );
  };

  const handleDeleteExpense = (id: string, name: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast(`Gasto "${name}" eliminado.`);
  };

  // ==========================================
  // MANEJADORES: PESTAÑA 5 (PRECIOS Y MÁRGENES)
  // ==========================================

  const getSimulatedPricingState = (rec: Recipe) => {
    if (simulatedPricing[rec.id]) {
      return simulatedPricing[rec.id];
    }
    return {
      pricingMode: rec.pricingMode || 'margin',
      targetMargin: rec.targetMargin || 45,
      marginType: rec.marginType || 'sales',
      manualPrice: rec.savedFinalPrice || 200,
    };
  };

  const handleUpdateSimulatedPricing = (
    recipeId: string,
    updates: Partial<{
      pricingMode: 'margin' | 'manual';
      targetMargin: number;
      marginType: 'sales' | 'markup';
      manualPrice: number;
    }>
  ) => {
    setSimulatedPricing((prev) => {
      const rec = recipes.find((r) => r.id === recipeId);
      const current = prev[recipeId] || {
        pricingMode: rec?.pricingMode || 'margin',
        targetMargin: rec?.targetMargin || 45,
        marginType: rec?.marginType || 'sales',
        manualPrice: rec?.savedFinalPrice || 200,
      };
      return {
        ...prev,
        [recipeId]: { ...current, ...updates },
      };
    });
  };

  const handleSaveFinalPrice = (recipeId: string, finalPriceToSave: number) => {
    const roundedPrice = Number(finalPriceToSave.toFixed(2));
    const sim = simulatedPricing[recipeId];

    setRecipes((prev) => {
      const updated = prev.map((r) => {
        if (r.id === recipeId) {
          return {
            ...r,
            savedFinalPrice: roundedPrice,
            pricingMode: sim?.pricingMode || r.pricingMode,
            targetMargin: sim?.targetMargin || r.targetMargin,
            marginType: sim?.marginType || r.marginType,
            manualPrice: roundedPrice,
          };
        }
        return r;
      });
      return updated;
    });

    const recName = recipes.find((r) => r.id === recipeId)?.name || 'Receta';
    showToast(`✓ ¡Precio oficial de ${formatCurrency(roundedPrice, currency)} guardado para "${recName}"!`);
  };

  // ==========================================
  // RESTABLECIMIENTO A DATOS DIDÁCTICOS
  // ==========================================

  const handleResetToDemoData = () => {
    setPurchases(INITIAL_PURCHASES);
    setRecipes(INITIAL_RECIPES);
    setExpenses(INITIAL_EXPENSES);
    setMonthlyProduction(120);
    setSales(INITIAL_SALES);
    setCurrency(DEFAULT_CURRENCY);
    setMinStockMap({});
    setSimulatedPricing({});
    localStorage.setItem('balanza_purchases', JSON.stringify(INITIAL_PURCHASES));
    localStorage.setItem('balanza_recipes', JSON.stringify(INITIAL_RECIPES));
    localStorage.setItem('balanza_expenses', JSON.stringify(INITIAL_EXPENSES));
    localStorage.setItem('balanza_production', '120');
    localStorage.setItem('balanza_sales', JSON.stringify(INITIAL_SALES));
    localStorage.setItem('balanza_currency', DEFAULT_CURRENCY);
    localStorage.removeItem('balanza_min_stock');
    showToast('Datos de demostración restablecidos con éxito.');
  };

  const filteredRecipes = useMemo(() => {
    return recipes.filter((rec) => {
      const matchesSearch =
        rec.name.toLowerCase().includes(recipeSearch.toLowerCase()) ||
        rec.ingredients.some((ing) => ing.inventoryName.toLowerCase().includes(recipeSearch.toLowerCase()));
      const matchesCategory = recipeCategoryFilter === 'Todas' || rec.category === recipeCategoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [recipes, recipeSearch, recipeCategoryFilter]);

  const categories = [
    'Todas',
    'Tortas y Pasteles',
    'Galletas y Macarons',
    'Brownies y Cuadrados',
    'Tartas y Pays',
    'Cupcakes y Muffins',
    'Postres al Vaso',
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#26211C] flex flex-col font-sans selection:bg-[#F3E8DF] selection:text-[#9F1239]">
      {/* Toast Notificación */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#26211C] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-[#423932] transition-all">
          <Sparkles className="w-4 h-4 text-[#F59E0B]" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* ==================================================== */}
      {/* HEADER SUPERIOR: REBRANDING BALANZA & SELECTOR DIVISA*/}
      {/* ==================================================== */}
      <header className="bg-white border-b border-[#E8DFD5] sticky top-0 z-40 px-3 sm:px-8 py-2.5 sm:py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-4">
          <div className="flex items-center justify-between md:contents">
            {/* Zona 1: Marca Balanza */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 md:order-1">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#8B4513] text-white flex items-center justify-center shadow-xs">
                <Scale className="w-4 h-4 sm:w-5 sm:h-5 text-[#FAF7F2]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="text-base sm:text-xl font-bold tracking-tight text-[#1F1915] font-display">
                    Balanza
                  </h1>
                  <span className="text-[10px] sm:text-[11px] font-semibold text-[#8B4513] bg-[#F7F2EC] px-1.5 sm:px-2 py-0.5 rounded-md border border-[#EADBCE]">
                    Repostería Financiera
                  </span>
                </div>
                <p className="text-xs text-[#7A6F66] hidden sm:block">
                  Inventario relacional, costeo exacto y pricing estratégico
                </p>
              </div>
            </div>

            {/* Zona 3: Selector Global de Divisas y Datos Demo */}
            <div className="flex items-center gap-2 shrink-0 md:order-3">
              <div className="flex items-center bg-[#F7F3EE] rounded-xl border border-[#E5DDD2] px-2.5 py-1 text-xs shadow-2xs hover:border-[#8B4513]/40 transition-colors">
                <Globe className="w-3.5 h-3.5 text-[#8B4513] mr-1.5 shrink-0" />
                <label htmlFor="currency-select" className="text-[#7A6F66] mr-1 hidden sm:inline text-xs font-medium cursor-pointer">
                  Moneda:
                </label>
                <select
                  id="currency-select"
                  value={currency}
                  onChange={(e) => {
                    const newCurr = e.target.value;
                    setCurrency(newCurr);
                    showToast(`Divisa cambiada a ${newCurr}`);
                  }}
                  className="bg-transparent font-bold text-[#8B4513] outline-hidden text-xs sm:text-sm cursor-pointer pr-1 py-0.5"
                  title="Seleccionar divisa global"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-white text-[#1F1915]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleResetToDemoData}
                title="Restablecer datos de ejemplo de repostería"
                className="p-1.5 sm:p-2 text-[#7A6F66] hover:text-[#8B4513] hover:bg-[#F3EDE6] rounded-xl transition-colors border border-transparent hover:border-[#E5DDD2] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Zona 2: NAVEGACIÓN UX (5 PESTAÑAS) */}
          <nav className="flex items-center bg-[#F3EDE6] p-1 rounded-xl border border-[#E5DDD2] overflow-x-auto flex-nowrap whitespace-nowrap snap-x max-w-full w-full md:w-auto scrollbar-hide md:order-2">
            {/* 1. Dashboard & Ventas */}
            <button
              onClick={() => setActiveTab('dashboard-sales')}
              className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 snap-start transition-all cursor-pointer ${
                activeTab === 'dashboard-sales'
                  ? 'bg-white text-[#8B4513] shadow-xs font-semibold'
                  : 'text-[#6B5E53] hover:text-[#1F1915]'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Dashboard & Ventas</span>
            </button>

            {/* 2. Inventario & Compras */}
            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 snap-start transition-all cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-white text-[#8B4513] shadow-xs font-semibold'
                  : 'text-[#6B5E53] hover:text-[#1F1915]'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Inventario & Compras</span>
            </button>

            {/* 3. Recetas */}
            <button
              onClick={() => setActiveTab('recipes')}
              className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 snap-start transition-all cursor-pointer ${
                activeTab === 'recipes'
                  ? 'bg-white text-[#8B4513] shadow-xs font-semibold'
                  : 'text-[#6B5E53] hover:text-[#1F1915]'
              }`}
            >
              <ChefHat className="w-4 h-4" />
              <span>Recetas</span>
            </button>

            {/* 4. Costos Operativos */}
            <button
              onClick={() => setActiveTab('overhead')}
              className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 snap-start transition-all cursor-pointer ${
                activeTab === 'overhead'
                  ? 'bg-white text-[#8B4513] shadow-xs font-semibold'
                  : 'text-[#6B5E53] hover:text-[#1F1915]'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Costos Operativos</span>
            </button>

            {/* 5. Precios y Márgenes */}
            <button
              onClick={() => setActiveTab('pricing')}
              className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 snap-start transition-all cursor-pointer ${
                activeTab === 'pricing'
                  ? 'bg-white text-[#8B4513] shadow-xs font-semibold'
                  : 'text-[#6B5E53] hover:text-[#1F1915]'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>Precios y Márgenes</span>
            </button>
          </nav>
        </div>
      </header>

      {/* ==================================================== */}
      {/* CUERPO PRINCIPAL                                     */}
      {/* ==================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-8">
        {/* ==================================================== */}
        {/* PESTAÑA 1: DASHBOARD & VENTAS                        */}
        {/* ==================================================== */}
        {activeTab === 'dashboard-sales' && (
          <div className="space-y-8">
            {/* Cabecera con Selector de Mes y Año */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-bold text-[#1F1915] font-display flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-[#8B4513]" />
                    Dashboard Financiero & Registro de Ventas
                  </h2>
                  <span className="text-xs font-bold text-[#8B4513] bg-[#F7F2EC] px-2.5 py-0.5 rounded-full border border-[#EADBCE]">
                    {formatMonthLabel(dashboardMonth)}
                  </span>
                </div>
                <p className="text-sm text-[#70645A] mt-1">
                  Métricas de ingresos, costos absorbidos, utilidad neta y control directo de ventas del taller.
                </p>
              </div>

              {/* Selector de Mes para el Dashboard */}
              <div className="flex items-center gap-2 bg-[#FAF8F5] p-1.5 rounded-xl border border-[#E5DDD2] shrink-0">
                <Calendar className="w-4 h-4 text-[#8B4513] ml-1.5 shrink-0" />
                <span className="text-xs font-medium text-[#7A6F66] hidden sm:inline">Analizar Mes:</span>
                <select
                  value={dashboardMonth}
                  onChange={(e) => handleDashboardMonthChange(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-bold text-[#1F1915] outline-hidden cursor-pointer pr-2 py-0.5"
                >
                  {availableMonths.map((ym) => (
                    <option key={ym} value={ym}>
                      {formatMonthLabel(ym)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 5 TARJETAS DE MÉTRICAS FINANCIERAS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Tarjeta 1: Ingresos Totales */}
              <div className={`bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs transition-all duration-400 ${
                isAnimatingMonth ? 'ring-2 ring-[#8B4513]/20 bg-[#FAF7F2]/50' : ''
              }`}>
                <div className="flex items-center justify-between text-xs text-[#7A6F66] mb-1">
                  <span className="font-semibold uppercase tracking-wider">Ingresos Totales</span>
                  <div className="w-7 h-7 rounded-lg bg-[#FAF5EE] text-[#8B4513] flex items-center justify-center">
                    <DollarSign className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-black text-[#1F1915] tabular-nums mt-1">
                  <AnimatedNumber
                    value={dashboardFinancialMetrics.totalRevenue}
                    formatFn={(v) => formatCurrency(v, currency)}
                    isAnimating={isAnimatingMonth}
                  />
                </div>
                <span className="text-[11px] text-[#70645A] mt-1 block">
                  {dashboardFinancialMetrics.totalUnits} postres en {formatMonthLabel(dashboardMonth)}
                </span>
              </div>

              {/* Tarjeta 2: Costos Acumulados */}
              <div className={`bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs transition-all duration-400 ${
                isAnimatingMonth ? 'ring-2 ring-[#8B4513]/20 bg-[#FAF7F2]/50' : ''
              }`}>
                <div className="flex items-center justify-between text-xs text-[#7A6F66] mb-1">
                  <span className="font-semibold uppercase tracking-wider">Costos Acumulados</span>
                  <div className="w-7 h-7 rounded-lg bg-[#FAF5EE] text-[#8B4513] flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-black text-[#8B4513] tabular-nums mt-1">
                  <AnimatedNumber
                    value={dashboardFinancialMetrics.totalCost}
                    formatFn={(v) => formatCurrency(v, currency)}
                    isAnimating={isAnimatingMonth}
                  />
                </div>
                <span className="text-[11px] text-[#70645A] mt-1 block">
                  Materia prima + cuota operativa
                </span>
              </div>

              {/* Tarjeta 3: Utilidad Bruta */}
              <div className={`bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs transition-all duration-400 ${
                isAnimatingMonth ? 'ring-2 ring-[#8B4513]/20 bg-[#FAF7F2]/50' : ''
              }`}>
                <div className="flex items-center justify-between text-xs text-[#7A6F66] mb-1">
                  <span className="font-semibold uppercase tracking-wider">Utilidad Bruta</span>
                  <div className="w-7 h-7 rounded-lg bg-[#FAF5EE] text-[#8B4513] flex items-center justify-center">
                    <Calculator className="w-4 h-4" />
                  </div>
                </div>
                <div className={`text-2xl font-black tabular-nums mt-1 ${
                  dashboardFinancialMetrics.totalGrossProfit >= 0 ? 'text-[#8B4513]' : 'text-[#DC2626]'
                }`}>
                  <AnimatedNumber
                    value={dashboardFinancialMetrics.totalGrossProfit}
                    formatFn={(v) => formatCurrency(v, currency)}
                    isAnimating={isAnimatingMonth}
                  />
                </div>
                <span className="text-[11px] text-[#70645A] mt-1 block">
                  Ingresos menos insumos
                </span>
              </div>

              {/* Tarjeta 4: Utilidad Neta Total */}
              <div className={`bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs transition-all duration-400 ${
                isAnimatingMonth ? 'ring-2 ring-[#8B4513]/20 bg-[#FAF7F2]/50' : ''
              }`}>
                <div className="flex items-center justify-between text-xs text-[#7A6F66] mb-1">
                  <span className="font-semibold uppercase tracking-wider">Utilidad Neta</span>
                  <div className="w-7 h-7 rounded-lg bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <div className={`text-2xl font-black tabular-nums mt-1 ${
                  dashboardFinancialMetrics.totalNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                }`}>
                  <AnimatedNumber
                    value={dashboardFinancialMetrics.totalNetProfit}
                    formatFn={(v) => formatCurrency(v, currency)}
                    isAnimating={isAnimatingMonth}
                  />
                </div>
                <span className="text-[11px] text-[#70645A] mt-1 block">
                  Ganancia líquida final
                </span>
              </div>

              {/* Tarjeta 5: Margen Neto Global */}
              <div className={`bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs transition-all duration-400 ${
                isAnimatingMonth ? 'ring-2 ring-[#8B4513]/20 bg-[#FAF7F2]/50' : ''
              }`}>
                <div className="flex items-center justify-between text-xs text-[#7A6F66] mb-1">
                  <span className="font-semibold uppercase tracking-wider">Margen Neto Global</span>
                  <div className="w-7 h-7 rounded-lg bg-[#FAF5EE] text-[#8B4513] flex items-center justify-center">
                    <Percent className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-black text-[#1F1915] tabular-nums mt-1">
                  <AnimatedNumber
                    value={dashboardFinancialMetrics.overallMargin}
                    formatFn={(v) => formatPercent(v)}
                    isAnimating={isAnimatingMonth}
                  />
                </div>
                <span className="text-[11px] text-[#70645A] mt-1 block">
                  Retorno neto sobre ventas
                </span>
              </div>
            </div>

            {/* GRÁFICO DONUT Y PARTICIPACIÓN DE VENTAS */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#F0E9DF] gap-2 mb-6">
                <div>
                  <h3 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-[#8B4513]" />
                    Distribución de Ingresos por Producto ({formatMonthLabel(dashboardMonth)})
                  </h3>
                  <p className="text-xs text-[#7A6F66]">
                    Participación porcentual de los postres más vendidos respecto al total facturado.
                  </p>
                </div>
              </div>

              {donutChartData.length === 0 ? (
                <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E5DDD2]">
                  <p className="text-xs text-[#7A6F66]">
                    No se registran ventas para {formatMonthLabel(dashboardMonth)}. Registra una venta abajo para ver la analítica.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Gráfico Donut SVG */}
                  <div className="lg:col-span-5 flex flex-col items-center justify-center">
                    <div className="relative w-48 h-48 sm:w-56 sm:h-56">
                      <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
                        <circle cx="100" cy="100" r="75" fill="none" stroke="#F3EDE6" strokeWidth="26" />
                        {donutChartData.map((slice, idx) => (
                          <circle
                            key={slice.id}
                            cx="100"
                            cy="100"
                            r="75"
                            fill="none"
                            stroke={slice.color}
                            strokeWidth={hoveredSliceIdx === idx ? '30' : '26'}
                            strokeDasharray={slice.strokeDasharray}
                            strokeDashoffset={slice.strokeDashoffset}
                            strokeLinecap="round"
                            className="transition-all duration-300 cursor-pointer"
                            onMouseEnter={() => setHoveredSliceIdx(idx)}
                            onMouseLeave={() => setHoveredSliceIdx(null)}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-4">
                        <span className="text-[11px] font-semibold text-[#7A6F66]">Total Facturado</span>
                        <span className="text-base sm:text-lg font-black text-[#1F1915] tabular-nums">
                          {formatCurrency(dashboardFinancialMetrics.totalRevenue, currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Leyenda */}
                  <div className="lg:col-span-7 space-y-2.5">
                    {donutChartData.map((slice, idx) => (
                      <div
                        key={slice.id}
                        onMouseEnter={() => setHoveredSliceIdx(idx)}
                        onMouseLeave={() => setHoveredSliceIdx(null)}
                        className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                          hoveredSliceIdx === idx ? 'bg-[#FAF6F0] border-[#8B4513]' : 'bg-white border-[#E8DFD5]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                          <span className="text-xs sm:text-sm font-bold text-[#1F1915] truncate">
                            {slice.name}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs sm:text-sm font-black text-[#1F1915] tabular-nums block">
                            {formatCurrency(slice.revenue, currency)}
                          </span>
                          <span className="text-[11px] text-[#8B4513] font-bold tabular-nums">
                            {slice.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* REGISTRAR NUEVA VENTA */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs">
              <div className="pb-4 border-b border-[#F0E9DF] mb-6">
                <h3 className="text-lg font-bold text-[#1F1915] font-display flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-[#8B4513]" />
                  Registrar Nueva Venta de Repostería
                </h3>
                <p className="text-xs text-[#7A6F66] mt-0.5">
                  El precio de venta se auto-completa con el Precio Oficial Guardado de la receta.
                </p>
              </div>

              {saleSuccessMessage && (
                <div className="mb-6 p-4 bg-[#F0FDF4] border border-[#DCFCE7] rounded-xl text-xs sm:text-sm text-[#15803D] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16A34A]" />
                  <span>{saleSuccessMessage}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSale} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* 1. Receta */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Producto / Receta Vendida
                    </label>
                    <select
                      value={selectedRecipeForSale}
                      onChange={(e) => handleSelectRecipeForSale(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    >
                      <option value="">-- Selecciona el postre vendido --</option>
                      {recipes.map((r) => {
                        const official = getRecipeOfficialPrice(r);
                        return (
                          <option key={r.id} value={r.id}>
                            {r.name} (Oficial: {formatCurrency(official, currency)})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* 2. Cantidad */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Cantidad Vendida
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={saleQuantity}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSaleQuantity(val === '' ? '' : parseInt(val, 10));
                      }}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl tabular-nums font-bold focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>

                  {/* 3. Precio Unitario */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Precio Unitario Acordado ({currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.1"
                      required
                      value={customSalePrice}
                      onChange={(e) => setCustomSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl tabular-nums font-bold text-[#8B4513] focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>

                  {/* 4. Fecha */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Fecha de Entrega
                    </label>
                    <input
                      type="date"
                      required
                      value={saleDate}
                      onChange={(e) => setSaleDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
                  <input
                    type="text"
                    placeholder="Nota del cliente (ej. Cumpleaños familia Pérez, sin nueces)..."
                    value={saleCustomerNote}
                    onChange={(e) => setSaleCustomerNote(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                  />

                  <button
                    type="submit"
                    className="px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#8B4513] hover:bg-[#72380F] rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Registrar Venta
                  </button>
                </div>
              </form>
            </div>

            {/* TABLA DE HISTORIAL DE VENTAS */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#F0E9DF]">
                <div>
                  <h3 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-[#8B4513]" />
                    Historial Contable de Ventas ({filteredSalesMetrics.filteredSales.length})
                  </h3>
                  <p className="text-xs text-[#7A6F66]">
                    Detalle de productos vendidos, costos absorbidos y utilidad neta obtenida.
                  </p>
                </div>

                {/* Filtros de Historial y Exportación CSV */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-[#F3EDE6] p-1 rounded-xl border border-[#E5DDD2]">
                    <button
                      type="button"
                      onClick={() => setSalesFilterPeriod('all')}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        salesFilterPeriod === 'all' ? 'bg-white text-[#8B4513] shadow-xs' : 'text-[#6B5E53]'
                      }`}
                    >
                      Todas
                    </button>
                    <button
                      type="button"
                      onClick={() => setSalesFilterPeriod('month')}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        salesFilterPeriod === 'month' ? 'bg-white text-[#8B4513] shadow-xs' : 'text-[#6B5E53]'
                      }`}
                    >
                      Este Mes
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportSalesCSV}
                    className="px-3 py-1.5 text-xs font-semibold text-[#8B4513] bg-[#FAF5EE] hover:bg-[#F3EDE6] rounded-xl border border-[#EADBCE] transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar CSV
                  </button>
                </div>
              </div>

              {/* Tabla de Ventas */}
              {filteredSalesMetrics.filteredSales.length === 0 ? (
                <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E5DDD2]">
                  <p className="text-xs text-[#7A6F66]">No hay ventas registradas para el filtro seleccionado.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#E8DFD5] text-[#7A6F66] text-xs uppercase font-semibold">
                        <th className="py-2.5 px-3">Fecha</th>
                        <th className="py-2.5 px-3">Producto</th>
                        <th className="py-2.5 px-3 text-right">Cant.</th>
                        <th className="py-2.5 px-3 text-right">Precio Unit.</th>
                        <th className="py-2.5 px-3 text-right">Ingreso Total</th>
                        <th className="py-2.5 px-3 text-right">Costo Total</th>
                        <th className="py-2.5 px-3 text-right">Utilidad Neta</th>
                        <th className="py-2.5 px-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E9DF]">
                      {filteredSalesMetrics.filteredSales.map((s) => (
                        <tr key={s.id} className="hover:bg-[#FAF8F5] transition-colors">
                          <td className="py-3 px-3 text-[#7A6F66] tabular-nums whitespace-nowrap">{s.date}</td>
                          <td className="py-3 px-3 font-semibold text-[#1F1915]">
                            {s.recipeName}
                            {s.customerNote && (
                              <span className="block text-[11px] text-[#8A7C70] font-normal italic">
                                "{s.customerNote}"
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-bold">{s.quantity} u.</td>
                          <td className="py-3 px-3 text-right tabular-nums">{formatCurrency(s.unitPrice, currency)}</td>
                          <td className="py-3 px-3 text-right tabular-nums font-bold text-[#1F1915]">
                            {formatCurrency(s.totalRevenue, currency)}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-[#8B4513]">
                            {formatCurrency(s.totalCost, currency)}
                          </td>
                          <td className={`py-3 px-3 text-right tabular-nums font-black ${
                            s.netProfit >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                          }`}>
                            {formatCurrency(s.netProfit, currency)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() => handleDeleteSale(s.id)}
                              className="p-1 text-[#A89D91] hover:text-[#9F1239] transition-colors cursor-pointer"
                              title="Eliminar venta del historial"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* PESTAÑA 2: INVENTARIO & COMPRAS                      */}
        {/* ==================================================== */}
        {activeTab === 'inventory' && (
          <div className="space-y-8">
            {/* Banner Pedagógico de la Nueva Arquitectura */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#1F1915] font-display flex items-center gap-2">
                  <Package className="w-6 h-6 text-[#8B4513]" />
                  Inventario & Compras de Materia Prima
                </h2>
                <p className="text-sm text-[#70645A] mt-1 max-w-2xl">
                  Registra tus compras reales de insumos. Balanza calcula automáticamente el <strong>Costo Unitario Promedio</strong> por gramo, mililitro o unidad, sirviendo como la única fuente de la verdad para costear tus recetas.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="bg-[#FAF6F0] border border-[#E7DECE] px-4 py-2.5 rounded-xl text-right">
                  <span className="text-xs text-[#7A6F66] block">Insumos Registrados</span>
                  <span className="text-base font-bold text-[#8B4513] tabular-nums">
                    {consolidatedInventory.length} ítems en catálogo
                  </span>
                </div>
              </div>
            </div>

            {/* INGRESO DE COMPRAS (Sin prefijo "Sección A:") */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs">
              <div className="pb-4 border-b border-[#F0E9DF] mb-6">
                <h3 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#8B4513]" />
                  Registrar Nueva Compra al Inventario
                </h3>
                <p className="text-xs text-[#7A6F66] mt-0.5">
                  Ingresa cuánto compraste y cuánto pagaste en total para recalcular el promedio ponderado.
                </p>
              </div>

              <form onSubmit={handleAddPurchase} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* 1. Fecha */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Fecha de Compra
                    </label>
                    <input
                      type="date"
                      required
                      value={purchaseForm.date}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, date: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>

                  {/* 2. Nombre del Insumo */}
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Nombre del Insumo (ej. Harina de trigo)
                    </label>
                    <input
                      type="text"
                      list="existing-ingredients-list"
                      placeholder="Ej. Harina de trigo especial, Mantequilla pura..."
                      required
                      value={purchaseForm.ingredientName}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, ingredientName: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                    <datalist id="existing-ingredients-list">
                      {availableInventoryNames.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  </div>

                  {/* 3. Unidad */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Unidad de Medida
                    </label>
                    <select
                      value={purchaseForm.unit}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, unit: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    >
                      <option value="g">Gramos (g)</option>
                      <option value="ml">Mililitros (ml)</option>
                      <option value="unid">Unidades (unid)</option>
                      <option value="kg">Kilos (auto 1000g)</option>
                      <option value="L">Litros (auto 1000ml)</option>
                    </select>
                  </div>

                  {/* 4. Cantidad Comprada Total */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Cantidad Total ({purchaseForm.unit})
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      required
                      placeholder="ej. 5000"
                      value={purchaseForm.quantityBought}
                      onChange={(e) =>
                        setPurchaseForm({
                          ...purchaseForm,
                          quantityBought: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl tabular-nums font-bold focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  {/* 5. Precio Total Pagado */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Precio Total Pagado ({currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="0.00"
                      value={purchaseForm.totalCostPaid}
                      onChange={(e) =>
                        setPurchaseForm({
                          ...purchaseForm,
                          totalCostPaid: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl tabular-nums font-bold text-[#8B4513] focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>

                  {/* 6. Notas del proveedor */}
                  <div className="sm:col-span-2 flex items-end gap-3">
                    <input
                      type="text"
                      placeholder="Notas del proveedor (ej. Mercado mayorista, marca Flecha)..."
                      value={purchaseForm.notes}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, notes: e.target.value })}
                      className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />

                    <button
                      type="submit"
                      className="px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#8B4513] hover:bg-[#72380F] rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      Registrar Compra
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* INVENTARIO ACTUAL (Antes Sección B: Stock Consolidado y Costo Promedio) */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#F0E9DF]">
                <div>
                  <h3 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                    <Package className="w-5 h-5 text-[#8B4513]" />
                    Inventario Actual
                  </h3>
                  <p className="text-xs text-[#7A6F66]">
                    Supervisión de stock en tiempo real, alertas automáticas de reposición y costeo promedio unitario.
                  </p>
                </div>

                {/* Acciones Superiores: Búsqueda y Botón Copiar Pedido */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-60">
                    <Search className="w-4 h-4 text-[#8A7C70] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Buscar insumo..."
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>

                  {/* Botón Copiar Pedido para WhatsApp */}
                  <button
                    type="button"
                    onClick={handleCopyOrder}
                    className="px-3.5 py-1.5 text-xs font-semibold text-[#8B4513] bg-[#FAF5EE] hover:bg-[#F3EDE6] rounded-xl border border-[#EADBCE] transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs hover:border-[#8B4513]/40"
                    title="Copiar lista de compras urgentes para WhatsApp"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#8B4513]" />
                    <span>Copiar Pedido</span>
                  </button>
                </div>
              </div>

              {consolidatedInventory.length === 0 ? (
                <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E5DDD2]">
                  <p className="text-xs text-[#7A6F66]">No hay insumos en el inventario. Registra compras arriba para comenzar.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#E8DFD5] text-[#7A6F66] text-xs uppercase font-semibold">
                        <th className="py-2.5 px-3">Nombre del Insumo</th>
                        <th className="py-2.5 px-3">Unidad</th>
                        <th className="py-2.5 px-3 text-right">Compras</th>
                        <th className="py-2.5 px-3 text-right">Total Comprado</th>
                        <th className="py-2.5 px-3 text-right">Stock Disponible</th>
                        <th className="py-2.5 px-3 text-right">Stock Mínimo</th>
                        <th className="py-2.5 px-3 text-center">Estado</th>
                        <th className="py-2.5 px-3 text-center w-12">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E9DF]">
                      {consolidatedInventory
                        .filter((item) => item.name.toLowerCase().includes(inventorySearch.toLowerCase()))
                        .map((item) => {
                          const minStock = getMinStock(item.name, item.unit);
                          const status = getStockStatus(item.currentStock, minStock);

                          return (
                            <tr key={item.name} className="hover:bg-[#FAF8F5] transition-colors">
                              {/* Nombre del Insumo con Costo Promedio debajo */}
                              <td className="py-3 px-3">
                                <span className="font-semibold text-[#1F1915] block">{item.name}</span>
                                <span className="text-[11px] text-[#8B4513] font-medium block mt-0.5">
                                  Costo Prom.: {currency} {item.averageUnitCost < 0.01 ? item.averageUnitCost.toFixed(4) : item.averageUnitCost.toFixed(3)} / {item.unit}
                                </span>
                              </td>

                              <td className="py-3 px-3 text-[#7A6F66]">{item.unit}</td>
                              <td className="py-3 px-3 text-right tabular-nums text-[#7A6F66]">{item.purchaseCount} reg.</td>
                              <td className="py-3 px-3 text-right tabular-nums font-medium">
                                {item.totalQuantityBought.toLocaleString()} {item.unit}
                              </td>

                              {/* Stock Disponible */}
                              <td className="py-3 px-3 text-right tabular-nums font-bold">
                                <span className={item.currentStock <= 0 ? 'text-red-600' : 'text-[#1F1915]'}>
                                  {item.currentStock.toLocaleString()} {item.unit}
                                </span>
                              </td>

                              {/* Input de Stock Mínimo Dinámico */}
                              <td className="py-3 px-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={minStock}
                                    onChange={(e) => handleUpdateMinStock(item.name, Number(e.target.value) || 0)}
                                    className="w-20 px-2 py-1 text-right text-xs bg-white border border-[#E5DDD2] rounded-lg tabular-nums font-medium focus:outline-hidden focus:border-[#8B4513]"
                                    title="Definir stock mínimo para cálculo de alertas"
                                  />
                                  <span className="text-[11px] text-[#8A7C70]">{item.unit}</span>
                                </div>
                              </td>

                              {/* Nueva Columna: Estado (Semáforo Dinámico) */}
                              <td className="py-3 px-3 text-center">
                                {status === 'critical' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                                    Crítico
                                  </span>
                                )}
                                {status === 'alert' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                    Alerta
                                  </span>
                                )}
                                {status === 'stable' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    Estable
                                  </span>
                                )}
                              </td>

                              {/* Botón de Eliminar Insumo del Inventario */}
                              <td className="py-3 px-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteConsolidatedIngredient(item.name)}
                                  className="p-1.5 text-[#A89D91] hover:text-[#9F1239] hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                  title={`Eliminar insumo "${item.name}" del inventario`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* HISTORIAL DETALLADO DE COMPRAS INDIVIDUALES CON FILTRO POR FECHA */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="pb-3 border-b border-[#F0E9DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#8B4513]" />
                    Historial de Entradas de Compra ({filteredPurchases.length})
                  </h3>
                  <p className="text-xs text-[#7A6F66]">
                    Registro cronológico de compras realizadas con la opción de corregir o eliminar entradas.
                  </p>
                </div>

                {/* Filtro por Fecha Específica */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-[#FAF8F5] px-2.5 py-1 border border-[#E5DDD2] rounded-xl text-xs">
                    <Calendar className="w-3.5 h-3.5 text-[#8B4513]" />
                    <span className="text-[#7A6F66] font-medium hidden sm:inline">Filtrar por fecha:</span>
                    <input
                      type="date"
                      value={purchaseDateFilter}
                      onChange={(e) => setPurchaseDateFilter(e.target.value)}
                      className="bg-transparent text-xs font-semibold text-[#1F1915] outline-hidden cursor-pointer"
                      title="Selecciona una fecha para ver compras específicas"
                    />
                  </div>
                  {purchaseDateFilter && (
                    <button
                      type="button"
                      onClick={() => setPurchaseDateFilter('')}
                      className="px-2.5 py-1 text-xs text-[#8B4513] hover:text-[#9F1239] font-medium rounded-lg hover:bg-[#F3EDE6] transition-colors cursor-pointer"
                    >
                      Ver todas
                    </button>
                  )}
                </div>
              </div>

              {filteredPurchases.length === 0 ? (
                <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E5DDD2]">
                  <p className="text-xs text-[#7A6F66]">
                    {purchaseDateFilter
                      ? `No se registraron compras en la fecha seleccionada (${purchaseDateFilter}).`
                      : 'No hay compras registradas en el historial.'}
                  </p>
                  {purchaseDateFilter && (
                    <button
                      type="button"
                      onClick={() => setPurchaseDateFilter('')}
                      className="mt-2 text-xs font-bold text-[#8B4513] underline cursor-pointer"
                    >
                      Limpiar filtro y ver todas las compras
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#E8DFD5] text-[#7A6F66] text-xs uppercase font-semibold">
                        <th className="py-2.5 px-3">Fecha</th>
                        <th className="py-2.5 px-3">Insumo</th>
                        <th className="py-2.5 px-3 text-right">Cantidad</th>
                        <th className="py-2.5 px-3 text-right">Precio Pagado</th>
                        <th className="py-2.5 px-3">Detalle</th>
                        <th className="py-2.5 px-3 text-center">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E9DF]">
                      {filteredPurchases.map((p) => (
                        <tr key={p.id} className="hover:bg-[#FAF8F5] transition-colors">
                          <td className="py-2.5 px-3 text-[#7A6F66] tabular-nums whitespace-nowrap">{p.date}</td>
                          <td className="py-2.5 px-3 font-medium text-[#1F1915]">{p.ingredientName}</td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-bold">
                            {p.quantityBought.toLocaleString()} {p.unit}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#8B4513]">
                            {formatCurrency(p.totalCostPaid, currency)}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[#7A6F66] italic">{p.notes || '-'}</td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              onClick={() => handleDeletePurchase(p.id, p.ingredientName)}
                              className="p-1 text-[#A89D91] hover:text-[#9F1239] transition-colors cursor-pointer"
                              title="Eliminar entrada de compra"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* PESTAÑA 3: RECETAS                                   */}
        {/* ==================================================== */}
        {activeTab === 'recipes' && (
          <div className="space-y-8">
            {/* Banner Informativo */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#1F1915] font-display flex items-center gap-2">
                  <ChefHat className="w-6 h-6 text-[#8B4513]" />
                  Gestor de Recetas & Costeo Relacional
                </h2>
                <p className="text-sm text-[#70645A] mt-1 max-w-2xl">
                  Selecciona ingredientes directamente desde tu inventario. Solo escribe la cantidad usada y el sistema calculará el costo de la receta al vuelo multiplicando por el Costo Unitario Promedio del insumo.
                </p>
              </div>

              <div className="bg-[#FAF6F0] border border-[#E7DECE] px-4 py-2.5 rounded-xl text-right shrink-0">
                <span className="text-xs text-[#7A6F66] block">Costo Operativo Fijo Prorrateado</span>
                <span className="text-base font-bold text-[#8B4513] tabular-nums">
                  {formatCurrency(operationalCostPerUnit, currency)} <span className="text-xs font-normal text-[#8A7C70]">/ unidad</span>
                </span>
              </div>
            </div>

            {/* FORMULARIO: CREAR NUEVA RECETA / EDITAR RECETA */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-[#F0E9DF] mb-6">
                <div>
                  <h3 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                    {editingRecipeId ? <Edit3 className="w-5 h-5 text-[#8B4513]" /> : <Plus className="w-5 h-5 text-[#8B4513]" />}
                    {editingRecipeId ? 'Editar Receta' : 'Crear nueva Receta'}
                  </h3>
                  <p className="text-xs text-[#7A6F66]">
                    Sin columnas redundantes de empaques: relación directa con el Inventario.
                  </p>
                </div>
                {editingRecipeId && (
                  <button
                    onClick={resetRecipeForm}
                    className="px-3 py-1 text-xs font-semibold text-[#8B4513] bg-[#FAF5EE] rounded-lg border border-[#EADBCE] hover:bg-[#F3EDE6] transition-colors"
                  >
                    Cancelar Edición
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveRecipe} className="space-y-6">
                {/* Metadatos Generales */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Nombre de la Receta / Postre *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Tarta de Frutillas con Crema Pastelera"
                      required
                      value={recipeForm.name}
                      onChange={(e) => setRecipeForm({ ...recipeForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Categoría
                    </label>
                    <select
                      value={recipeForm.category}
                      onChange={(e) => setRecipeForm({ ...recipeForm, category: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    >
                      {categories.filter((c) => c !== 'Todas').map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5A4F46] mb-1">
                      Rendimiento / Porciones
                    </label>
                    <input
                      type="text"
                      placeholder="ej. 1 Pastel (12 porciones)"
                      value={recipeForm.portionsLabel}
                      onChange={(e) => setRecipeForm({ ...recipeForm, portionsLabel: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                  </div>
                </div>

                {/* TABLA DE INGREDIENTES RELACIONAL */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-[#1F1915]">Ingredientes de la Receta</h4>
                      <p className="text-xs text-[#7A6F66]">
                        Selecciona el insumo desde tu inventario e indica la cantidad requerida.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddIngredientRow}
                      className="px-3 py-1.5 text-xs font-semibold text-[#8B4513] bg-[#FAF5EE] hover:bg-[#F3EDE6] rounded-xl border border-[#EADBCE] transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Añadir Ingrediente
                    </button>
                  </div>

                  {availableInventoryNames.length === 0 ? (
                    <div className="p-4 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#92400E] flex items-center justify-between">
                      <span>No hay insumos registrados en el Inventario. Registra compras primero en la Pestaña 2.</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('inventory')}
                        className="px-3 py-1 font-bold bg-[#8B4513] text-white rounded-lg hover:bg-[#72380F]"
                      >
                        Ir al Inventario
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-[#E5DDD2] rounded-xl">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-[#FAF8F5] border-b border-[#E5DDD2] text-[#7A6F66] text-xs font-semibold">
                          <tr>
                            <th className="py-2.5 px-3">Insumo del Inventario</th>
                            <th className="py-2.5 px-3 text-right">Costo Unit. Promedio</th>
                            <th className="py-2.5 px-3 text-right">Cantidad Usada</th>
                            <th className="py-2.5 px-3 text-right">Costo Porción</th>
                            <th className="py-2.5 px-3 text-center w-12">Quitar</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0E9DF]">
                          {recipeForm.ingredients.map((ing) => {
                            const invItem = inventoryMap.get(ing.inventoryName.trim().toLowerCase());
                            const avgCost = invItem ? invItem.averageUnitCost : 0;
                            const unit = invItem ? invItem.unit : 'g';
                            const portionCost = (Number(ing.quantityUsed) || 0) * avgCost;

                            return (
                              <tr key={ing.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                                {/* Insumo Select */}
                                <td className="py-2.5 px-3 min-w-[200px]">
                                  <select
                                    value={ing.inventoryName}
                                    onChange={(e) => handleIngredientChange(ing.id, 'inventoryName', e.target.value)}
                                    className="w-full px-2.5 py-1.5 text-xs sm:text-sm bg-white border border-[#E5DDD2] rounded-lg font-medium text-[#1F1915] focus:outline-hidden focus:border-[#8B4513]"
                                  >
                                    {availableInventoryNames.map((name) => (
                                      <option key={name} value={name}>{name}</option>
                                    ))}
                                  </select>
                                </td>

                                {/* Costo Unitario Promedio (Informativo al vuelo) */}
                                <td className="py-2.5 px-3 text-right tabular-nums text-xs text-[#7A6F66]">
                                  {invItem ? (
                                    <span>{currency} {avgCost < 0.01 ? avgCost.toFixed(4) : avgCost.toFixed(3)} / {unit}</span>
                                  ) : (
                                    <span className="text-red-500 font-semibold">Sin stock</span>
                                  )}
                                </td>

                                {/* Cantidad Usada */}
                                <td className="py-2.5 px-3 text-right min-w-[130px]">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <input
                                      type="number"
                                      step="any"
                                      min="0.1"
                                      required
                                      value={ing.quantityUsed || ''}
                                      onChange={(e) => handleIngredientChange(ing.id, 'quantityUsed', e.target.value)}
                                      className="w-24 px-2 py-1 text-right text-xs sm:text-sm bg-white border border-[#E5DDD2] rounded-lg tabular-nums font-bold focus:outline-hidden focus:border-[#8B4513]"
                                    />
                                    <span className="text-xs font-semibold text-[#8A7C70] w-8 text-left">{unit}</span>
                                  </div>
                                </td>

                                {/* Costo Porción Calculado */}
                                <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#8B4513]">
                                  {formatCurrency(portionCost, currency)}
                                </td>

                                {/* Quitar */}
                                <td className="py-2.5 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveIngredientRow(ing.id)}
                                    className="p-1 text-[#A89D91] hover:text-[#9F1239] transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* SUBTOTAL DESTACADO DE COSTO MATERIA PRIMA */}
                  <div className="flex items-center justify-between p-3.5 bg-[#FAF5EE] border border-[#EADBCE] rounded-xl text-xs sm:text-sm">
                    <span className="font-bold text-[#5A4F46] flex items-center gap-2">
                      <Scale className="w-4 h-4 text-[#8B4513]" />
                      Total Costo Materia Prima:
                    </span>
                    <span className="text-base sm:text-lg font-black text-[#8B4513] tabular-nums">
                      {formatCurrency(calcRecipeDirectCost(recipeForm), currency)}
                    </span>
                  </div>
                </div>

                {/* Resumen de Costo de la Receta y Ecuación Final Intacta */}
                <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E5DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-6 text-xs sm:text-sm">
                    <div>
                      <span className="text-[#7A6F66] block text-xs">Costo Materia Prima:</span>
                      <span className="text-base font-bold text-[#1F1915] tabular-nums">
                        {formatCurrency(calcRecipeDirectCost(recipeForm), currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#7A6F66] block text-xs">+ Cuota Operativa:</span>
                      <span className="text-base font-bold text-[#8B4513] tabular-nums">
                        {formatCurrency(operationalCostPerUnit, currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#7A6F66] block text-xs">= Costo Total Producto:</span>
                      <span className="text-base font-black text-[#8B4513] tabular-nums">
                        {formatCurrency(calcRecipeDirectCost(recipeForm) + operationalCostPerUnit, currency)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#8B4513] hover:bg-[#72380F] rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Save className="w-4 h-4" />
                    {editingRecipeId ? 'Guardar Cambios de Receta' : 'Guardar Receta'}
                  </button>
                </div>
              </form>
            </div>

            {/* CATÁLOGO DE RECETAS */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1F1915] font-display flex items-center gap-2">
                    <Cake className="w-5 h-5 text-[#8B4513]" />
                    Catálogo de Recetas Guardadas ({recipes.length})
                  </h3>
                  <p className="text-xs text-[#7A6F66]">
                    Costos de materia prima recalculados automáticamente con el inventario actual.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8A7C70] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Buscar receta o ingrediente..."
                      value={recipeSearch}
                      onChange={(e) => setRecipeSearch(e.target.value)}
                      className="pl-9 pr-3 py-1.5 text-xs bg-white border border-[#E5DDD2] rounded-xl focus:outline-hidden focus:border-[#8B4513] w-full sm:w-56"
                    />
                  </div>

                  <select
                    value={recipeCategoryFilter}
                    onChange={(e) => setRecipeCategoryFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-[#E5DDD2] rounded-xl focus:outline-hidden focus:border-[#8B4513]"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredRecipes.length === 0 ? (
                <div className="bg-white border border-dashed border-[#E5DDD2] rounded-2xl p-12 text-center">
                  <ChefHat className="w-12 h-12 text-[#B8ADA2] mx-auto mb-3" />
                  <h4 className="text-base font-semibold text-[#1F1915]">No se encontraron recetas</h4>
                  <p className="text-xs text-[#7A6F66] mt-1">Crea tu primera receta en el formulario de arriba.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredRecipes.map((rec) => {
                    const directCost = calcRecipeDirectCost(rec);
                    const totalCost = directCost + operationalCostPerUnit;
                    const officialPrice = getRecipeOfficialPrice(rec);

                    return (
                      <div
                        key={rec.id}
                        className="bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs hover:border-[#D5C7B7] transition-all flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs text-[#7A6F66] mb-2">
                            <span className="font-medium text-[#8B4513]">{rec.category}</span>
                            <span>{rec.portionsLabel || `${rec.portions} porción`}</span>
                          </div>

                          <h4 className="text-base font-bold text-[#1F1915] leading-snug">{rec.name}</h4>
                          {rec.notes && <p className="text-xs text-[#8A7C70] mt-1 line-clamp-2 italic">"{rec.notes}"</p>}

                          {/* Desglose de Costos al vuelo */}
                          <div className="mt-4 p-3 bg-[#FAF7F2] rounded-xl border border-[#EBE3D7] space-y-1.5 text-xs">
                            <div className="flex justify-between text-[#70645A]">
                              <span>Materia Prima ({rec.ingredients.length} insumos):</span>
                              <span className="font-semibold tabular-nums text-[#1F1915]">
                                {formatCurrency(directCost, currency)}
                              </span>
                            </div>
                            <div className="flex justify-between text-[#70645A]">
                              <span>Cuota Operativa Prorrateada:</span>
                              <span className="font-semibold tabular-nums text-[#8B4513]">
                                {formatCurrency(operationalCostPerUnit, currency)}
                              </span>
                            </div>
                            <div className="pt-1.5 border-t border-[#E8DFD5] flex justify-between font-bold text-[#1F1915]">
                              <span>Costo Total del Producto:</span>
                              <span className="text-[#8B4513] tabular-nums">{formatCurrency(totalCost, currency)}</span>
                            </div>
                          </div>

                          {/* Insumos */}
                          <div className="mt-3">
                            <span className="text-[11px] font-semibold text-[#8A7C70] uppercase tracking-wider block mb-1">
                              Insumos utilizados:
                            </span>
                            <div className="flex flex-wrap gap-1 text-[11px] text-[#6B5E53]">
                              {rec.ingredients.slice(0, 4).map((ing) => (
                                <span key={ing.id} className="bg-[#F5EFE8] px-2 py-0.5 rounded-md">
                                  {ing.inventoryName} ({ing.quantityUsed})
                                </span>
                              ))}
                              {rec.ingredients.length > 4 && (
                                <span className="text-[#8A7C70] py-0.5 px-1 font-medium">
                                  +{rec.ingredients.length - 4} más
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Barra inferior de acciones */}
                        <div className="mt-5 pt-3.5 border-t border-[#F0E9DF] flex items-center justify-between">
                          <div className="text-xs">
                            <span className="text-[#8A7C70] block text-[10px]">Precio Oficial Guardado:</span>
                            <span className="font-black text-[#1F1915] tabular-nums text-sm">
                              {formatCurrency(officialPrice, currency)}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDuplicateRecipe(rec)}
                              title="Duplicar receta"
                              className="p-1.5 text-[#7A6F66] hover:text-[#8B4513] hover:bg-[#F3EDE6] rounded-lg transition-colors cursor-pointer"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditRecipe(rec)}
                              title="Editar receta"
                              className="p-1.5 text-[#7A6F66] hover:text-[#8B4513] hover:bg-[#F3EDE6] rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRecipe(rec.id, rec.name)}
                              title="Eliminar receta"
                              className="p-1.5 text-[#7A6F66] hover:text-[#9F1239] hover:bg-[#FDF2F4] rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* PESTAÑA 4: COSTOS OPERATIVOS                         */}
        {/* ==================================================== */}
        {activeTab === 'overhead' && (
          <div className="space-y-8">
            {/* Cabecera y Prorrateo */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#1F1915] font-display flex items-center gap-2">
                  <Layers className="w-6 h-6 text-[#8B4513]" />
                  Costos Operativos Fijos y Variables (Overhead)
                </h2>
                <p className="text-sm text-[#70645A] mt-1 max-w-2xl">
                  Registra los gastos mensuales del taller (alquiler, energía, gas, sueldos y empaques) para distribuirlos equitativamente en cada postre vendido.
                </p>
              </div>

              {/* Control de Capacidad Mensual para Prorrateo */}
              <div className="bg-[#FAF8F5] border border-[#E5DDD2] p-3 rounded-xl flex items-center gap-3 shrink-0">
                <div>
                  <span className="text-[11px] font-semibold text-[#7A6F66] block">Producción Mensual Estimada</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={monthlyProduction}
                      onChange={(e) => setMonthlyProduction(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-20 px-2.5 py-1 text-sm font-bold text-center bg-white border border-[#E5DDD2] rounded-lg tabular-nums text-[#8B4513]"
                    />
                    <span className="text-xs text-[#7A6F66]">pedidos / mes</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Tarjetas Resumen de Costos */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs">
                <span className="text-xs font-semibold text-[#7A6F66] uppercase tracking-wider block mb-1">
                  Costos Fijos Mensuales
                </span>
                <span className="text-2xl font-black text-[#1F1915] tabular-nums">
                  {formatCurrency(totalFixedCosts, currency)}
                </span>
                <span className="text-[11px] text-[#70645A] mt-1 block">Alquiler, sueldos, internet</span>
              </div>

              <div className="bg-white border border-[#E8DFD5] rounded-2xl p-5 shadow-xs">
                <span className="text-xs font-semibold text-[#7A6F66] uppercase tracking-wider block mb-1">
                  Costos Variables (Overhead)
                </span>
                <span className="text-2xl font-black text-[#8B4513] tabular-nums">
                  {formatCurrency(totalVariableCosts, currency)}
                </span>
                <span className="text-[11px] text-[#70645A] mt-1 block">Luz, gas, agua, cajas y cintas</span>
              </div>

              <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-2xl p-5 shadow-xs">
                <span className="text-xs font-semibold text-[#8B4513] uppercase tracking-wider block mb-1">
                  Cuota Operativa por Unidad
                </span>
                <span className="text-2xl font-black text-[#8B4513] tabular-nums">
                  {formatCurrency(operationalCostPerUnit, currency)}
                </span>
                <span className="text-[11px] text-[#70645A] mt-1 block">
                  Dividido entre {monthlyProduction} unidades
                </span>
              </div>
            </div>

            {/* Formulario para Añadir Gasto */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#1F1915] font-display mb-4">
                Añadir Nuevo Gasto Operativo
              </h3>
              <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5A4F46] mb-1">Concepto del Gasto</label>
                  <input
                    type="text"
                    placeholder="Ej. Seguro comercial, Mantenimiento horno..."
                    required
                    value={newExpenseName}
                    onChange={(e) => setNewExpenseName(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A4F46] mb-1">Categoría</label>
                  <select
                    value={newExpenseCategory}
                    onChange={(e) => setNewExpenseCategory(e.target.value as 'fixed' | 'variable')}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                  >
                    <option value="fixed">Costo Fijo (Alquiler, sueldos fijos)</option>
                    <option value="variable">Costo Variable / Overhead (Luz, gas, cajas)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A4F46] mb-1">Monto Mensual ({currency})</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="0.00"
                      value={newExpenseAmount}
                      onChange={(e) => setNewExpenseAmount(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl tabular-nums focus:bg-white focus:outline-hidden focus:border-[#8B4513]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#8B4513] hover:bg-[#72380F] rounded-xl transition-colors shrink-0"
                    >
                      Añadir
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Tablas de Costos Fijos y Variables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Costos Fijos */}
              <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-[#F0E9DF]">
                  <div>
                    <h4 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#8B4513]"></span>
                      Costos Fijos Mensuales
                    </h4>
                    <p className="text-xs text-[#7A6F66]">Gastos invariables independientemente del volumen horneado.</p>
                  </div>
                  <span className="text-xs font-semibold text-[#8B4513] bg-[#FAF5EE] px-2 py-0.5 rounded-md">
                    {formatCurrency(totalFixedCosts, currency)}
                  </span>
                </div>

                <div className="space-y-2">
                  {expenses.filter((e) => e.category === 'fixed').map((exp) => (
                    <div key={exp.id} className="flex items-center justify-between p-2.5 bg-[#FAF8F5] rounded-xl border border-[#EBE3D7]">
                      <span className="text-xs sm:text-sm text-[#423932] font-medium pr-2">{exp.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={exp.amount}
                          onChange={(e) => handleUpdateExpenseAmount(exp.id, Number(e.target.value))}
                          className="w-24 px-2 py-1 text-xs text-right bg-white border border-[#E5DDD2] rounded-lg tabular-nums font-semibold focus:outline-hidden focus:border-[#8B4513]"
                        />
                        <button
                          onClick={() => handleDeleteExpense(exp.id, exp.name)}
                          className="p-1 text-[#A89D91] hover:text-[#9F1239] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Costos Variables */}
              <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-[#F0E9DF]">
                  <div>
                    <h4 className="text-base font-bold text-[#1F1915] font-display flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]"></span>
                      Costos Variables & Overhead
                    </h4>
                    <p className="text-xs text-[#7A6F66]">Gastos operativos que escalan con la producción (luz, gas, cajas).</p>
                  </div>
                  <span className="text-xs font-semibold text-[#8B4513] bg-[#FAF5EE] px-2 py-0.5 rounded-md">
                    {formatCurrency(totalVariableCosts, currency)}
                  </span>
                </div>

                <div className="space-y-2">
                  {expenses.filter((e) => e.category === 'variable').map((exp) => (
                    <div key={exp.id} className="flex items-center justify-between p-2.5 bg-[#FAF8F5] rounded-xl border border-[#EBE3D7]">
                      <span className="text-xs sm:text-sm text-[#423932] font-medium pr-2">{exp.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={exp.amount}
                          onChange={(e) => handleUpdateExpenseAmount(exp.id, Number(e.target.value))}
                          className="w-24 px-2 py-1 text-xs text-right bg-white border border-[#E5DDD2] rounded-lg tabular-nums font-semibold focus:outline-hidden focus:border-[#8B4513]"
                        />
                        <button
                          onClick={() => handleDeleteExpense(exp.id, exp.name)}
                          className="p-1 text-[#A89D91] hover:text-[#9F1239] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* PESTAÑA 5: PRECIOS Y MÁRGENES                        */}
        {/* ==================================================== */}
        {activeTab === 'pricing' && (
          <div className="space-y-8">
            {/* Banner Pedagógico de Fijación de Precios */}
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#1F1915] font-display flex items-center gap-2">
                  <Calculator className="w-6 h-6 text-[#8B4513]" />
                  Estrategia de Pricing & Fijación Oficial de Precios
                </h2>
                <p className="text-sm text-[#70645A] mt-1 max-w-2xl">
                  Simula diferentes márgenes sin alterar tus precios oficiales. Solo al hacer clic en <strong>"Guardar Precio de Venta"</strong> se confirmará y guardará el precio que utilizará el registro de ventas.
                </p>
              </div>

              <div className="bg-[#FAF6F0] border border-[#E7DECE] px-4 py-3 rounded-xl text-xs space-y-1 shrink-0">
                <span className="font-bold text-[#8B4513] block">⭐ Regla de Oro Gastronómica:</span>
                <span className="text-[#7A6F66] block">
                  El costo de insumos debe representar el <strong>30% – 35%</strong> del precio final.
                </span>
              </div>
            </div>

            {/* Listado de Tarjetas de Precios */}
            <div className="space-y-6">
              {recipes.map((rec) => {
                const directCost = calcRecipeDirectCost(rec);
                const totalCost = directCost + operationalCostPerUnit;
                const gold = calcGoldStandardPricing(directCost);

                const sim = getSimulatedPricingState(rec);
                const isManual = sim.pricingMode === 'manual';

                const simulatedPrice = isManual
                  ? sim.manualPrice
                  : calcSellingPrice(totalCost, sim.targetMargin, sim.marginType);

                const officialPrice = getRecipeOfficialPrice(rec);
                const officialNetProfit = officialPrice - totalCost;
                const officialMargin = officialPrice > 0 ? (officialNetProfit / officialPrice) * 100 : 0;
                const officialFoodCostPct = officialPrice > 0 ? (directCost / officialPrice) * 100 : 0;

                const simulatedNetProfit = simulatedPrice - totalCost;
                const simulatedMargin = simulatedPrice > 0 ? (simulatedNetProfit / simulatedPrice) * 100 : 0;
                const simulatedFoodCostPct = simulatedPrice > 0 ? (directCost / simulatedPrice) * 100 : 0;

                const hasUnsavedChanges = Math.abs(simulatedPrice - officialPrice) > 0.05;

                return (
                  <div
                    key={rec.id}
                    className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 hover:border-[#D5C7B7] transition-all"
                  >
                    {/* Encabezado del Producto y Precio Oficial Actual */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#F0E9DF] gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#8B4513] bg-[#FAF5EE] px-2.5 py-0.5 rounded-md border border-[#EADBCE]">
                            {rec.category}
                          </span>
                          <span className="text-xs text-[#7A6F66]">
                            {rec.portionsLabel || `${rec.portions} porción`}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-[#1F1915] font-display mt-1">
                          {rec.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-4 bg-[#FAF8F5] p-3 rounded-xl border border-[#E5DDD2] shrink-0">
                        <div>
                          <span className="text-[11px] font-semibold text-[#7A6F66] block">
                            Precio de Venta Oficial (Guardado):
                          </span>
                          <span className="text-xl font-black text-[#1F1915] tabular-nums">
                            {formatCurrency(officialPrice, currency)}
                          </span>
                        </div>
                        <div className="border-l border-[#E5DDD2] pl-3 text-right">
                          <span className="text-[11px] font-semibold text-[#7A6F66] block">
                            Utilidad Neta Oficial:
                          </span>
                          <span className={`text-base font-black tabular-nums ${
                            officialNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                          }`}>
                            {formatCurrency(officialNetProfit, currency)} ({officialMargin.toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Desglose de Costos de la Receta */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#EBE3D7]">
                        <span className="text-[#7A6F66] block">Materia Prima (Inventario):</span>
                        <span className="text-sm font-bold text-[#1F1915] tabular-nums mt-0.5 block">
                          {formatCurrency(directCost, currency)}
                        </span>
                        <span className="text-[10px] text-[#8A7C70] block">
                          Food Cost Oficial: {officialFoodCostPct.toFixed(1)}%
                        </span>
                      </div>

                      <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#EBE3D7]">
                        <span className="text-[#7A6F66] block">Cuota Costo Operativo:</span>
                        <span className="text-sm font-bold text-[#8B4513] tabular-nums mt-0.5 block">
                          {formatCurrency(operationalCostPerUnit, currency)}
                        </span>
                        <span className="text-[10px] text-[#8A7C70] block">Prorrateo mensual</span>
                      </div>

                      <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#EBE3D7]">
                        <span className="text-[#7A6F66] block">Costo Total del Producto:</span>
                        <span className="text-sm font-black text-[#8B4513] tabular-nums mt-0.5 block">
                          {formatCurrency(totalCost, currency)}
                        </span>
                        <span className="text-[10px] text-[#8A7C70] block">Costo base sin margen</span>
                      </div>
                    </div>

                    {/* SIMULADOR DE PRECIO INTERACTIVO */}
                    <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E5DDD2] space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span className="text-xs font-bold text-[#5A4F46] uppercase tracking-wider">
                          Simular Nuevo Precio (No muta el oficial hasta guardar):
                        </span>

                        {/* Toggle Margen vs Precio Manual */}
                        <div className="flex items-center bg-white p-0.5 rounded-lg border border-[#E5DDD2]">
                          <button
                            type="button"
                            onClick={() => handleUpdateSimulatedPricing(rec.id, { pricingMode: 'margin' })}
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                              !isManual ? 'bg-[#8B4513] text-white' : 'text-[#7A6F66]'
                            }`}
                          >
                            Margen Porcentual (%)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSimulatedPricing(rec.id, {
                                pricingMode: 'manual',
                                manualPrice: Number(simulatedPrice.toFixed(2)),
                              })
                            }
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                              isManual ? 'bg-[#8B4513] text-white' : 'text-[#7A6F66]'
                            }`}
                          >
                            Precio Fijo Manual
                          </button>
                        </div>
                      </div>

                      {/* Controles de Simulación */}
                      {!isManual ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                          <div>
                            <span className="text-xs text-[#7A6F66] block mb-1">Base del Cálculo:</span>
                            <div className="flex items-center gap-2">
                              <label className="text-xs flex items-center gap-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`margin-type-${rec.id}`}
                                  checked={sim.marginType === 'sales'}
                                  onChange={() => handleUpdateSimulatedPricing(rec.id, { marginType: 'sales' })}
                                  className="accent-[#8B4513]"
                                />
                                <span>Sobre Venta</span>
                              </label>
                              <label className="text-xs flex items-center gap-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`margin-type-${rec.id}`}
                                  checked={sim.marginType === 'markup'}
                                  onChange={() => handleUpdateSimulatedPricing(rec.id, { marginType: 'markup' })}
                                  className="accent-[#8B4513]"
                                />
                                <span>Sobre Costo (Markup)</span>
                              </label>
                            </div>
                          </div>

                          <div className="sm:col-span-2 flex items-center gap-3">
                            <span className="text-xs text-[#7A6F66]">Margen Deseado:</span>
                            <input
                              type="range"
                              min="10"
                              max="85"
                              value={sim.targetMargin}
                              onChange={(e) =>
                                handleUpdateSimulatedPricing(rec.id, { targetMargin: Number(e.target.value) })
                              }
                              className="flex-1 accent-[#8B4513]"
                            />
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="1"
                                max="95"
                                value={sim.targetMargin}
                                onChange={(e) =>
                                  handleUpdateSimulatedPricing(rec.id, {
                                    targetMargin: Number(e.target.value) || 10,
                                  })
                                }
                                className="w-14 px-2 py-1 text-xs text-center font-bold bg-white border border-[#E5DDD2] rounded-lg tabular-nums"
                              />
                              <span className="text-xs font-bold text-[#8A7C70]">%</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-4">
                          <div>
                            <label className="text-xs text-[#7A6F66] block mb-1">Escribir Precio Propuesto ({currency}):</label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={sim.manualPrice}
                              onChange={(e) =>
                                handleUpdateSimulatedPricing(rec.id, { manualPrice: Number(e.target.value) || 0 })
                              }
                              className="w-36 px-3 py-1.5 text-sm font-bold bg-white border border-[#E5DDD2] rounded-lg tabular-nums text-[#8B4513] focus:outline-hidden focus:border-[#8B4513]"
                            />
                          </div>
                          <span className="text-xs text-[#7A6F66] self-end pb-2">
                            Ajusta libremente según precios de mercado o competencia.
                          </span>
                        </div>
                      )}

                      {/* Comparativa Propuesta vs Botón de Guardar Precio Oficial */}
                      <div className="pt-3 border-t border-[#E5DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 text-xs">
                          <div>
                            <span className="text-[#7A6F66] block text-[11px]">Precio Propuesto Simulado:</span>
                            <span className="text-base font-black text-[#8B4513] tabular-nums">
                              {formatCurrency(simulatedPrice, currency)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#7A6F66] block text-[11px]">Utilidad Propuesta:</span>
                            <span className={`text-sm font-bold tabular-nums ${
                              simulatedNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                            }`}>
                              {formatCurrency(simulatedNetProfit, currency)} ({simulatedMargin.toFixed(1)}%)
                            </span>
                          </div>
                          <div>
                            <span className="text-[#7A6F66] block text-[11px]">Food Cost Propuesto:</span>
                            <span className={`text-xs font-bold tabular-nums ${
                              simulatedFoodCostPct <= 35 && simulatedFoodCostPct >= 28 ? 'text-[#15803D]' : 'text-[#D97706]'
                            }`}>
                              {simulatedFoodCostPct.toFixed(1)}% {simulatedFoodCostPct <= 35 && simulatedFoodCostPct >= 28 ? '✓ Ideal' : ''}
                            </span>
                          </div>
                        </div>

                        {/* BOTÓN EXPLÍCITO DE GUARDADO */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveFinalPrice(rec.id, Number(simulatedPrice.toFixed(2)))
                            }
                            className={`px-5 py-2 text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer ${
                              hasUnsavedChanges
                                ? 'bg-[#8B4513] text-white hover:bg-[#72380F] ring-2 ring-[#8B4513]/30 animate-pulse'
                                : 'bg-[#15803D] text-white hover:bg-[#166534]'
                            }`}
                          >
                            <Save className="w-4 h-4" />
                            <span>Guardar Precio de Venta</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* ==================================================== */}
      {/* FOOTER PROFESIONAL                                   */}
      {/* ==================================================== */}
      <footer className="bg-white border-t border-[#E8DFD5] py-4 px-6 text-center text-xs text-[#7A6F66] mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Balanza · Sistema Financiero y Costeo Especializado para Pastelerías & Reposterías</span>
          <div className="flex items-center gap-4 text-[#8A7C70]">
            <span>Moneda actual: <strong className="text-[#8B4513]">{currency}</strong></span>
            <span>·</span>
            <span>Persistencia relacional activa</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
