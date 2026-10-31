import type { Category, Order, Product, User } from "../../types";

export type AdminTab = "overview" | "products" | "categories" | "orders" | "users";

export type DashboardData = {
  stats: {
    totalUsers: number;
    totalProducts: number;
    totalCategories: number;
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
  };
  recentOrders: Order[];
  lowStockProducts: Product[];
  topCategories: Array<{
    categoryId: string;
    name: string;
    totalProducts: number;
  }>;
  salesTrend: Array<{
    label: string;
    orders: number;
    revenue: number;
  }>;
};

export type ProductFormState = {
  id: string;
  title: string;
  description: string;
  price: string;
  category: string;
  brand: string;
  model: string;
  stock: string;
  images: string;
  features: string;
  compatibility: string;
  specifications: string;
  isActive: boolean;
};

export type CategoryFormState = {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
};

export const blankProductForm: ProductFormState = {
  id: "",
  title: "",
  description: "",
  price: "",
  category: "",
  brand: "",
  model: "",
  stock: "",
  images: "",
  features: "",
  compatibility: "",
  specifications: "",
  isActive: true,
};

export const blankCategoryForm: CategoryFormState = {
  id: "",
  name: "",
  description: "",
  imageUrl: "",
  isActive: true,
};

export type ProductListResponse = {
  products: Product[];
};

export type CategoryListResponse = {
  categories: Category[];
};

export type OrderListResponse = {
  orders: Order[];
};

export type UserListResponse = {
  users: User[];
};
