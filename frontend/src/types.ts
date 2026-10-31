export type Role = "Admin" | "User";

export type ImageAsset = {
  public_id?: string;
  url: string;
};

export type Address = {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
};

export type Category = {
  _id: string;
  name: string;
  description?: string;
  image?: ImageAsset;
  isActive: boolean;
  productCount?: number;
  createdAt?: string;
};

export type ReviewBreakdown = {
  rating: number;
  count: number;
};

export type ReviewSummary = {
  averageRating: number;
  totalReviews: number;
  breakdown?: ReviewBreakdown[];
};

export type Product = {
  _id: string;
  title: string;
  description: string;
  price: number;
  category?: Category | string;
  brand: string;
  model?: string;
  stock: number;
  images: ImageAsset[];
  features: string[];
  compatibility: string[];
  specifications: Record<string, string>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  reviewSummary?: ReviewSummary;
};

export type Review = {
  _id: string;
  user: {
    _id?: string;
    name: string;
    avatar?: ImageAsset;
  };
  product: string;
  rating: number;
  comment?: string;
  images: ImageAsset[];
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

export type User = {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: Role;
  accountVerified?: boolean;
  avatar?: ImageAsset;
  address?: Partial<Address>;
};

export type CartItem = {
  product: Product;
  productId: string;
  count: number;
  subtotal: number;
};

export type CartSummary = {
  totalQuantity: number;
  totalAmount: number;
};

export type OrderLine = {
  product: {
    title: string;
    price: number;
    image: string;
  };
  productId: string;
  quantity: number;
  price: number;
};

export type Order = {
  _id: string;
  user: string | User;
  products: OrderLine[];
  totalAmount: number;
  status: "Pending" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
  shippingAddress: Address;
  paymentMethod: string;
  paymentStatus: "Pending" | "Paid" | "Failed";
  orderDate: string;
  deliveredAt?: string;
};

export type Notice = {
  id: number;
  type: "success" | "error" | "info";
  message: string;
};
