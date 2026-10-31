import { FormEvent } from "react";
import type { Category } from "../../types";
import type { CategoryFormState } from "./types";

type AdminCategoriesTabProps = {
  categories: Category[];
  categoryOptions: string[];
  categoryForm: CategoryFormState;
  categoryImageFile: File | null;
  categoryUploadFieldKey: number;
  saving: string;
  onCategoryFormChange: (value: CategoryFormState) => void;
  onCategoryImageFileChange: (file: File | null) => void;
  onCategorySubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onCategoryEdit: (category: Category) => void;
  onCategoryFormReset: () => void;
  onArchiveCategory: (categoryId: string) => Promise<void>;
};

export default function AdminCategoriesTab({
  categories,
  categoryOptions,
  categoryForm,
  categoryImageFile,
  categoryUploadFieldKey,
  saving,
  onCategoryFormChange,
  onCategoryImageFileChange,
  onCategorySubmit,
  onCategoryEdit,
  onCategoryFormReset,
  onArchiveCategory,
}: AdminCategoriesTabProps) {
  const selectedFileLabel = categoryImageFile
    ? `${categoryImageFile.name} will be uploaded to Cloudinary when you save this category.`
    : "Choose one category image to upload to Cloudinary.";

  return (
    <div className="detail-grid detail-grid--wide">
      <article className="card">
        <h2>{categoryForm.id ? "Edit category" : "Create category"}</h2>
        <form className="form-grid" onSubmit={onCategorySubmit}>
          <label>
            Name
            <select
              value={categoryForm.name}
              onChange={(event) =>
                onCategoryFormChange({
                  ...categoryForm,
                  name: event.target.value,
                })
              }
              required
            >
              <option value="">Select a category</option>
              {categoryOptions.map((categoryName) => (
                <option key={categoryName} value={categoryName}>
                  {categoryName}
                </option>
              ))}
            </select>
          </label>
          <label>
            Description
            <textarea
              rows={4}
              value={categoryForm.description}
              onChange={(event) =>
                onCategoryFormChange({
                  ...categoryForm,
                  description: event.target.value,
                })
              }
            />
          </label>
          <label>
            Upload image to Cloudinary
            <input
              key={categoryUploadFieldKey}
              type="file"
              accept="image/*"
              onChange={(event) =>
                onCategoryImageFileChange(event.target.files?.[0] || null)
              }
            />
            <p className="form-helper">{selectedFileLabel}</p>
          </label>
          <label>
            Existing image URL (optional)
            <input
              value={categoryForm.imageUrl}
              onChange={(event) =>
                onCategoryFormChange({
                  ...categoryForm,
                  imageUrl: event.target.value,
                })
              }
            />
          </label>
          <label>
            Active
            <select
              value={String(categoryForm.isActive)}
              onChange={(event) =>
                onCategoryFormChange({
                  ...categoryForm,
                  isActive: event.target.value === "true",
                })
              }
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </label>
          <div className="button-row">
            <button type="submit" className="primary-button" disabled={saving === "category"}>
              {saving === "category"
                ? "Saving..."
                : categoryForm.id
                  ? "Update category"
                  : "Create category"}
            </button>
            <button
              type="button"
              className="ghost-button"
              onClick={onCategoryFormReset}
            >
              Reset form
            </button>
          </div>
        </form>
      </article>

      <article className="card">
        <h2>Category list</h2>
        <div className="admin-list">
          {categories.map((category) => (
            <article key={category._id} className="admin-list__item">
              <div>
                <strong>{category.name}</strong>
                <p>{category.description || "No description added."}</p>
              </div>
              <div className="button-row">
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => onCategoryEdit(category)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => onArchiveCategory(category._id)}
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
