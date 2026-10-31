import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import Loader from "../components/Loader";
import ProductCard from "../components/ProductCard";
import SectionHeading from "../components/SectionHeading";
import { useAppContext } from "../context/AppContext";
import type { Product } from "../types";

type ProductResponse = {
  products: Product[];
  page: number;
  totalPages: number;
  totalProducts: number;
};

export default function CatalogPage() {
  const { categories, notify } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [draftSearch, setDraftSearch] = useState(searchParams.get("search") || "");
  const [draftCategory, setDraftCategory] = useState(
    searchParams.get("category") || "",
  );
  const [draftSort, setDraftSort] = useState(searchParams.get("sort") || "newest");
  const [draftMinPrice, setDraftMinPrice] = useState(
    searchParams.get("minPrice") || "",
  );
  const [draftMaxPrice, setDraftMaxPrice] = useState(
    searchParams.get("maxPrice") || "",
  );

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);

      try {
        const data = await apiRequest<ProductResponse>(
          `/products?${searchParams.toString()}`,
        );

        setProducts(data.products || []);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setTotalProducts(data.totalProducts || 0);
      } catch (error) {
        notify("error", "Unable to load the product catalogue right now.");
      } finally {
        setLoading(false);
      }
    };

    loadProducts().catch(() => {
      setLoading(false);
    });
  }, [notify, searchParams]);

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextParams = new URLSearchParams();

    if (draftSearch) {
      nextParams.set("search", draftSearch);
    }

    if (draftCategory) {
      nextParams.set("category", draftCategory);
    }

    if (draftSort) {
      nextParams.set("sort", draftSort);
    }

    if (draftMinPrice) {
      nextParams.set("minPrice", draftMinPrice);
    }

    if (draftMaxPrice) {
      nextParams.set("maxPrice", draftMaxPrice);
    }

    nextParams.set("page", "1");
    setSearchParams(nextParams);
  };

  const jumpToPage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", String(nextPage));
    setSearchParams(nextParams);
  };

  return (
    <div className="page-stack">
      <section className="page-section page-section--tight">
        <SectionHeading
          eyebrow="Product catalogue"
          title="Browse automation hardware by need, category, and budget"
          description="Compare connected controls, sensors, and automation components for your next project."
        />
      </section>

      <div className="catalog-layout">
        <aside className="card filter-panel">
          <h3>Refine the catalogue</h3>
          <form onSubmit={handleFilterSubmit} className="form-grid">
            <label>
              Search
              <input
                value={draftSearch}
                onChange={(event) => setDraftSearch(event.target.value)}
                placeholder="Lighting panel, access control, climate..."
              />
            </label>
            <label>
              Category
              <select
                value={draftCategory}
                onChange={(event) => setDraftCategory(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select
                value={draftSort}
                onChange={(event) => setDraftSort(event.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="stock-desc">Stock availability</option>
                <option value="brand-asc">Brand name</option>
              </select>
            </label>
            <label>
              Min price
              <input
                type="number"
                min="0"
                value={draftMinPrice}
                onChange={(event) => setDraftMinPrice(event.target.value)}
              />
            </label>
            <label>
              Max price
              <input
                type="number"
                min="0"
                value={draftMaxPrice}
                onChange={(event) => setDraftMaxPrice(event.target.value)}
              />
            </label>

            <div className="button-row">
              <button type="submit" className="primary-button">
                Apply filters
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setDraftSearch("");
                  setDraftCategory("");
                  setDraftSort("newest");
                  setDraftMinPrice("");
                  setDraftMaxPrice("");
                  setSearchParams(new URLSearchParams());
                }}
              >
                Reset
              </button>
            </div>
          </form>
        </aside>

        <section className="catalog-results">
          <div className="catalog-results__header">
            <p>{totalProducts} products found</p>
            <p>
              Page {page} of {totalPages}
            </p>
          </div>

          {loading ? (
            <Loader label="Loading products..." />
          ) : (
            <>
              <div className="grid grid--3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {!products.length ? (
                <div className="empty-state">
                  <h3>No products matched these filters</h3>
                  <p>Try broadening the search or choosing a different category.</p>
                </div>
              ) : null}

              {totalPages > 1 ? (
                <div className="pagination">
                  <button
                    type="button"
                    className="ghost-button"
                    disabled={page <= 1}
                    onClick={() => jumpToPage(page - 1)}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    disabled={page >= totalPages}
                    onClick={() => jumpToPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
