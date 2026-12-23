import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  SERVICES,
  buildWhatsAppUrl,
  fetchServices,
  nextSupportNumber,
  ownerDisplayNames,
  setSupportNumbers,
} from "../data/catalog.js";
import { getCachedPublicServices } from "../lib/adminApi.js";
import { filterPublicServices } from "@shared/offers.js";
import { useSettings } from "../context/SettingsContext.jsx";
import AdminPanel from "./AdminPanel.jsx";
import ComplaintForm from "./ComplaintForm.jsx";
import CartPopup from "./CartPopup.jsx";
import GlassModal from "./GlassModal.jsx";
import Logo from "./Logo.jsx";
import OwnerBlock from "./OwnerBlock.jsx";
import SocialLinks from "./SocialLinks.jsx";
import { useCart } from "../cart/CartContext.jsx";
import {
  useHeaderScrollState,
  useHeroParallax,
  useScrollReveal,
} from "../hooks/useScrollMotion.js";

function formatWhatsAppDisplay(num) {
  const digits = String(num || "").replace(/\D/g, "");
  return digits ? `+${digits}` : "";
}

export default function Layout({ lang, setLang, t }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const isHome = location.pathname === "/" || location.pathname === "";
  const [modal, setModal] = useState(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [subsOpen, setSubsOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [services, setServices] = useState(
    () => getCachedPublicServices() || SERVICES,
  );
  const subsRef = useRef(null);
  const cartRef = useRef(null);
  const { totalItems, syncFromServices } = useCart();
  useScrollReveal();
  useHeroParallax();
  useHeaderScrollState();

  const whatsappNumbers = useMemo(
    () =>
      settings.whatsappNumbers?.length
        ? settings.whatsappNumbers
        : ["923146996248", "923258017726"],
    [settings.whatsappNumbers],
  );
  const complaintEmail = settings.complaintEmail || "global2stor2@gmail.com";
  const aboutText = lang === "ar" ? settings.aboutAr : settings.aboutEn;
  const ownersText =
    (lang === "ar" ? settings.ownersAr : settings.ownersEn) || t.footerOwners;
  const ownerNames = ownerDisplayNames(ownersText);

  useEffect(() => {
    setSupportNumbers(whatsappNumbers);
  }, [whatsappNumbers]);

  const refreshServices = useCallback((list) => {
    if (Array.isArray(list)) {
      setServices(list);
      return;
    }
    fetchServices()
      .then((next) => {
        if (Array.isArray(next)) setServices(next);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshServices();
    const onUpdate = (event) => refreshServices(event.detail?.services);
    window.addEventListener("gs:services-updated", onUpdate);
    return () => window.removeEventListener("gs:services-updated", onUpdate);
  }, [refreshServices]);

  useEffect(() => {
    syncFromServices(services);
  }, [services, syncFromServices]);

  useEffect(() => {
    setMenuOpen(false);
    setSubsOpen(false);
    setCartOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDoc = (e) => {
      if (subsRef.current && !subsRef.current.contains(e.target)) {
        setSubsOpen(false);
      }
      if (
        cartOpen &&
        cartRef.current &&
        !cartRef.current.contains(e.target) &&
        !e.target.closest?.(".cart-sheet") &&
        !e.target.closest?.(".cart-backdrop")
      ) {
        setCartOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [cartOpen]);

  const featured = useMemo(
    () => filterPublicServices(services).slice(0, 3),
    [services],
  );

  const openFab = useCallback(() => {
    const phone = nextSupportNumber();
    const msg =
      lang === "ar"
        ? "مرحباً، أحتاج مساعدة من Premium Store"
        : "Hello, I need help from Premium Store";
    window.open(buildWhatsAppUrl(phone, msg), "_blank", "noopener,noreferrer");
  }, [lang]);

  const goHome = useCallback(() => {
    setModal(null);
    setMenuOpen(false);
    setSubsOpen(false);
    if (isHome) {
      if (window.location.hash) {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigate("/");
  }, [isHome, navigate]);

  /** Header brand click: always hard-refresh to the home page. */
  const refreshHome = useCallback(
    (event) => {
      event.preventDefault();
      setModal(null);
      setMenuOpen(false);
      setSubsOpen(false);
      const base = import.meta.env.BASE_URL || "/";
      const homePath = base.endsWith("/") ? base : `${base}/`;
      if (isHome && !window.location.hash && !window.location.search) {
        window.location.reload();
        return;
      }
      window.location.assign(homePath);
    },
    [isHome],
  );

  const openServices = useCallback(() => {
    setSubsOpen(false);
    setMenuOpen(false);
    setModal(null);
    if (isHome) {
      document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
    } else {
      sessionStorage.setItem("gs_scroll_services", "1");
      navigate({ pathname: "/", hash: "services" });
    }
  }, [isHome, navigate]);

  const openModal = useCallback((id) => {
    setModal(id);
    setMenuOpen(false);
    setSubsOpen(false);
  }, []);

  const closeModal = useCallback(() => setModal(null), []);

  useEffect(() => {
    if (!isHome || location.hash !== "#services") return;
    const fromNav = sessionStorage.getItem("gs_scroll_services") === "1";
    if (!fromNav) {
      window.history.replaceState(null, "", `${location.pathname}${location.search}`);
      return;
    }
    sessionStorage.removeItem("gs_scroll_services");
    requestAnimationFrame(() => {
      document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
    });
  }, [location.hash, location.pathname, location.search, isHome]);

  useEffect(() => {
    if (!isHome || !location.hash || location.hash === "#services") return;
    const id = location.hash.replace(/^#/, "");
    if (!id) return;
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [location.hash, location.pathname, isHome]);

  useEffect(() => {
    const onOpen = (e) => {
      if (typeof e.detail === "string") openModal(e.detail);
    };
    window.addEventListener("gs:open-modal", onOpen);
    return () => window.removeEventListener("gs:open-modal", onOpen);
  }, [openModal]);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="logo" aria-label="Premium Store" onClick={refreshHome}>
            <Logo showTagline />
          </Link>

          <nav className={`site-nav${menuOpen ? " open" : ""}`} aria-label="Primary">
            <ul className="nav-links">
              <li>
                <button type="button" className="nav-link-btn" onClick={goHome}>
                  {t.navHome}
                </button>
              </li>
              <li className={`nav-dropdown${subsOpen ? " open" : ""}`} ref={subsRef}>
                <button
                  type="button"
                  className="nav-link-btn"
                  aria-expanded={subsOpen}
                  aria-haspopup="true"
                  onClick={() => setSubsOpen((v) => !v)}
                >
                  {t.navSubscriptions}
                  <svg className="nav-caret" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" d="M7 10l5 5 5-5z" />
                  </svg>
                </button>
                {subsOpen ? (
                  <div className="nav-dropdown-panel" role="menu">
                    {featured.map((service) => {
                      const label = lang === "ar" ? service.nameAr : service.nameEn;
                      return (
                        <button
                          key={service.id}
                          type="button"
                          role="menuitem"
                          className="nav-dropdown-item"
                          onClick={() => {
                            setSubsOpen(false);
                            setMenuOpen(false);
                            if (!isHome) {
                              navigate({ pathname: "/", hash: service.id });
                              return;
                            }
                            document
                              .getElementById(service.id)
                              ?.scrollIntoView({ behavior: "smooth", block: "center" });
                          }}
                        >
                          <span aria-hidden="true">{service.icon}</span>
                          {label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="nav-dropdown-more"
                      role="menuitem"
                      onClick={openServices}
                    >
                      {t.navViewMore}
                    </button>
                  </div>
                ) : null}
              </li>
              <li>
                <button
                  type="button"
                  className="nav-link-btn"
                  onClick={() => openModal("how")}
                >
                  {t.navHowItWorks}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="nav-link-btn"
                  onClick={() => openModal("about")}
                >
                  {t.aboutTitle}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="nav-link-btn"
                  onClick={() => openModal("contact")}
                >
                  {t.navContact}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="nav-link-btn"
                  onClick={() => openModal("complaint")}
                >
                  {t.navComplaint}
                </button>
              </li>
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="header-icon-btn header-whatsapp"
              aria-label={t.fabLabel}
              onClick={openFab}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  fill="currentColor"
                  d="M12.04 2c-5.46 0-9.91 4.43-9.91 9.9 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.9-4.44 9.9-9.9C21.95 6.44 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.8-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.48-1.38-1.73-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.76-1.85-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.22.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74 1.75.76 2.22.76 2.64.68.4-.08 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.17-.47-.29z"
                />
              </svg>
            </button>

            <div className="header-cart" ref={cartRef}>
              <button
                type="button"
                className="header-icon-btn header-cart-btn"
                aria-label={t.cartTitle}
                aria-expanded={cartOpen}
                onClick={() => setCartOpen((v) => !v)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    fill="currentColor"
                    d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2H1zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"
                  />
                </svg>
                {totalItems > 0 ? (
                  <span className="cart-badge">{totalItems > 99 ? "99+" : totalItems}</span>
                ) : null}
              </button>
              <CartPopup
                open={cartOpen}
                onClose={() => setCartOpen(false)}
                lang={lang}
                t={t}
              />
            </div>

            <div className="lang-switch" aria-label="Language">
              <button
                type="button"
                className={`lang-switch-pill${lang === "en" ? " active" : ""}`}
                onClick={() => setLang(lang === "en" ? "ar" : "en")}
                aria-label={lang === "en" ? "Switch to Arabic" : "Switch to English"}
              >
                <span>{lang === "en" ? "EN" : "ع"}</span>
                <svg className="lang-switch-caret" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M7 10l5 5 5-5z" />
                </svg>
              </button>
            </div>

            <button
              type="button"
              className="header-icon-btn header-admin"
              aria-label={t.navAdmin}
              title={t.navAdmin}
              onClick={() => {
                setModal(null);
                setAdminOpen(true);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  fill="currentColor"
                  d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"
                />
              </svg>
            </button>

            <button
              type="button"
              className={`nav-toggle${menuOpen ? " open" : ""}`}
              aria-expanded={menuOpen}
              aria-label={t.navMenu}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <Outlet />

      <footer className="site-footer">
        <div className="container footer-grid footer-grid--compact" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "1.5rem" }}>
          <div className="footer-brand-block" style={{ flex: "1 1 320px", minWidth: 0 }}>
            <strong className="footer-brand">
              <Logo className="logo-footer" />
            </strong>
            <p className="footer-meta-line">
              <span>
                {t.ownedManagedBy} {ownerNames}
              </span>
              <span style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem 0.5rem", flexBasis: "100%" }}>
                <span>Mobile No.:</span>
                {whatsappNumbers.map((num, index) => (
                  <span key={num} style={{ whiteSpace: "nowrap" }}>
                    {index > 0 ? "· " : ""}{formatWhatsAppDisplay(num)}
                  </span>
                ))}
              </span>
              <span style={{ display: "block", flexBasis: "100%", whiteSpace: "nowrap", fontSize: "min(0.9rem, 3.5vw)" }}>
                Email Id: <a href={`mailto:${complaintEmail}`}>{complaintEmail}</a>
              </span>
            </p>
          </div>
          <div style={{ textAlign: "center", marginInlineStart: "auto", marginInlineEnd: "auto", flex: "0 0 auto" }}>
            <div>Designed &amp; Developed by</div>
            <strong style={{ color: "#f0d78c" }}>Yunusbasha Shaik</strong>
            <div>Developer</div>
            <svg viewBox="0 0 53 53" width="132" height="132" role="img" aria-label="Scan to save Yunusbasha Shaik contact" style={{ display: "block", margin: "0.65rem auto", maxWidth: "100%", shapeRendering: "crispEdges" }}>
              <rect width="53" height="53" fill="#f0d78c" />
              <path fill="#080808" d="M4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM16 4h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM19 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM23 4h1v1h-1zM26 4h1v1h-1zM28 4h1v1h-1zM29 4h1v1h-1zM33 4h1v1h-1zM34 4h1v1h-1zM36 4h1v1h-1zM40 4h1v1h-1zM42 4h1v1h-1zM43 4h1v1h-1zM44 4h1v1h-1zM45 4h1v1h-1zM46 4h1v1h-1zM47 4h1v1h-1zM48 4h1v1h-1zM4 5h1v1h-1zM10 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM17 5h1v1h-1zM20 5h1v1h-1zM22 5h1v1h-1zM23 5h1v1h-1zM25 5h1v1h-1zM26 5h1v1h-1zM28 5h1v1h-1zM34 5h1v1h-1zM35 5h1v1h-1zM37 5h1v1h-1zM39 5h1v1h-1zM42 5h1v1h-1zM48 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM13 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM21 6h1v1h-1zM28 6h1v1h-1zM31 6h1v1h-1zM35 6h1v1h-1zM37 6h1v1h-1zM39 6h1v1h-1zM42 6h1v1h-1zM44 6h1v1h-1zM45 6h1v1h-1zM46 6h1v1h-1zM48 6h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM15 7h1v1h-1zM16 7h1v1h-1zM22 7h1v1h-1zM23 7h1v1h-1zM26 7h1v1h-1zM28 7h1v1h-1zM29 7h1v1h-1zM33 7h1v1h-1zM35 7h1v1h-1zM39 7h1v1h-1zM40 7h1v1h-1zM42 7h1v1h-1zM44 7h1v1h-1zM45 7h1v1h-1zM46 7h1v1h-1zM48 7h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM16 8h1v1h-1zM18 8h1v1h-1zM19 8h1v1h-1zM20 8h1v1h-1zM21 8h1v1h-1zM23 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM27 8h1v1h-1zM28 8h1v1h-1zM31 8h1v1h-1zM32 8h1v1h-1zM34 8h1v1h-1zM35 8h1v1h-1zM37 8h1v1h-1zM38 8h1v1h-1zM39 8h1v1h-1zM40 8h1v1h-1zM42 8h1v1h-1zM44 8h1v1h-1zM45 8h1v1h-1zM46 8h1v1h-1zM48 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h1v1h-1zM13 9h1v1h-1zM15 9h1v1h-1zM20 9h1v1h-1zM21 9h1v1h-1zM24 9h1v1h-1zM28 9h1v1h-1zM29 9h1v1h-1zM33 9h1v1h-1zM37 9h1v1h-1zM42 9h1v1h-1zM48 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM32 10h1v1h-1zM34 10h1v1h-1zM36 10h1v1h-1zM38 10h1v1h-1zM40 10h1v1h-1zM42 10h1v1h-1zM43 10h1v1h-1zM44 10h1v1h-1zM45 10h1v1h-1zM46 10h1v1h-1zM47 10h1v1h-1zM48 10h1v1h-1zM12 11h1v1h-1zM13 11h1v1h-1zM15 11h1v1h-1zM16 11h1v1h-1zM17 11h1v1h-1zM20 11h1v1h-1zM24 11h1v1h-1zM28 11h1v1h-1zM29 11h1v1h-1zM30 11h1v1h-1zM31 11h1v1h-1zM35 11h1v1h-1zM37 11h1v1h-1zM39 11h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM21 12h1v1h-1zM23 12h1v1h-1zM24 12h1v1h-1zM25 12h1v1h-1zM26 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM30 12h1v1h-1zM33 12h1v1h-1zM34 12h1v1h-1zM35 12h1v1h-1zM39 12h1v1h-1zM40 12h1v1h-1zM42 12h1v1h-1zM43 12h1v1h-1zM44 12h1v1h-1zM45 12h1v1h-1zM46 12h1v1h-1zM6 13h1v1h-1zM7 13h1v1h-1zM8 13h1v1h-1zM9 13h1v1h-1zM11 13h1v1h-1zM17 13h1v1h-1zM18 13h1v1h-1zM19 13h1v1h-1zM22 13h1v1h-1zM24 13h1v1h-1zM25 13h1v1h-1zM26 13h1v1h-1zM27 13h1v1h-1zM28 13h1v1h-1zM32 13h1v1h-1zM33 13h1v1h-1zM34 13h1v1h-1zM39 13h1v1h-1zM40 13h1v1h-1zM43 13h1v1h-1zM44 13h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM9 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM12 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM22 14h1v1h-1zM23 14h1v1h-1zM28 14h1v1h-1zM29 14h1v1h-1zM30 14h1v1h-1zM32 14h1v1h-1zM33 14h1v1h-1zM34 14h1v1h-1zM35 14h1v1h-1zM41 14h1v1h-1zM42 14h1v1h-1zM44 14h1v1h-1zM45 14h1v1h-1zM46 14h1v1h-1zM47 14h1v1h-1zM4 15h1v1h-1zM6 15h1v1h-1zM8 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM13 15h1v1h-1zM14 15h1v1h-1zM15 15h1v1h-1zM16 15h1v1h-1zM19 15h1v1h-1zM20 15h1v1h-1zM21 15h1v1h-1zM25 15h1v1h-1zM27 15h1v1h-1zM28 15h1v1h-1zM29 15h1v1h-1zM30 15h1v1h-1zM31 15h1v1h-1zM34 15h1v1h-1zM35 15h1v1h-1zM36 15h1v1h-1zM37 15h1v1h-1zM41 15h1v1h-1zM43 15h1v1h-1zM45 15h1v1h-1zM46 15h1v1h-1zM48 15h1v1h-1zM4 16h1v1h-1zM8 16h1v1h-1zM9 16h1v1h-1zM10 16h1v1h-1zM11 16h1v1h-1zM13 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM21 16h1v1h-1zM22 16h1v1h-1zM23 16h1v1h-1zM26 16h1v1h-1zM28 16h1v1h-1zM30 16h1v1h-1zM32 16h1v1h-1zM37 16h1v1h-1zM38 16h1v1h-1zM41 16h1v1h-1zM43 16h1v1h-1zM4 17h1v1h-1zM5 17h1v1h-1zM6 17h1v1h-1zM8 17h1v1h-1zM9 17h1v1h-1zM18 17h1v1h-1zM20 17h1v1h-1zM26 17h1v1h-1zM27 17h1v1h-1zM31 17h1v1h-1zM32 17h1v1h-1zM33 17h1v1h-1zM34 17h1v1h-1zM35 17h1v1h-1zM39 17h1v1h-1zM40 17h1v1h-1zM41 17h1v1h-1zM43 17h1v1h-1zM44 17h1v1h-1zM46 17h1v1h-1zM47 17h1v1h-1zM48 17h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM13 18h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM17 18h1v1h-1zM18 18h1v1h-1zM19 18h1v1h-1zM20 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM25 18h1v1h-1zM26 18h1v1h-1zM28 18h1v1h-1zM29 18h1v1h-1zM30 18h1v1h-1zM32 18h1v1h-1zM34 18h1v1h-1zM37 18h1v1h-1zM38 18h1v1h-1zM39 18h1v1h-1zM42 18h1v1h-1zM46 18h1v1h-1zM5 19h1v1h-1zM6 19h1v1h-1zM8 19h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM12 19h1v1h-1zM15 19h1v1h-1zM16 19h1v1h-1zM17 19h1v1h-1zM18 19h1v1h-1zM19 19h1v1h-1zM21 19h1v1h-1zM26 19h1v1h-1zM27 19h1v1h-1zM29 19h1v1h-1zM30 19h1v1h-1zM31 19h1v1h-1zM33 19h1v1h-1zM34 19h1v1h-1zM35 19h1v1h-1zM40 19h1v1h-1zM42 19h1v1h-1zM43 19h1v1h-1zM44 19h1v1h-1zM45 19h1v1h-1zM46 19h1v1h-1zM47 19h1v1h-1zM4 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM19 20h1v1h-1zM21 20h1v1h-1zM22 20h1v1h-1zM25 20h1v1h-1zM33 20h1v1h-1zM34 20h1v1h-1zM35 20h1v1h-1zM37 20h1v1h-1zM40 20h1v1h-1zM41 20h1v1h-1zM45 20h1v1h-1zM46 20h1v1h-1zM47 20h1v1h-1zM7 21h1v1h-1zM9 21h1v1h-1zM12 21h1v1h-1zM13 21h1v1h-1zM15 21h1v1h-1zM26 21h1v1h-1zM29 21h1v1h-1zM32 21h1v1h-1zM33 21h1v1h-1zM34 21h1v1h-1zM36 21h1v1h-1zM39 21h1v1h-1zM40 21h1v1h-1zM41 21h1v1h-1zM45 21h1v1h-1zM46 21h1v1h-1zM48 21h1v1h-1zM7 22h1v1h-1zM8 22h1v1h-1zM10 22h1v1h-1zM12 22h1v1h-1zM14 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM19 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM27 22h1v1h-1zM28 22h1v1h-1zM31 22h1v1h-1zM33 22h1v1h-1zM34 22h1v1h-1zM36 22h1v1h-1zM37 22h1v1h-1zM39 22h1v1h-1zM42 22h1v1h-1zM43 22h1v1h-1zM45 22h1v1h-1zM46 22h1v1h-1zM5 23h1v1h-1zM7 23h1v1h-1zM8 23h1v1h-1zM16 23h1v1h-1zM17 23h1v1h-1zM18 23h1v1h-1zM20 23h1v1h-1zM22 23h1v1h-1zM23 23h1v1h-1zM25 23h1v1h-1zM27 23h1v1h-1zM28 23h1v1h-1zM29 23h1v1h-1zM30 23h1v1h-1zM31 23h1v1h-1zM40 23h1v1h-1zM41 23h1v1h-1zM42 23h1v1h-1zM44 23h1v1h-1zM46 23h1v1h-1zM47 23h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM7 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM10 24h1v1h-1zM11 24h1v1h-1zM12 24h1v1h-1zM13 24h1v1h-1zM15 24h1v1h-1zM18 24h1v1h-1zM19 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM24 24h1v1h-1zM25 24h1v1h-1zM26 24h1v1h-1zM27 24h1v1h-1zM28 24h1v1h-1zM30 24h1v1h-1zM33 24h1v1h-1zM35 24h1v1h-1zM37 24h1v1h-1zM40 24h1v1h-1zM41 24h1v1h-1zM42 24h1v1h-1zM43 24h1v1h-1zM44 24h1v1h-1zM45 24h1v1h-1zM6 25h1v1h-1zM7 25h1v1h-1zM8 25h1v1h-1zM12 25h1v1h-1zM13 25h1v1h-1zM14 25h1v1h-1zM16 25h1v1h-1zM17 25h1v1h-1zM18 25h1v1h-1zM21 25h1v1h-1zM23 25h1v1h-1zM24 25h1v1h-1zM28 25h1v1h-1zM29 25h1v1h-1zM30 25h1v1h-1zM31 25h1v1h-1zM32 25h1v1h-1zM34 25h1v1h-1zM35 25h1v1h-1zM36 25h1v1h-1zM37 25h1v1h-1zM40 25h1v1h-1zM44 25h1v1h-1zM45 25h1v1h-1zM46 25h1v1h-1zM48 25h1v1h-1zM4 26h1v1h-1zM6 26h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM12 26h1v1h-1zM13 26h1v1h-1zM15 26h1v1h-1zM16 26h1v1h-1zM18 26h1v1h-1zM19 26h1v1h-1zM20 26h1v1h-1zM22 26h1v1h-1zM24 26h1v1h-1zM26 26h1v1h-1zM28 26h1v1h-1zM31 26h1v1h-1zM32 26h1v1h-1zM33 26h1v1h-1zM38 26h1v1h-1zM39 26h1v1h-1zM40 26h1v1h-1zM42 26h1v1h-1zM44 26h1v1h-1zM45 26h1v1h-1zM46 26h1v1h-1zM47 26h1v1h-1zM4 27h1v1h-1zM8 27h1v1h-1zM12 27h1v1h-1zM14 27h1v1h-1zM17 27h1v1h-1zM20 27h1v1h-1zM21 27h1v1h-1zM22 27h1v1h-1zM24 27h1v1h-1zM28 27h1v1h-1zM30 27h1v1h-1zM31 27h1v1h-1zM34 27h1v1h-1zM35 27h1v1h-1zM37 27h1v1h-1zM40 27h1v1h-1zM44 27h1v1h-1zM45 27h1v1h-1zM46 27h1v1h-1zM47 27h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM6 28h1v1h-1zM8 28h1v1h-1zM9 28h1v1h-1zM10 28h1v1h-1zM11 28h1v1h-1zM12 28h1v1h-1zM13 28h1v1h-1zM16 28h1v1h-1zM19 28h1v1h-1zM22 28h1v1h-1zM23 28h1v1h-1zM24 28h1v1h-1zM25 28h1v1h-1zM26 28h1v1h-1zM27 28h1v1h-1zM28 28h1v1h-1zM30 28h1v1h-1zM34 28h1v1h-1zM35 28h1v1h-1zM37 28h1v1h-1zM38 28h1v1h-1zM39 28h1v1h-1zM40 28h1v1h-1zM41 28h1v1h-1zM42 28h1v1h-1zM43 28h1v1h-1zM44 28h1v1h-1zM46 28h1v1h-1zM4 29h1v1h-1zM6 29h1v1h-1zM7 29h1v1h-1zM8 29h1v1h-1zM11 29h1v1h-1zM12 29h1v1h-1zM15 29h1v1h-1zM16 29h1v1h-1zM17 29h1v1h-1zM18 29h1v1h-1zM19 29h1v1h-1zM21 29h1v1h-1zM22 29h1v1h-1zM23 29h1v1h-1zM25 29h1v1h-1zM27 29h1v1h-1zM28 29h1v1h-1zM33 29h1v1h-1zM34 29h1v1h-1zM35 29h1v1h-1zM36 29h1v1h-1zM41 29h1v1h-1zM5 30h1v1h-1zM6 30h1v1h-1zM10 30h1v1h-1zM11 30h1v1h-1zM12 30h1v1h-1zM13 30h1v1h-1zM14 30h1v1h-1zM15 30h1v1h-1zM17 30h1v1h-1zM19 30h1v1h-1zM20 30h1v1h-1zM21 30h1v1h-1zM27 30h1v1h-1zM29 30h1v1h-1zM30 30h1v1h-1zM31 30h1v1h-1zM32 30h1v1h-1zM34 30h1v1h-1zM36 30h1v1h-1zM37 30h1v1h-1zM40 30h1v1h-1zM45 30h1v1h-1zM47 30h1v1h-1zM4 31h1v1h-1zM6 31h1v1h-1zM7 31h1v1h-1zM14 31h1v1h-1zM15 31h1v1h-1zM16 31h1v1h-1zM17 31h1v1h-1zM18 31h1v1h-1zM19 31h1v1h-1zM20 31h1v1h-1zM21 31h1v1h-1zM22 31h1v1h-1zM23 31h1v1h-1zM24 31h1v1h-1zM28 31h1v1h-1zM30 31h1v1h-1zM31 31h1v1h-1zM33 31h1v1h-1zM34 31h1v1h-1zM36 31h1v1h-1zM37 31h1v1h-1zM40 31h1v1h-1zM43 31h1v1h-1zM44 31h1v1h-1zM46 31h1v1h-1zM48 31h1v1h-1zM9 32h1v1h-1zM10 32h1v1h-1zM12 32h1v1h-1zM15 32h1v1h-1zM18 32h1v1h-1zM20 32h1v1h-1zM21 32h1v1h-1zM22 32h1v1h-1zM23 32h1v1h-1zM30 32h1v1h-1zM31 32h1v1h-1zM34 32h1v1h-1zM35 32h1v1h-1zM42 32h1v1h-1zM43 32h1v1h-1zM45 32h1v1h-1zM47 32h1v1h-1zM48 32h1v1h-1zM5 33h1v1h-1zM6 33h1v1h-1zM7 33h1v1h-1zM13 33h1v1h-1zM14 33h1v1h-1zM15 33h1v1h-1zM16 33h1v1h-1zM19 33h1v1h-1zM20 33h1v1h-1zM21 33h1v1h-1zM22 33h1v1h-1zM24 33h1v1h-1zM26 33h1v1h-1zM27 33h1v1h-1zM29 33h1v1h-1zM31 33h1v1h-1zM32 33h1v1h-1zM34 33h1v1h-1zM42 33h1v1h-1zM46 33h1v1h-1zM47 33h1v1h-1zM48 33h1v1h-1zM4 34h1v1h-1zM5 34h1v1h-1zM9 34h1v1h-1zM10 34h1v1h-1zM13 34h1v1h-1zM14 34h1v1h-1zM15 34h1v1h-1zM19 34h1v1h-1zM20 34h1v1h-1zM22 34h1v1h-1zM23 34h1v1h-1zM25 34h1v1h-1zM28 34h1v1h-1zM29 34h1v1h-1zM31 34h1v1h-1zM32 34h1v1h-1zM34 34h1v1h-1zM36 34h1v1h-1zM38 34h1v1h-1zM39 34h1v1h-1zM41 34h1v1h-1zM45 34h1v1h-1zM4 35h1v1h-1zM6 35h1v1h-1zM8 35h1v1h-1zM11 35h1v1h-1zM12 35h1v1h-1zM13 35h1v1h-1zM14 35h1v1h-1zM16 35h1v1h-1zM17 35h1v1h-1zM18 35h1v1h-1zM19 35h1v1h-1zM20 35h1v1h-1zM23 35h1v1h-1zM24 35h1v1h-1zM27 35h1v1h-1zM29 35h1v1h-1zM30 35h1v1h-1zM31 35h1v1h-1zM34 35h1v1h-1zM39 35h1v1h-1zM41 35h1v1h-1zM43 35h1v1h-1zM44 35h1v1h-1zM45 35h1v1h-1zM46 35h1v1h-1zM47 35h1v1h-1zM48 35h1v1h-1zM5 36h1v1h-1zM6 36h1v1h-1zM8 36h1v1h-1zM9 36h1v1h-1zM10 36h1v1h-1zM12 36h1v1h-1zM15 36h1v1h-1zM18 36h1v1h-1zM19 36h1v1h-1zM22 36h1v1h-1zM23 36h1v1h-1zM24 36h1v1h-1zM25 36h1v1h-1zM41 36h1v1h-1zM42 36h1v1h-1zM44 36h1v1h-1zM4 37h1v1h-1zM5 37h1v1h-1zM7 37h1v1h-1zM8 37h1v1h-1zM13 37h1v1h-1zM14 37h1v1h-1zM17 37h1v1h-1zM22 37h1v1h-1zM23 37h1v1h-1zM26 37h1v1h-1zM27 37h1v1h-1zM33 37h1v1h-1zM34 37h1v1h-1zM35 37h1v1h-1zM42 37h1v1h-1zM43 37h1v1h-1zM46 37h1v1h-1zM48 37h1v1h-1zM8 38h1v1h-1zM10 38h1v1h-1zM11 38h1v1h-1zM12 38h1v1h-1zM15 38h1v1h-1zM16 38h1v1h-1zM17 38h1v1h-1zM18 38h1v1h-1zM20 38h1v1h-1zM21 38h1v1h-1zM24 38h1v1h-1zM25 38h1v1h-1zM29 38h1v1h-1zM30 38h1v1h-1zM32 38h1v1h-1zM33 38h1v1h-1zM34 38h1v1h-1zM35 38h1v1h-1zM36 38h1v1h-1zM37 38h1v1h-1zM40 38h1v1h-1zM41 38h1v1h-1zM44 38h1v1h-1zM45 38h1v1h-1zM47 38h1v1h-1zM5 39h1v1h-1zM6 39h1v1h-1zM7 39h1v1h-1zM8 39h1v1h-1zM11 39h1v1h-1zM12 39h1v1h-1zM14 39h1v1h-1zM15 39h1v1h-1zM17 39h1v1h-1zM19 39h1v1h-1zM20 39h1v1h-1zM22 39h1v1h-1zM28 39h1v1h-1zM31 39h1v1h-1zM37 39h1v1h-1zM38 39h1v1h-1zM41 39h1v1h-1zM42 39h1v1h-1zM43 39h1v1h-1zM46 39h1v1h-1zM4 40h1v1h-1zM7 40h1v1h-1zM8 40h1v1h-1zM10 40h1v1h-1zM14 40h1v1h-1zM16 40h1v1h-1zM17 40h1v1h-1zM18 40h1v1h-1zM20 40h1v1h-1zM23 40h1v1h-1zM24 40h1v1h-1zM25 40h1v1h-1zM26 40h1v1h-1zM27 40h1v1h-1zM28 40h1v1h-1zM29 40h1v1h-1zM31 40h1v1h-1zM33 40h1v1h-1zM35 40h1v1h-1zM37 40h1v1h-1zM38 40h1v1h-1zM40 40h1v1h-1zM41 40h1v1h-1zM42 40h1v1h-1zM43 40h1v1h-1zM44 40h1v1h-1zM45 40h1v1h-1zM48 40h1v1h-1zM12 41h1v1h-1zM17 41h1v1h-1zM18 41h1v1h-1zM19 41h1v1h-1zM21 41h1v1h-1zM22 41h1v1h-1zM24 41h1v1h-1zM28 41h1v1h-1zM34 41h1v1h-1zM36 41h1v1h-1zM40 41h1v1h-1zM44 41h1v1h-1zM45 41h1v1h-1zM46 41h1v1h-1zM48 41h1v1h-1zM4 42h1v1h-1zM5 42h1v1h-1zM6 42h1v1h-1zM7 42h1v1h-1zM8 42h1v1h-1zM9 42h1v1h-1zM10 42h1v1h-1zM13 42h1v1h-1zM14 42h1v1h-1zM16 42h1v1h-1zM18 42h1v1h-1zM19 42h1v1h-1zM22 42h1v1h-1zM23 42h1v1h-1zM24 42h1v1h-1zM26 42h1v1h-1zM28 42h1v1h-1zM29 42h1v1h-1zM32 42h1v1h-1zM34 42h1v1h-1zM35 42h1v1h-1zM39 42h1v1h-1zM40 42h1v1h-1zM42 42h1v1h-1zM44 42h1v1h-1zM45 42h1v1h-1zM47 42h1v1h-1zM4 43h1v1h-1zM10 43h1v1h-1zM12 43h1v1h-1zM17 43h1v1h-1zM18 43h1v1h-1zM20 43h1v1h-1zM21 43h1v1h-1zM22 43h1v1h-1zM23 43h1v1h-1zM24 43h1v1h-1zM28 43h1v1h-1zM31 43h1v1h-1zM33 43h1v1h-1zM34 43h1v1h-1zM35 43h1v1h-1zM36 43h1v1h-1zM39 43h1v1h-1zM40 43h1v1h-1zM44 43h1v1h-1zM45 43h1v1h-1zM46 43h1v1h-1zM4 44h1v1h-1zM6 44h1v1h-1zM7 44h1v1h-1zM8 44h1v1h-1zM10 44h1v1h-1zM12 44h1v1h-1zM14 44h1v1h-1zM16 44h1v1h-1zM17 44h1v1h-1zM19 44h1v1h-1zM24 44h1v1h-1zM25 44h1v1h-1zM26 44h1v1h-1zM27 44h1v1h-1zM28 44h1v1h-1zM29 44h1v1h-1zM30 44h1v1h-1zM33 44h1v1h-1zM34 44h1v1h-1zM37 44h1v1h-1zM40 44h1v1h-1zM41 44h1v1h-1zM42 44h1v1h-1zM43 44h1v1h-1zM44 44h1v1h-1zM46 44h1v1h-1zM48 44h1v1h-1zM4 45h1v1h-1zM6 45h1v1h-1zM7 45h1v1h-1zM8 45h1v1h-1zM10 45h1v1h-1zM12 45h1v1h-1zM14 45h1v1h-1zM15 45h1v1h-1zM17 45h1v1h-1zM20 45h1v1h-1zM22 45h1v1h-1zM23 45h1v1h-1zM24 45h1v1h-1zM25 45h1v1h-1zM32 45h1v1h-1zM34 45h1v1h-1zM37 45h1v1h-1zM40 45h1v1h-1zM42 45h1v1h-1zM43 45h1v1h-1zM44 45h1v1h-1zM48 45h1v1h-1zM4 46h1v1h-1zM6 46h1v1h-1zM7 46h1v1h-1zM8 46h1v1h-1zM10 46h1v1h-1zM12 46h1v1h-1zM14 46h1v1h-1zM17 46h1v1h-1zM19 46h1v1h-1zM21 46h1v1h-1zM30 46h1v1h-1zM31 46h1v1h-1zM33 46h1v1h-1zM35 46h1v1h-1zM36 46h1v1h-1zM37 46h1v1h-1zM39 46h1v1h-1zM40 46h1v1h-1zM41 46h1v1h-1zM42 46h1v1h-1zM45 46h1v1h-1zM47 46h1v1h-1zM4 47h1v1h-1zM10 47h1v1h-1zM15 47h1v1h-1zM20 47h1v1h-1zM22 47h1v1h-1zM25 47h1v1h-1zM26 47h1v1h-1zM27 47h1v1h-1zM30 47h1v1h-1zM31 47h1v1h-1zM33 47h1v1h-1zM36 47h1v1h-1zM37 47h1v1h-1zM43 47h1v1h-1zM45 47h1v1h-1zM46 47h1v1h-1zM4 48h1v1h-1zM5 48h1v1h-1zM6 48h1v1h-1zM7 48h1v1h-1zM8 48h1v1h-1zM9 48h1v1h-1zM10 48h1v1h-1zM12 48h1v1h-1zM13 48h1v1h-1zM14 48h1v1h-1zM17 48h1v1h-1zM18 48h1v1h-1zM21 48h1v1h-1zM22 48h1v1h-1zM23 48h1v1h-1zM25 48h1v1h-1zM26 48h1v1h-1zM27 48h1v1h-1zM28 48h1v1h-1zM29 48h1v1h-1zM31 48h1v1h-1zM33 48h1v1h-1zM34 48h1v1h-1zM35 48h1v1h-1zM38 48h1v1h-1zM43 48h1v1h-1zM44 48h1v1h-1zM45 48h1v1h-1zM46 48h1v1h-1zM47 48h1v1h-1z" />
            </svg>
            <small>Scan to Save Contact</small>
          </div>
        </div>
      </footer>

      <button
        type="button"
        className="fab"
        aria-label={t.fabLabel}
        onClick={openFab}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M12.04 2c-5.46 0-9.91 4.43-9.91 9.9 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.9-4.44 9.9-9.9C21.95 6.44 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.8-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.48-1.38-1.73-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.76-1.85-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.22.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74 1.75.76 2.22.76 2.64.68.4-.08 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.17-.47-.29z"
          />
        </svg>
      </button>

      {modal === "how" ? (
        <GlassModal title={t.howTitle} onClose={closeModal}>
          <ol className="how-steps">
            {t.howSteps.map((step, index) => (
              <li key={step.title} data-reveal style={{ "--reveal-delay": `${index * 90}ms` }}>
                <strong>{step.title}</strong>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </GlassModal>
      ) : null}

      {modal === "about" ? (
        <GlassModal title={t.aboutTitle} onClose={closeModal}>
          <p className="modal-prose" data-reveal>
            {aboutText || t.brandIntro}
          </p>
          <OwnerBlock
            heading={t.ownedManagedBy}
            names={ownerNames}
            numbers={whatsappNumbers}
          />
          <SocialLinks t={t} />
        </GlassModal>
      ) : null}

      {modal === "contact" ? (
        <GlassModal title={t.contactTitle} onClose={closeModal}>
          <div className="contact-details">
            <OwnerBlock
              heading={t.ownedManagedBy}
              names={ownerNames}
            />
            <ul>
              {whatsappNumbers.map((num) => (
                <li key={num}>
                  <span>{t.contactPhone}</span>
                  <a href={`https://wa.me/${String(num).replace(/\D/g, "")}`}>
                    {formatWhatsAppDisplay(num)}
                  </a>
                </li>
              ))}
              <li>
                <span>{t.contactEmail}</span>
                <a href={`mailto:${complaintEmail}`}>{complaintEmail}</a>
              </li>
            </ul>
            <button type="button" className="btn btn-whatsapp" onClick={openFab}>
              {t.fabLabel}
            </button>
          </div>
        </GlassModal>
      ) : null}

      {modal === "complaint" ? (
        <GlassModal title={t.complaintTitle} onClose={closeModal} wide>
          <p className="modal-prose complaint-modal-lead">{t.complaintLead}</p>
          <ComplaintForm t={t} />
        </GlassModal>
      ) : null}

      <AdminPanel open={adminOpen} onClose={() => setAdminOpen(false)} t={t} />
    </div>
  );
}
