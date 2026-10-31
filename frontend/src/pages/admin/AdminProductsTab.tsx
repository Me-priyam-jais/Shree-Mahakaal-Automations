import { FormEvent } from "react";
import type { Category, Product } from "../../types";
import { formatCurrency, getCategoryName } from "../../utils";
import type { ProductFormState } from "./types";

type AdminProductsTabProps = {
  categories: Category[];
  categoryOptions: string[];
  products: Product[];
  productForm: ProductFormState;
  productImageFiles: File[];
  productUploadFieldKey: number;
  saving: string;
  onProductFormChange: (value: ProductFormState) => void;
  onProductImageFilesChange: (files: File[]) => void;
  onProductSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onProductEdit: (product: Product) => void;
  onProductFormReset: () => void;
  onArchiveProduct: (productId: string) => Promise<void>;
};

export default function AdminProductsTab({
  categories,
  categoryOptions,
  products,
  productForm,
  productImageFiles,
  productUploadFieldKey,
  saving,
  onProductFormChange,
  onProductImageFilesChange,
  onProductSubmit,
  onProductEdit,
  onProductFormReset,
  onArchiveProduct,
}: AdminProductsTabProps) {
  const selectedFilesLabel = productImageFiles.length
    ? `${productImageFiles.length} image${productImageFiles.length === 1 ? "" : "s"} selected: ${productImageFiles
        .map((file) => file.name)
        .join(", ")}`
    : "Choose product images to upload to Cloudinary when you save this product.";
  const categoryValueMap = new Map(
    categories.map((category) => [category.name, category._id]),
  );

  return (
    <div className="detail-grid detail-grid--wide">
      <article className="card">
        <h2>{productForm.id ? "Edit product" : "Create product"}</h2>
        <form className="form-grid" onSubmit={onProductSubmit}>
          <label>
            Title
            <input
              value={productForm.title}
              onChange={(event) =>
                onProductFormChange({
                  ...productForm,
                  title: event.target.value,
                })
              }
              required
            />
          </label>
          <label>
            Description
            <textarea
              rows={5}
              value={productForm.description}
              onChange={(event) =>
                onProductFormChange({
                  ...productForm,
                  description: event.target.value,
                })
              }
              required
            />
          </label>
          <div className="form-grid form-grid--two">
            <label>
              Price
              <input
                type="number"
                min="0"
                value={productForm.price}
                onChange={(event) =>
                  onProductFormChange({
                    ...productForm,
                    price: event.target.value,
                  })
                }
                required
              />
            </label>
            <label>
              Stock
              <input
                type="number"
                min="0"
                value={productForm.stock}
                onChange={(event) =>
                  onProductFormChange({
                    ...productForm,
                    stock: event.target.value,
                  })
                }
                required
              />
            </label>
            <label>
              Brand
              <input
                value={productForm.brand}
                onChange={(event) =>
                  onProductFormChange({
                    ...productForm,
                    brand: event.target.value,
                  })
                }
                required
              />
            </label>
            <label>
              Model
              <input
                value={productForm.model}
                onChange={(event) =>
                  onProductFormChange({
                    ...productForm,
                    model: event.target.value,
                  })
                }
              />
            </label>
            <label>
              Category
              <select
                value={productForm.category}
                onChange={(event) =>
                  onProductFormChange({
                    ...productForm,
                    category: event.target.value,
                  })
                }
                required
              >
                <option value="">Select a category</option>
                {categoryOptions.map((categoryName) => (
                  <option
                    key={categoryName}
                    value={categoryValueMap.get(categoryName) || categoryName}
                  >
                    {categoryName}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Active
              <select
                value={String(productForm.isActive)}
                onChange={(event) =>
                  onProductFormChange({
                    ...productForm,
                    isActive: event.target.value === "true",
                  })
                }
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>
          <label>
            Upload images to Cloudinary
            <input
              key={productUploadFieldKey}
              type="file"
              accept="image/*"
              multiple
              onChange={(event) =>
                onProductImageFilesChange(Array.from(event.target.files || []))
              }
            />
            <p className="form-helper">{selectedFilesLabel}</p>
          </label>
          <label>
            Existing image URLs (optional)
            <textarea
              rows={4}
              value={productForm.images}
              onChange={(event) =>
                onProductFormChange({
                  ...productForm,
                  images: event.target.value,
                })
              }
              placeholder="One image URL per line"
            />
          </label>
          <label>
            Features
            <textarea
              rows={4}
              value={productForm.features}
              onChange={(event) =>
                onProductFormChange({
                  ...productForm,
                  features: event.target.value,
                })
              }
            />
          </label>
          <label>
            Compatibility
            <textarea
              rows={4}
              value={productForm.compatibility}
              onChange={(event) =>
                onProductFormChange({
                  ...productForm,
                  compatibility: event.target.value,
                })
              }
            />
          </label>
          <label>
            Specifications
            <textarea
              rows={5}
              value={productForm.specifications}
              onChange={(event) =>
                onProductFormChange({
                  ...productForm,
                  specifications: event.target.value,
                })
              }
              placeholder="Voltage: 220V"
            />
          </label>
          <div className="button-row">
            <button
              type="submit"
              className="primary-button"
              disabled={saving === "product"}
            >
              {saving === "product"
                ? "Saving..."
                : productForm.id
                  ? "Update product"
                  : "Create product"}
            </button>
            <button
              type="button"
              className="ghost-button"
              onClick={onProductFormReset}
            >
              Reset form
            </button>
          </div>
        </form>
      </article>

      <article className="card">
        <h2>Product inventory</h2>
        <div className="admin-list">
          {products.map((product) => (
            <article key={product._id} className="admin-list__item">
              <div>
                <strong>{product.title}</strong>
                <p className="product-card__submeta">{getCategoryName(product)}</p>
                <p>{product.brand} | {formatCurrency(product.price)} | Stock {product.stock}</p>
              </div>
              <div className="button-row">
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => onProductEdit(product)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => onArchiveProduct(product._id)}
                >
                  Archive
                </button>
              </div>
            </article>
          ))}
        </div>
      </article>
    </div>
  );
}
