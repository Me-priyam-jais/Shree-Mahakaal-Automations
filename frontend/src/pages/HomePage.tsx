import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import CategoryCard from "../components/CategoryCard";
import Loader from "../components/Loader";
import ProductCard from "../components/ProductCard";
import SectionHeading from "../components/SectionHeading";
import { useAppContext } from "../context/AppContext";
import type { Product } from "../types";

export default function HomePage() {
  const { categories, setNotice } = useAppContext();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [latestProducts, setLatestProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [featuredResponse, latestResponse] = await Promise.all([
          apiRequest<{ products: Product[] }>("/products/featured"),
          apiRequest<{ products: Product[] }>("/products?limit=4"),
        ]);

        setFeaturedProducts(featuredResponse.products || []);
        setLatestProducts(latestResponse.products || []);
      } catch (error) {
        setNotice({
          id: Date.now(),
          type: "error",
          message: "Home content is temporarily unavailable.",
        });
      } finally {
        setLoading(false);
      }
    };

    loadHomeData().catch(() => {
      setLoading(false);
    });
  }, [setNotice]);

  return (
    <div className="page-stack">
      <section className="hero">
        <div className="hero__content">
          <p className="hero__eyebrow">Intelligent control · Built for real spaces</p>
          <h1>Control lighting, climate, security, and power flows from one smart stack.</h1>
          <p className="hero__copy">
            Bring lighting, climate, security, and power together with carefully
            selected automation products for homes, offices, and commercial spaces.
          </p>
          <div className="hero__actions">
            <Link to="/catalog" className="primary-button">
              Explore products
            </Link>
            <Link to="/signup" className="ghost-button">
              Create client account
            </Link>
          </div>
          <div className="hero__stats">
            <article>
              <strong>One system</strong>
              <span>Connected control across your space</span>
            </article>
            <article>
              <strong>{categories.length}+</strong>
              <span>Automation categories</span>
            </article>
            <article>
              <strong>Made to scale</strong>
              <span>Start with one room and expand over time</span>
            </article>
          </div>
        </div>

        <div className="hero__panel">
          <div className="hero-card">
            <p className="hero-card__label">Deployment rhythm</p>
            <ul>
              <li>Site assessment and device planning</li>
              <li>Product selection based on rooms and load</li>
              <li>Installation-ready automation hardware</li>
              <li>Ongoing maintenance and expansion path</li>
            </ul>
          </div>
          <div className="hero-card hero-card--accent">
            <p className="hero-card__label">Automation coverage</p>
            <div className="tag-row">
              <span>Smart lighting</span>
              <span>Energy control</span>
              <span>Entry access</span>
              <span>Security sensors</span>
              <span>HVAC logic</span>
              <span>Voice compatibility</span>
            </div>
          </div>
        </div>
      </section>

      <section className="service-strip">
        {[
          {
            title: "Residential automation",
            text: "Scene-based lighting, curtain control, gate access, and app-linked comfort routines.",
          },
          {
            title: "Commercial monitoring",
            text: "Energy awareness, attendance-friendly access systems, and shift-ready remote visibility.",
          },
          {
            title: "Scalable product supply",
            text: "Structured catalogue, verified reviews, admin controls, and order tracking all on one platform.",
          },
        ].map((item) => (
          <article key={item.title} className="card service-card">
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </article>
        ))}
      </section>

      <section className="page-section">
        <SectionHeading
          eyebrow="Automation categories"
          title="Start with the right hardware family"
          description="Find the right controls for lighting, access, energy, climate, and more."
        />
        <div className="grid grid--3">
          {categories.slice(0, 6).map((category) => (
            <CategoryCard key={category._id} category={category} />
          ))}
        </div>
      </section>

      <section className="page-section">
        <SectionHeading
          eyebrow="Featured products"
          title="Top-rated automation picks"
          description="Explore dependable devices and components selected for connected spaces."
        />
        {loading ? (
          <Loader label="Loading featured products..." />
        ) : (
          <div className="grid grid--3">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="page-section page-section--muted">
        <SectionHeading
          eyebrow="Latest additions"
          title="Fresh catalogue entries for modern automation builds"
          description="Discover the latest additions to our automation range."
        />
        {loading ? (
          <Loader label="Loading latest products..." />
        ) : (
          <div className="grid grid--2">
            {latestProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
