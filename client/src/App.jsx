
import React, { useEffect, useMemo, useState } from "react";
import { uploadImageToCloudinary } from "./utils/cloudinaryUpload";
import heroImage from "./assets/hero.jpg";
import hero2 from "./assets/hero2.jpg";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Flower2,
  Heart,
  ImagePlus,
  Lock,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(n || 0));

async function api(path, opts = {}) {
  const r = await fetch(`${API}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
    ...opts,
  });

  const d = await r.json().catch(() => ({}));

  if (!r.ok) {
    throw new Error(d.message || "Something went wrong");
  }

  return d;
}

function App() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState("home");
  const [selected, setSelected] = useState(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [owner, setOwner] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [login, setLogin] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [productModal, setProductModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadProducts = async () => {
    try {
      setProducts(await api("/products"));
    } catch {
      setProducts([]);
    }
  };

  useEffect(() => {
    loadProducts();

    api("/auth/me")
      .then((d) => setOwner(d.user))
      .catch(() => {});
  }, []);

  const filtered = useMemo(
    () =>
      products.filter((p) =>
        (p.title + " " + p.category)
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [products, query],
  );

  const flash = (m) => {
    setNotice(m);
    setTimeout(() => setNotice(""), 4500);
  };

  const openOrder = (p) => {
    setSelected(p || null);
    setOrderOpen(true);
    setPage("home");
  };

  const upload = async (file, customer = false) => {
    if (!file) return null;

    return uploadImageToCloudinary(file, {
      customerReference: customer,
      apiBase: API,
    });
  };

  const submitOrder = async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    setBusy(true);

    try {
      const referenceInput = form.elements.namedItem("reference");
      const file = referenceInput?.files?.[0];

      const ref = file ? await upload(file, true) : null;
      const fd = new FormData(form);

      const customer = {
        name: fd.get("name"),
        phone: fd.get("phone"),
        email: fd.get("email"),
        address: [
          fd.get("house"),
          fd.get("city"),
          fd.get("state"),
          fd.get("pin"),
          fd.get("landmark"),
        ]
          .filter(Boolean)
          .join(", "),
      };

      const result = await api("/orders", {
        method: "POST",
        body: JSON.stringify({
          customer,
          productId: selected?._id || null,
          productTitle: selected?.title || "Custom creation",
          productImage: selected?.image || "",
          quotedPrice: selected?.price || 0,
          customization: fd.get("customization"),
          referenceImage: ref?.url || "",
          referencePublicId: ref?.publicId || "",
        }),
      });

      setOrderOpen(false);
      form.reset();

      flash(
        `Thank you! Your order ${result.orderNumber} has been received.${
          result.emailSent
            ? ""
            : " The studio email notification could not be sent; the order is saved."
        }`,
      );
    } catch (error) {
      flash(error.message);
    } finally {
      setBusy(false);
    }
  };

  const doLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setLoginError("");

    try {
      const d = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify(login),
      });

      setOwner(d.user);
      setLoginOpen(false);
      setLogin({ email: "", password: "" });
      setPage("dashboard");
      await loadDashboard();
    } catch (e) {
      setLoginError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const loadDashboard = async () => {
    try {
      const [s, o] = await Promise.all([
        api("/orders/stats/summary"),
        api("/orders"),
      ]);

      setStats(s);
      setOrders(o);
    } catch (e) {
      flash(e.message);
    }
  };

  useEffect(() => {
    if (owner && page === "dashboard") {
      loadDashboard();
    }
  }, [owner, page]);

  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setOwner(null);
    setPage("home");
    flash("You have been logged out.");
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setBusy(true);

    try {
      const fd = new FormData(e.currentTarget);
      const file = fd.get("imageFile");

      let image = editing?.image || "";
      let publicId = editing?.publicId || "";

      if (file?.size) {
        const up = await upload(file);
        image = up.url;
        publicId = up.publicId;
      }

      if (!image) {
        throw new Error("Please upload a product image.");
      }

      const body = {
        title: fd.get("title"),
        category: fd.get("category"),
        price: Number(fd.get("price")),
        creator: fd.get("creator") || "Victoria Creation",
        description: fd.get("description"),
        howItsMade: fd.get("howItsMade"),
        image,
        publicId,
      };

      await api(editing ? `/products/${editing._id}` : "/products", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(body),
      });

      setProductModal(false);
      setEditing(null);
      await loadProducts();
      flash("Product saved successfully.");
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await api(`/orders/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      await loadDashboard();
    } catch (e) {
      flash(e.message);
    }
  };

  const changeReceived = async (id, amountReceived) => {
    try {
      await api(`/orders/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          amountReceived: Number(amountReceived || 0),
        }),
      });

      await loadDashboard();
    } catch (e) {
      flash(e.message);
    }
  };

  const removeProduct = async () => {
    try {
      await api(`/products/${deleteTarget._id}`, {
        method: "DELETE",
      });

      setDeleteTarget(null);
      await loadProducts();
      flash("Product deleted.");
    } catch (e) {
      flash(e.message);
    }
  };

  return (
    <div className="app">
      <div className="kinetic-ticker" aria-label="Handmade craftsmanship">
        <div>
          ✦ MADE WITH INTENTION <span>✧</span> ONE-OF-A-KIND CREATIONS{" "}
          <span>✦</span> MADE TO BE YOURS <span>✧</span> THOUGHTFUL DETAILS,
          ALWAYS <span>✦</span> MADE WITH INTENTION <span>✧</span> ONE-OF-A-KIND
          CREATIONS <span>✦</span> MADE TO BE YOURS <span>✧</span> THOUGHTFUL
          DETAILS, ALWAYS
        </div>
      </div>

      <header className="topbar">
        <a className="brand" onClick={() => setPage("home")}>
          <span className="brand-mark">
            <Flower2 size={22} />
          </span>
          <span>
            Victoria <i>Creation</i>
            <small>HANDMADE WITH HEART</small>
          </span>
        </a>

        <nav className={mobileMenu ? "nav open" : "nav"}>
          <a
            onClick={() => {
              setPage("home");
              setMobileMenu(false);
            }}
          >
            Home
          </a>

          <a
            href="#collection"
            onClick={() => {
              setPage("home");
              setMobileMenu(false);
            }}
          >
            Collection
          </a>

          <a href="#story">Our story</a>

          <button className="nav-order" onClick={() => openOrder(null)}>
            Request a custom piece <ArrowUpRight size={15} />
          </button>
        </nav>

        <div className="header-actions">
          <button
            className="icon-btn"
            title="Owner login"
            onClick={() =>
              owner
                ? (setPage("dashboard"), loadDashboard())
                : setLoginOpen(true)
            }
          >
            {owner ? <Settings size={19} /> : <Lock size={18} />}
          </button>

          <button
            className="menu-btn"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu />
          </button>
        </div>
      </header>

      {page === "home" ? (
        <>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">
                <Sparkles size={14} /> THOUGHTFULLY MADE, ONE PIECE AT A TIME
              </span>

              <h1>
                Commission pieces
                <br />
                crafted with <em>personal soul &amp; precision.</em>
              </h1>

              <p>
                Explore thoughtfully made creations with maker notes, creation
                dates and transparent pricing. Choose a piece you love, or share
                your own idea and let’s bring it to life.
              </p>

              <div className="hero-buttons">
                <a className="btn primary" href="#collection">
                  Explore collection <ArrowRight size={17} />
                </a>

                <button className="btn light" onClick={() => openOrder(null)}>
                  Create something custom
                </button>
              </div>

              <div className="hero-note">
                <span className="avatar-stack">
                  <i>✿</i>
                  <i>♡</i>
                  <i>✧</i>
                </span>
                <span>Made by hand. Made for you.</span>
              </div>
            </div>

            <div className="hero-art">
              <div className="hero-image">
                <img src={heroImage} alt="Victoria Creation" />

                <div className="image-stamp">
                  MADE
                  <br />
                  WITH LOVE <Heart size={15} />
                </div>
              </div>
            </div>
          </section>

          <section className="intro-strip">
            <div>
              <span>01 / THE COLLECTION</span>
              <b>Unique pieces, thoughtful details.</b>
            </div>

            <p>
              Every creation has its own story. Browse what’s available or ask
              for something made just for you.
            </p>
          </section>

          <section className="collection section" id="collection">
            <div className="section-heading">
              <div>
                <span className="eyebrow">MADE WITH CARE</span>
                <h2>
                  Find your <em>favourite.</em>
                </h2>
              </div>

              <div className="searchbox">
                <Search size={17} />
                <input
                  placeholder="Find something lovely..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            {filtered.length ? (
              <div className="product-grid">
                {filtered.map((p) => (
                  <article className="product-card" key={p._id}>
                    <button
                      className="product-image"
                      onClick={() => {
                        setSelected(p);
                        setOrderOpen(true);
                      }}
                    >
                      <img src={p.image} alt={p.title} />
                      <span className="quick-view">
                        View details <ArrowUpRight size={15} />
                      </span>
                    </button>

                    <div className="product-meta">
                      <span>{p.category || "HANDMADE"}</span>
                      <b>{money(p.price)}</b>
                    </div>

                    <h3>{p.title}</h3>

                    <p>
                      {p.description ||
                        "A unique handmade creation, thoughtfully finished."}
                    </p>

                    <button className="text-link" onClick={() => openOrder(p)}>
                      Enquire about this piece <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-products">
                <Flower2 size={30} />

                <h3>
                  {query ? "No matching pieces" : "The collection is growing"}
                </h3>

                <p>
                  {query
                    ? "Try another search."
                    : "New handmade creations will appear here soon. You can still request a custom piece."}
                </p>

                <button className="btn primary" onClick={() => openOrder(null)}>
                  Request a custom piece
                </button>
              </div>
            )}
          </section>

          <section className="story section" id="story">
            <div className="story-photo">
              <div className="hero-image">
                <img src={hero2} alt="Victoria Creation handmade work" />

                <div className="image-stamp">
                  MADE
                  <br />
                  WITH LOVE <Heart size={15} />
                </div>
              </div>

              <span>
                CREATED SLOWLY
                <br />
                WITH LOVE
              </span>
            </div>

            <div className="story-copy">
              <span className="eyebrow">A NOTE FROM THE STUDIO</span>

              <h2>
                Not just made.
                <br />
                <em>Made meaningful.</em>
              </h2>

              <p>
                Victoria Creation is a small creative space for handmade art
                and thoughtful details. We believe the things around us should
                feel personal — made with care, meant to be kept.
              </p>

              <p>
                Have an idea in mind? Share it with us. We’d love to bring it
                to life.
              </p>

              <button className="btn primary" onClick={() => openOrder(null)}>
                Let’s create together <ArrowUpRight size={16} />
              </button>
            </div>
          </section>

          <section className="custom-banner">
            <div>
              <span className="eyebrow">HAVE SOMETHING IN MIND?</span>

              <h2>
                Your idea deserves
                <br />
                <em>to be made real.</em>
              </h2>
            </div>

            <button className="btn white" onClick={() => openOrder(null)}>
              Start a custom order <ArrowUpRight size={17} />
            </button>

            <span className="banner-flower">✿</span>
          </section>
        </>
      ) : (
        <Dashboard
          owner={owner}
          stats={stats}
          orders={orders}
          products={products}
          onLogout={logout}
          onStatus={changeStatus}
          onReceived={changeReceived}
          onRefresh={loadDashboard}
          onAdd={() => {
            setEditing(null);
            setProductModal(true);
          }}
          onEdit={(p) => {
            setEditing(p);
            setProductModal(true);
          }}
          onDelete={setDeleteTarget}
        />
      )}

      <footer>
        <a className="brand footer-brand" onClick={() => setPage("home")}>
          <span className="brand-mark">
            <Flower2 size={20} />
          </span>

          <span>
            Victoria <i>Creation</i>
            <small>HANDMADE WITH HEART</small>
          </span>
        </a>

        <p>Thoughtfully made. Lovingly yours.</p>

        <span>© {new Date().getFullYear()} Victoria Creation</span>
      </footer>

      {notice && (
        <div className="toast">
          <Check size={17} />
          {notice}

          <button onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {orderOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOrderOpen(false);
          }}
        >
          <div className="modal order-modal">
            <button className="modal-close" onClick={() => setOrderOpen(false)}>
              <X />
            </button>

            <span className="eyebrow">LET’S MAKE IT HAPPEN</span>

            <h2>
              {selected ? "Enquire about this piece" : "Request a custom piece"}
            </h2>

            {selected && (
              <div className="selected-product">
                <img src={selected.image} alt={selected.title} />

                <div>
                  <b>{selected.title}</b>
                  <span>{money(selected.price)}</span>
                </div>
              </div>
            )}

            <p className="modal-intro">
              Share a few details and we’ll get back to you about your order.
            </p>

            <form onSubmit={submitOrder} className="form-grid">
              <label>
                Your name *
                <input name="name" required placeholder="Full name" />
              </label>

              <label>
                Phone number *
                <input
                  name="phone"
                  required
                  type="tel"
                  placeholder="Your contact number"
                />
              </label>

              <label>
                Email address *
                <input
                  name="email"
                  required
                  type="email"
                  placeholder="you@example.com"
                />
              </label>

              <label>
                House / street *
                <input
                  name="house"
                  required
                  placeholder="House no., street, area"
                />
              </label>

              <label>
                City *
                <input name="city" required placeholder="City" />
              </label>

              <label>
                State *
                <input name="state" required placeholder="State" />
              </label>

              <label>
                PIN code *
                <input
                  name="pin"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  placeholder="6-digit PIN"
                />
              </label>

              <label>
                Landmark
                <input
                  name="landmark"
                  placeholder="Nearby landmark (optional)"
                />
              </label>

              <label className="full">
                Customization details
                <textarea
                  name="customization"
                  rows="3"
                  placeholder="Tell us what you have in mind..."
                />
              </label>

              <label className="full upload-label">
                <ImagePlus size={17} /> Reference photo (optional)
                <input type="file" name="reference" accept="image/*" />
                <small>One image, up to 8 MB.</small>
              </label>

              <button className="btn primary full submit-btn" disabled={busy}>
                {busy ? "Submitting..." : "Submit order request"}{" "}
                <ArrowRight size={17} />
              </button>

              <small className="privacy-note full">
                Your details are used only to contact you about this request.
              </small>
            </form>
          </div>
        </div>
      )}

      {loginOpen && (
        <div className="modal-backdrop">
          <form className="modal login-modal" onSubmit={doLogin}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setLoginOpen(false)}
            >
              <X />
            </button>

            <span className="brand-mark">
              <Lock size={21} />
            </span>

            <span className="eyebrow">PRIVATE STUDIO ACCESS</span>

            <h2>Welcome back.</h2>

            <p>Sign in to manage your creations and orders.</p>

            <label>
              Email address
              <input
                type="email"
                required
                value={login.email}
                onChange={(e) =>
                  setLogin({ ...login, email: e.target.value })
                }
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                value={login.password}
                onChange={(e) =>
                  setLogin({ ...login, password: e.target.value })
                }
              />
            </label>

            {loginError && <p className="error-text">{loginError}</p>}

            <button className="btn primary full" disabled={busy}>
              {busy ? "Signing in..." : "Sign in to studio"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      )}

      {productModal && (
        <div className="modal-backdrop">
          <form className="modal product-edit-modal" onSubmit={saveProduct}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setProductModal(false)}
            >
              <X />
            </button>

            <span className="eyebrow">STUDIO INVENTORY</span>

            <h2>{editing ? "Edit creation" : "Add a creation"}</h2>

            <label>
              Title *
              <input
                name="title"
                required
                defaultValue={editing?.title || ""}
              />
            </label>

            <div className="form-grid">
              <label>
                Category
                <input
                  name="category"
                  defaultValue={editing?.category || "Handmade art"}
                />
              </label>

              <label>
                Price (USD) *
                <input
                  name="price"
                  type="number"
                  min="0"
                  required
                  defaultValue={editing?.price || ""}
                />
              </label>
            </div>

            <label>
              Creator
              <input
                name="creator"
                defaultValue={editing?.creator || "Victoria Creation"}
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                rows="2"
                defaultValue={editing?.description || ""}
              />
            </label>

            <label>
              How it’s made
              <textarea
                name="howItsMade"
                rows="3"
                defaultValue={editing?.howItsMade || ""}
              />
            </label>

            <label className="upload-label">
              <ImagePlus size={17} /> Product photo{" "}
              {editing ? "(choose to replace)" : "*"}
              <input
                type="file"
                name="imageFile"
                accept="image/*"
                required={!editing}
              />
              <small>Image up to 8 MB.</small>
            </label>

            {editing?.image && (
              <img
                className="edit-preview"
                src={editing.image}
                alt={editing.title}
              />
            )}

            <button className="btn primary full" disabled={busy}>
              {busy ? "Saving..." : "Save creation"} <Check size={16} />
            </button>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-backdrop">
          <div className="modal confirm-modal">
            <button
              className="modal-close"
              onClick={() => setDeleteTarget(null)}
            >
              <X />
            </button>

            <div className="delete-preview">
              <img src={deleteTarget.image} alt={deleteTarget.title} />

              <span>
                <b>Delete this creation?</b>
                <small>{deleteTarget.title}</small>
              </span>
            </div>

            <p>
              This will remove the product from your public collection.
              Existing orders will remain.
            </p>

            <div className="confirm-actions">
              <button
                className="btn light"
                onClick={() => setDeleteTarget(null)}
              >
                Keep it
              </button>

              <button className="btn danger" onClick={removeProduct}>
                Delete creation <Trash2 size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Dashboard({
  owner,
  stats,
  orders,
  products,
  onLogout,
  onStatus,
  onReceived,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
}) {
  const [tab, setTab] = useState("overview");

  return (
    <main className="dashboard">
      <aside className="dash-sidebar">
        <div className="dash-logo">
          <Flower2 /> Victoria <i>Creation</i>
        </div>

        <span className="side-label">WORKSPACE</span>

        {[
          ["overview", "Overview"],
          ["orders", "Orders"],
          ["products", "Products"],
        ].map(([v, l]) => (
          <button
            key={v}
            className={tab === v ? "active" : ""}
            onClick={() => setTab(v)}
          >
            {v === "overview" ? (
              <Package size={17} />
            ) : v === "orders" ? (
              <ShoppingBag size={17} />
            ) : (
              <Flower2 size={17} />
            )}{" "}
            {l}
          </button>
        ))}

        <div className="side-bottom">
          <small>SIGNED IN AS</small>
          <b>{owner?.email}</b>

          <button onClick={onLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <section className="dash-content">
        <div className="dash-top">
          <div>
            <span className="eyebrow">YOUR PRIVATE STUDIO</span>

            <h1>
              {tab === "overview"
                ? "A little overview."
                : tab === "orders"
                  ? "Manage orders."
                  : "Your creations."}
            </h1>
          </div>

          <button className="btn light" onClick={onRefresh}>
            Refresh <ArrowRight size={15} />
          </button>
        </div>

        {tab === "overview" && (
          <>
            <div className="stats-grid">
              {[
                ["Total orders", stats?.totalOrders ?? "—", "All time"],
                [
                  "To create",
                  stats?.pendingOrders ?? "—",
                  "Pending + in progress",
                ],
                [
                  "Completed",
                  stats?.completedOrders ?? "—",
                  "Ready for delivery",
                ],
                [
                  "Earnings received",
                  money(stats?.totalEarnings || 0),
                  "Recorded payments",
                ],
              ].map(([l, v, s]) => (
                <div className="stat-card" key={l}>
                  <span>{l}</span>
                  <b>{v}</b>
                  <small>{s}</small>
                </div>
              ))}
            </div>

            <div className="dash-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent orders</h3>
                  <p>Keep track of what’s being made.</p>
                </div>

                <button className="text-link" onClick={() => setTab("orders")}>
                  View all <ArrowRight size={15} />
                </button>
              </div>

              <OrderTable
                orders={orders.slice(0, 5)}
                onStatus={onStatus}
                onReceived={onReceived}
              />
            </div>
          </>
        )}

        {tab === "orders" && (
          <div className="dash-panel">
            <div className="panel-heading">
              <div>
                <h3>All orders</h3>
                <p>Update the progress of each customer order.</p>
              </div>
            </div>

            <OrderTable
              orders={orders}
              onStatus={onStatus}
              onReceived={onReceived}
            />
          </div>
        )}

        {tab === "products" && (
          <div className="dash-panel">
            <div className="panel-heading">
              <div>
                <h3>Product collection</h3>
                <p>Add, update or remove items from your storefront.</p>
              </div>

              <button className="btn primary" onClick={onAdd}>
                <Plus size={16} /> Add product
              </button>
            </div>

            <div className="manage-products">
              {products.map((p) => (
                <div className="manage-product" key={p._id}>
                  <img src={p.image} alt={p.title} />

                  <div>
                    <b>{p.title}</b>
                    <small>
                      {p.category} · {money(p.price)}
                    </small>
                  </div>

                  <button onClick={() => onEdit(p)}>Edit</button>

                  <button
                    className="delete-icon"
                    onClick={() => onDelete(p)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              {!products.length && (
                <p className="empty-dash">
                  No products yet. Add your first creation.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function OrderTable({ orders, onStatus, onReceived }) {
  if (!orders.length) {
    return (
      <div className="empty-dash">
        No orders have been placed yet.
      </div>
    );
  }

  return (
    <div className="orders-list">
      {orders.map((o) => (
        <div className="order-row" key={o._id}>
          <div className="order-thumb">
            {o.productImage ? (
              <img src={o.productImage} alt={o.productTitle} />
            ) : (
              <Flower2 />
            )}
          </div>

          <div className="order-info">
            <b>{o.productTitle}</b>

            <small>
              {o.orderNumber} · {o.customer?.name} · {o.customer?.phone}
            </small>

            <small>{o.customer?.address}</small>

            {o.referenceImage && (
              <a href={o.referenceImage} target="_blank" rel="noreferrer">
                View customer reference photo ↗
              </a>
            )}
          </div>

          <div className="order-right">
            <b>{money(o.quotedPrice)}</b>

            <label className="received-field">
              Received{" "}
              <input
                aria-label={`Amount received for ${o.orderNumber}`}
                type="number"
                min="0"
                defaultValue={o.amountReceived || 0}
                onBlur={(e) => {
                  if (
                    Number(e.target.value) !==
                    Number(o.amountReceived || 0)
                  ) {
                    onReceived(o._id, e.target.value);
                  }
                }}
              />
            </label>

            <select
              value={o.status}
              onChange={(e) => onStatus(o._id, e.target.value)}
            >
              {["Pending", "In Progress", "Completed", "Delivered"].map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
          </div>
        </div>
      ))}
    </div>
  );
}

export default App;
