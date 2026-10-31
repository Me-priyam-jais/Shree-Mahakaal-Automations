import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiRequest } from "../api/client";
import type {
  Address,
  CartItem,
  CartSummary,
  Category,
  Notice,
  User,
} from "../types";

type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type LoginPayload = {
  email: string;
  password: string;
};

type UpdatePasswordPayload = {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type AppContextValue = {
  token: string;
  user: User | null;
  categories: Category[];
  cart: CartItem[];
  cartSummary: CartSummary;
  favourites: string[];
  isBootstrapping: boolean;
  notice: Notice | null;
  setNotice: (notice: Notice | null) => void;
  notify: (type: Notice["type"], message: string) => void;
  register: (payload: RegisterPayload) => Promise<string>;
  verifyOtp: (email: string, otp: string) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (
    token: string,
    password: string,
    confirmPassword: string,
  ) => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshFavourites: () => Promise<void>;
  updateProfile: (payload: {
    name: string;
    email: string;
    avatarUrl?: string;
  }) => Promise<void>;
  updateAddress: (payload: Address) => Promise<void>;
  updatePassword: (payload: UpdatePasswordPayload) => Promise<void>;
  addToCart: (productId: string, count?: number) => Promise<void>;
  updateCartItem: (productId: string, count: number) => Promise<void>;
  removeCartItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  addFavourite: (productId: string) => Promise<void>;
  removeFavourite: (productId: string) => Promise<void>;
};

const STORAGE_KEY = "sma_auth_token";
const defaultCartSummary: CartSummary = {
  totalQuantity: 0,
  totalAmount: 0,
};

export const defaultAddress: Address = {
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "India",
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

const normalizeUser = (value: User): User => ({
  ...value,
  _id: value._id || value.id || "",
});

export function AppProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string>(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return window.localStorage.getItem(STORAGE_KEY) || "";
  });
  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary>(defaultCartSummary);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(true);
  const [notice, setNotice] = useState<Notice | null>(null);

  const notify = (type: Notice["type"], message: string) => {
    setNotice({
      id: Date.now(),
      type,
      message,
    });
  };

  const persistToken = (nextToken: string) => {
    window.localStorage.setItem(STORAGE_KEY, nextToken);
    setToken(nextToken);
  };

  const clearSession = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setToken("");
    setUser(null);
    setCart([]);
    setCartSummary(defaultCartSummary);
    setFavourites([]);
  };

  const requireAuth = () => {
    if (!token) {
      throw new Error("Please sign in to continue.");
    }

    return token;
  };

  const refreshCategories = async () => {
    const data = await apiRequest<{ categories: Category[] }>("/categories");
    setCategories(data.categories || []);
  };

  const refreshCart = async (incomingToken?: string) => {
    const activeToken = incomingToken || token;

    if (!activeToken) {
      setCart([]);
      setCartSummary(defaultCartSummary);
      return;
    }

    const data = await apiRequest<{ items: CartItem[]; summary: CartSummary }>(
      "/users/cart",
      {
        token: activeToken,
      },
    );

    setCart(data.items || []);
    setCartSummary(data.summary || defaultCartSummary);
  };

  const refreshFavourites = async (incomingToken?: string) => {
    const activeToken = incomingToken || token;

    if (!activeToken) {
      setFavourites([]);
      return;
    }

    const data = await apiRequest<{ favourites: Array<{ _id: string }> }>(
      "/users/favourites",
      {
        token: activeToken,
      },
    );

    setFavourites((data.favourites || []).map((product) => product._id));
  };

  const refreshProfile = async (incomingToken?: string) => {
    const activeToken = incomingToken || token;

    if (!activeToken) {
      setUser(null);
      return;
    }

    const data = await apiRequest<{ user: User }>("/auth/me", {
      token: activeToken,
    });
    setUser(normalizeUser(data.user));
  };

  const refreshSession = async () => {
    const activeToken = requireAuth();
    await Promise.all([
      refreshProfile(activeToken),
      refreshCart(activeToken),
      refreshFavourites(activeToken),
    ]);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNotice((currentNotice) => {
        if (!currentNotice) {
          return currentNotice;
        }

        return null;
      });
    }, 3500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [notice]);

  useEffect(() => {
    refreshCategories().catch(() => {
      notify("error", "Unable to load categories right now.");
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      if (!token) {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
        return;
      }

      try {
        await Promise.all([
          refreshProfile(token),
          refreshCart(token),
          refreshFavourites(token),
        ]);
      } catch (error) {
        clearSession();
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      }
    };

    bootstrap().catch(() => {
      if (!cancelled) {
        setIsBootstrapping(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const register = async (payload: RegisterPayload) => {
    const data = await apiRequest<{ email: string; message: string }>("/auth/signup", {
      method: "POST",
      body: payload,
    });

    notify("success", data.message || "Verification code sent to your email.");
    return data.email;
  };

  const verifyOtp = async (email: string, otp: string) => {
    const data = await apiRequest<{ message: string }>("/auth/verifyotp", {
      method: "POST",
      body: {
        email,
        otp,
      },
    });

    notify("success", data.message || "Account verified successfully.");
  };

  const resendOtp = async (email: string) => {
    const data = await apiRequest<{ message: string }>("/auth/resendotp", {
      method: "POST",
      body: {
        email,
      },
    });

    notify("success", data.message || "A new code has been sent.");
  };

  const login = async (payload: LoginPayload) => {
    const data = await apiRequest<{
      token: string;
      user: User;
      message: string;
    }>("/auth/signin", {
      method: "POST",
      body: payload,
    });

    persistToken(data.token);
    setUser(normalizeUser(data.user));
    await Promise.all([refreshCart(data.token), refreshFavourites(data.token)]);
    notify("success", data.message || "Logged in successfully.");
  };

  const logout = async () => {
    try {
      if (token) {
        await apiRequest<{ message: string }>("/auth/signout", {
          token,
        });
      }
    } finally {
      clearSession();
      notify("success", "Logged out successfully.");
    }
  };

  const forgotPassword = async (email: string) => {
    const data = await apiRequest<{ message: string }>("/auth/password/forgot", {
      method: "POST",
      body: { email },
    });

    notify("success", data.message || "Password reset details sent.");
  };

  const resetPassword = async (
    resetToken: string,
    password: string,
    confirmPassword: string,
  ) => {
    const data = await apiRequest<{ message: string }>(
      `/auth/password/reset/${resetToken}`,
      {
        method: "PUT",
        body: {
          password,
          confirmPassword,
        },
      },
    );

    notify("success", data.message || "Password reset successfully.");
  };

  const updateProfile = async (payload: {
    name: string;
    email: string;
    avatarUrl?: string;
  }) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ user: User; message: string }>("/users/me", {
      method: "PUT",
      token: activeToken,
      body: {
        name: payload.name,
        email: payload.email,
        avatarUrl: payload.avatarUrl,
      },
    });

    setUser(normalizeUser(data.user));
    notify("success", data.message || "Profile updated successfully.");
  };

  const updateAddress = async (payload: Address) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ address: Address; message: string }>(
      "/users/me/address",
      {
        method: "PUT",
        token: activeToken,
        body: payload,
      },
    );

    setUser((currentUser) =>
      currentUser
        ? {
            ...currentUser,
            address: data.address,
          }
        : currentUser,
    );

    notify("success", data.message || "Address updated successfully.");
  };

  const updatePassword = async (payload: UpdatePasswordPayload) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ message: string }>("/auth/password/update", {
      method: "PUT",
      token: activeToken,
      body: payload,
    });

    notify("success", data.message || "Password updated successfully.");
  };

  const addToCart = async (productId: string, count = 1) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ message: string }>("/users/cart", {
      method: "POST",
      token: activeToken,
      body: {
        productId,
        count,
      },
    });

    await refreshCart(activeToken);
    notify("success", data.message || "Product added to cart.");
  };

  const updateCartItem = async (productId: string, count: number) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ message: string }>(`/users/cart/${productId}`, {
      method: "PATCH",
      token: activeToken,
      body: { count },
    });

    await refreshCart(activeToken);
    notify("success", data.message || "Cart updated successfully.");
  };

  const removeCartItem = async (productId: string) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ message: string }>(`/users/cart/${productId}`, {
      method: "DELETE",
      token: activeToken,
    });

    await refreshCart(activeToken);
    notify("success", data.message || "Item removed from cart.");
  };

  const clearCart = async () => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ message: string }>("/users/cart", {
      method: "DELETE",
      token: activeToken,
    });

    await refreshCart(activeToken);
    notify("success", data.message || "Cart cleared successfully.");
  };

  const addFavourite = async (productId: string) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ message: string }>(
      `/users/favourites/${productId}`,
      {
        method: "POST",
        token: activeToken,
      },
    );

    await refreshFavourites(activeToken);
    notify("success", data.message || "Added to favourites.");
  };

  const removeFavourite = async (productId: string) => {
    const activeToken = requireAuth();
    const data = await apiRequest<{ message: string }>(
      `/users/favourites/${productId}`,
      {
        method: "DELETE",
        token: activeToken,
      },
    );

    await refreshFavourites(activeToken);
    notify("success", data.message || "Removed from favourites.");
  };

  const value: AppContextValue = {
    token,
    user,
    categories,
    cart,
    cartSummary,
    favourites,
    isBootstrapping,
    notice,
    setNotice,
    notify,
    register,
    verifyOtp,
    resendOtp,
    login,
    logout,
    forgotPassword,
    resetPassword,
    refreshSession,
    refreshCategories,
    refreshCart: () => refreshCart(),
    refreshFavourites: () => refreshFavourites(),
    updateProfile,
    updateAddress,
    updatePassword,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
    addFavourite,
    removeFavourite,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useAppContext must be used inside AppProvider.");
  }

  return context;
}
