import { FormEvent, useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import { CATEGORY_OPTIONS } from "../constants/categories";
import { useAppContext } from "../context/AppContext";
import type { Category, Order, Product, User } from "../types";
import {
  parseLines,
  parseSpecificationLines,
  stringifyList,
  stringifySpecs,
} from "../utils";
import AdminCategoriesTab from "./admin/AdminCategoriesTab";
import AdminOrdersTab from "./admin/AdminOrdersTab";
import AdminOverview from "./admin/AdminOverview";
import AdminProductsTab from "./admin/AdminProductsTab";
import AdminUsersTab from "./admin/AdminUsersTab";
import {
  blankCategoryForm,
  blankProductForm,
  type AdminTab,
  type CategoryListResponse,
  type DashboardData,
  type OrderListResponse,
  type ProductFormState,
  type ProductListResponse,
  type UserListResponse,
  type CategoryFormState,
} from "./admin/types";

const createProductPayload = (
  productForm: ProductFormState,
  productImageFiles: File[],
) => {
  const payload = new FormData();

  payload.append("title", productForm.title);
  payload.append("description", productForm.description);
  payload.append("price", productForm.price);
  payload.append("category", productForm.category);
  payload.append("brand", productForm.brand);
  payload.append("model", productForm.model);
  payload.append("stock", productForm.stock);
  payload.append("isActive", String(productForm.isActive));
  payload.append("images", JSON.stringify(parseLines(productForm.images)));
  payload.append("features", JSON.stringify(parseLines(productForm.features)));
  payload.append(
    "compatibility",
    JSON.stringify(parseLines(productForm.compatibility)),
  );
  payload.append(
    "specifications",
    JSON.stringify(parseSpecificationLines(productForm.specifications)),
  );

  productImageFiles.forEach((file) => {
    payload.append("imageFiles", file);
  });

  return payload;
};

const createCategoryPayload = (
  categoryForm: CategoryFormState,
  categoryImageFile: File | null,
) => {
  const payload = new FormData();

  payload.append("name", categoryForm.name);
  payload.append("description", categoryForm.description);
  payload.append("imageUrl", categoryForm.imageUrl);
  payload.append("isActive", String(categoryForm.isActive));

  if (categoryImageFile) {
    payload.append("imageFile", categoryImageFile);
  }

  return payload;
};

const toProductFormState = (product: Product): ProductFormState => ({
  id: product._id,
  title: product.title,
  description: product.description,
  price: String(product.price),
  category: typeof product.category === "string" ? product.category : product.category?._id || "",
  brand: product.brand,
  model: product.model || "",
  stock: String(product.stock),
  images: product.images.map((item) => item.url).join("\n"),
  features: stringifyList(product.features),
  compatibility: stringifyList(product.compatibility),
  specifications: stringifySpecs(product.specifications),
  isActive: product.isActive,
});

const toCategoryFormState = (category: Category): CategoryFormState => ({
  id: category._id,
  name: category.name,
  description: category.description || "",
  imageUrl: category.image?.url || "",
  isActive: category.isActive,
});

export default function AdminPage() {
  const { notify, token } = useAppContext();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<ProductListResponse["products"]>([]);
  const [categories, setCategories] = useState<CategoryListResponse["categories"]>(
    [],
  );
  const [orders, setOrders] = useState<OrderListResponse["orders"]>([]);
  const [users, setUsers] = useState<UserListResponse["users"]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<string>("");
  const [productForm, setProductForm] = useState<ProductFormState>(blankProductForm);
  const [categoryForm, setCategoryForm] =
    useState<CategoryFormState>(blankCategoryForm);
  const [productImageFiles, setProductImageFiles] = useState<File[]>([]);
  const [categoryImageFile, setCategoryImageFile] = useState<File | null>(null);
  const [productUploadFieldKey, setProductUploadFieldKey] = useState<number>(0);
  const [categoryUploadFieldKey, setCategoryUploadFieldKey] = useState<number>(0);
  const [orderDrafts, setOrderDrafts] = useState<
    Record<string, { status: Order["status"]; paymentStatus: Order["paymentStatus"] }>
  >({});
  const [userRoleDrafts, setUserRoleDrafts] = useState<Record<string, User["role"]>>(
    {},
  );

  const loadAdminWorkspace = async () => {
    if (!token) {
      return;
    }

    setLoading(true);

    try {
      const [dashboardResponse, productsResponse, categoriesResponse, ordersResponse, usersResponse] =
        await Promise.all([
          apiRequest<DashboardData>("/admin/dashboard", { token }),
          apiRequest<ProductListResponse>("/products?includeInactive=true&limit=24", {
            token,
          }),
          apiRequest<CategoryListResponse>("/categories?includeInactive=true", {
            token,
          }),
          apiRequest<OrderListResponse>("/admin/orders?limit=50", { token }),
          apiRequest<UserListResponse>("/admin/users?limit=50", { token }),
        ]);

        setDashboard(dashboardResponse);
        setProducts(productsResponse.products || []);
        setCategories(categoriesResponse.categories || []);
        setOrders(ordersResponse.orders || []);
        setUsers(usersResponse.users || []);
        setOrderDrafts(
          Object.fromEntries(
            (ordersResponse.orders || []).map((order) => [
              order._id,
              {
                status: order.status,
                paymentStatus: order.paymentStatus,
              },
            ]),
          ),
        );
        setUserRoleDrafts(
          Object.fromEntries((usersResponse.users || []).map((user) => [user._id, user.role])),
        );
    } catch (error) {
      notify("error", "Unable to load the admin workspace right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminWorkspace().catch(() => {
      setLoading(false);
    });
  }, [token]);

  const resetProductEditor = () => {
    setProductForm(blankProductForm);
    setProductImageFiles([]);
    setProductUploadFieldKey((value) => value + 1);
  };

  const resetCategoryEditor = () => {
    setCategoryForm(blankCategoryForm);
    setCategoryImageFile(null);
    setCategoryUploadFieldKey((value) => value + 1);
  };

  const startProductEdit = (product: Product) => {
    setProductForm(toProductFormState(product));
    setProductImageFiles([]);
    setProductUploadFieldKey((value) => value + 1);
  };

  const startCategoryEdit = (category: Category) => {
    setCategoryForm(toCategoryFormState(category));
    setCategoryImageFile(null);
    setCategoryUploadFieldKey((value) => value + 1);
  };

  const handleProductSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      return;
    }

    setSaving("product");

    try {
      const payload = createProductPayload(productForm, productImageFiles);

      if (productForm.id) {
        await apiRequest<{ message: string }>(`/products/${productForm.id}`, {
          method: "PUT",
          token,
          body: payload,
        });
        notify("success", "Product updated successfully.");
      } else {
        await apiRequest<{ message: string }>("/products", {
          method: "POST",
          token,
          body: payload,
        });
        notify("success", "Product created successfully.");
      }

      resetProductEditor();
      await loadAdminWorkspace();
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to save product.");
    } finally {
      setSaving("");
    }
  };

  const handleCategorySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      return;
    }

    setSaving("category");

    try {
      const payload = createCategoryPayload(categoryForm, categoryImageFile);

      if (categoryForm.id) {
        await apiRequest<{ message: string }>(`/categories/${categoryForm.id}`, {
          method: "PUT",
          token,
          body: payload,
        });
        notify("success", "Category updated successfully.");
      } else {
        await apiRequest<{ message: string }>("/categories", {
          method: "POST",
          token,
          body: payload,
        });
        notify("success", "Category created successfully.");
      }

      resetCategoryEditor();
      await loadAdminWorkspace();
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to save category.");
    } finally {
      setSaving("");
    }
  };

  const archiveProduct = async (productId: string) => {
    if (!token) {
      return;
    }

    try {
      await apiRequest<{ message: string }>(`/products/${productId}`, {
        method: "DELETE",
        token,
      });
      notify("success", "Product archived successfully.");
      await loadAdminWorkspace();
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to archive product.");
    }
  };

  const archiveCategory = async (categoryId: string) => {
    if (!token) {
      return;
    }

    try {
      await apiRequest<{ message: string }>(`/categories/${categoryId}`, {
        method: "DELETE",
        token,
      });
      notify("success", "Category archived successfully.");
      await loadAdminWorkspace();
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to archive category.");
    }
  };

  const saveOrderUpdate = async (orderId: string) => {
    if (!token) {
      return;
    }

    setSaving(`order-${orderId}`);

    try {
      await apiRequest<{ message: string }>(`/admin/orders/${orderId}`, {
        method: "PATCH",
        token,
        body: orderDrafts[orderId],
      });
      notify("success", "Order updated successfully.");
      await loadAdminWorkspace();
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to update order.");
    } finally {
      setSaving("");
    }
  };

  const saveUserRole = async (userId: string) => {
    if (!token) {
      return;
    }

    setSaving(`user-${userId}`);

    try {
      await apiRequest<{ message: string }>(`/admin/users/${userId}/role`, {
        method: "PATCH",
        token,
        body: {
          role: userRoleDrafts[userId],
        },
      });
      notify("success", "User role updated successfully.");
      await loadAdminWorkspace();
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to update user role.");
    } finally {
      setSaving("");
    }
  };

  if (loading || !dashboard) {
    return (
      <section className="empty-state">
        <h1>Loading admin workspace</h1>
        <p>Preparing the dashboard, catalog controls, and order management tools.</p>
      </section>
    );
  }

  return (
    <div className="page-stack">
      <section className="page-section page-section--tight">
        <h1>Admin workspace</h1>
        <p>
          Manage the storefront, operational data, and ordering pipeline from one
          connected dashboard.
        </p>
      </section>

      <div className="account-layout">
        <aside className="card account-sidebar">
          {([
            ["overview", "Overview"],
            ["products", "Products"],
            ["categories", "Categories"],
            ["orders", "Orders"],
            ["users", "Users"],
          ] as Array<[AdminTab, string]>).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? "active" : ""}
              onClick={() => setActiveTab(tab)}
            >
              {label}
            </button>
          ))}
        </aside>

        <section className="account-content">
          {activeTab === "overview" ? <AdminOverview dashboard={dashboard} /> : null}
          {activeTab === "products" ? (
            <AdminProductsTab
              categories={categories}
              categoryOptions={[...CATEGORY_OPTIONS]}
              products={products}
              productForm={productForm}
              productImageFiles={productImageFiles}
              productUploadFieldKey={productUploadFieldKey}
              saving={saving}
              onProductFormChange={setProductForm}
              onProductImageFilesChange={setProductImageFiles}
              onProductSubmit={handleProductSubmit}
              onProductEdit={startProductEdit}
              onProductFormReset={resetProductEditor}
              onArchiveProduct={archiveProduct}
            />
          ) : null}
          {activeTab === "categories" ? (
            <AdminCategoriesTab
              categories={categories}
              categoryOptions={[...CATEGORY_OPTIONS]}
              categoryForm={categoryForm}
              categoryImageFile={categoryImageFile}
              categoryUploadFieldKey={categoryUploadFieldKey}
              saving={saving}
              onCategoryFormChange={setCategoryForm}
              onCategoryImageFileChange={setCategoryImageFile}
              onCategorySubmit={handleCategorySubmit}
              onCategoryEdit={startCategoryEdit}
              onCategoryFormReset={resetCategoryEditor}
              onArchiveCategory={archiveCategory}
            />
          ) : null}
          {activeTab === "orders" ? (
            <AdminOrdersTab
              orders={orders}
              orderDrafts={orderDrafts}
              saving={saving}
              onDraftChange={(orderId, payload) =>
                setOrderDrafts((currentValue) => ({
                  ...currentValue,
                  [orderId]: payload,
                }))
              }
              onSave={saveOrderUpdate}
            />
          ) : null}
          {activeTab === "users" ? (
            <AdminUsersTab
              users={users}
              userRoleDrafts={userRoleDrafts}
              saving={saving}
              onRoleChange={(userId, role) =>
                setUserRoleDrafts((currentValue) => ({
                  ...currentValue,
                  [userId]: role,
                }))
              }
              onSave={saveUserRole}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}
