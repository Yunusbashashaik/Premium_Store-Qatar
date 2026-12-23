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
              <rect width="53" height="53" fill="#fff" />
              <path fill="#000" d="M4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM12 4h1v1h-1zM14 4h1v1h-1zM19 4h1v1h-1zM24 4h1v1h-1zM25 4h1v1h-1zM27 4h1v1h-1zM28 4h1v1h-1zM30 4h1v1h-1zM32 4h1v1h-1zM34 4h1v1h-1zM35 4h1v1h-1zM40 4h1v1h-1zM42 4h1v1h-1zM43 4h1v1h-1zM44 4h1v1h-1zM45 4h1v1h-1zM46 4h1v1h-1zM47 4h1v1h-1zM48 4h1v1h-1zM4 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM19 5h1v1h-1zM20 5h1v1h-1zM22 5h1v1h-1zM24 5h1v1h-1zM25 5h1v1h-1zM26 5h1v1h-1zM28 5h1v1h-1zM29 5h1v1h-1zM30 5h1v1h-1zM31 5h1v1h-1zM34 5h1v1h-1zM36 5h1v1h-1zM39 5h1v1h-1zM42 5h1v1h-1zM48 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM16 6h1v1h-1zM17 6h1v1h-1zM19 6h1v1h-1zM21 6h1v1h-1zM26 6h1v1h-1zM28 6h1v1h-1zM29 6h1v1h-1zM31 6h1v1h-1zM37 6h1v1h-1zM39 6h1v1h-1zM42 6h1v1h-1zM44 6h1v1h-1zM45 6h1v1h-1zM46 6h1v1h-1zM48 6h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM16 7h1v1h-1zM17 7h1v1h-1zM18 7h1v1h-1zM20 7h1v1h-1zM22 7h1v1h-1zM23 7h1v1h-1zM25 7h1v1h-1zM26 7h1v1h-1zM28 7h1v1h-1zM29 7h1v1h-1zM30 7h1v1h-1zM31 7h1v1h-1zM32 7h1v1h-1zM33 7h1v1h-1zM35 7h1v1h-1zM36 7h1v1h-1zM37 7h1v1h-1zM39 7h1v1h-1zM40 7h1v1h-1zM42 7h1v1h-1zM44 7h1v1h-1zM45 7h1v1h-1zM46 7h1v1h-1zM48 7h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM16 8h1v1h-1zM17 8h1v1h-1zM19 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM27 8h1v1h-1zM28 8h1v1h-1zM30 8h1v1h-1zM32 8h1v1h-1zM33 8h1v1h-1zM34 8h1v1h-1zM35 8h1v1h-1zM36 8h1v1h-1zM37 8h1v1h-1zM38 8h1v1h-1zM39 8h1v1h-1zM40 8h1v1h-1zM42 8h1v1h-1zM44 8h1v1h-1zM45 8h1v1h-1zM46 8h1v1h-1zM48 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM14 9h1v1h-1zM16 9h1v1h-1zM20 9h1v1h-1zM24 9h1v1h-1zM28 9h1v1h-1zM29 9h1v1h-1zM32 9h1v1h-1zM33 9h1v1h-1zM34 9h1v1h-1zM42 9h1v1h-1zM48 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM32 10h1v1h-1zM34 10h1v1h-1zM36 10h1v1h-1zM38 10h1v1h-1zM40 10h1v1h-1zM42 10h1v1h-1zM43 10h1v1h-1zM44 10h1v1h-1zM45 10h1v1h-1zM46 10h1v1h-1zM47 10h1v1h-1zM48 10h1v1h-1zM17 11h1v1h-1zM19 11h1v1h-1zM23 11h1v1h-1zM24 11h1v1h-1zM28 11h1v1h-1zM36 11h1v1h-1zM39 11h1v1h-1zM4 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM12 12h1v1h-1zM14 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM21 12h1v1h-1zM24 12h1v1h-1zM25 12h1v1h-1zM26 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM29 12h1v1h-1zM30 12h1v1h-1zM32 12h1v1h-1zM33 12h1v1h-1zM34 12h1v1h-1zM38 12h1v1h-1zM39 12h1v1h-1zM40 12h1v1h-1zM41 12h1v1h-1zM44 12h1v1h-1zM46 12h1v1h-1zM47 12h1v1h-1zM48 12h1v1h-1zM4 13h1v1h-1zM7 13h1v1h-1zM9 13h1v1h-1zM12 13h1v1h-1zM13 13h1v1h-1zM14 13h1v1h-1zM18 13h1v1h-1zM19 13h1v1h-1zM20 13h1v1h-1zM22 13h1v1h-1zM23 13h1v1h-1zM27 13h1v1h-1zM28 13h1v1h-1zM30 13h1v1h-1zM31 13h1v1h-1zM33 13h1v1h-1zM34 13h1v1h-1zM36 13h1v1h-1zM37 13h1v1h-1zM38 13h1v1h-1zM39 13h1v1h-1zM40 13h1v1h-1zM42 13h1v1h-1zM45 13h1v1h-1zM48 13h1v1h-1zM4 14h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM8 14h1v1h-1zM9 14h1v1h-1zM10 14h1v1h-1zM12 14h1v1h-1zM15 14h1v1h-1zM19 14h1v1h-1zM21 14h1v1h-1zM23 14h1v1h-1zM24 14h1v1h-1zM27 14h1v1h-1zM28 14h1v1h-1zM29 14h1v1h-1zM32 14h1v1h-1zM34 14h1v1h-1zM35 14h1v1h-1zM36 14h1v1h-1zM39 14h1v1h-1zM41 14h1v1h-1zM44 14h1v1h-1zM45 14h1v1h-1zM47 14h1v1h-1zM48 14h1v1h-1zM4 15h1v1h-1zM6 15h1v1h-1zM12 15h1v1h-1zM13 15h1v1h-1zM16 15h1v1h-1zM21 15h1v1h-1zM26 15h1v1h-1zM28 15h1v1h-1zM30 15h1v1h-1zM32 15h1v1h-1zM33 15h1v1h-1zM34 15h1v1h-1zM36 15h1v1h-1zM38 15h1v1h-1zM39 15h1v1h-1zM44 15h1v1h-1zM46 15h1v1h-1zM48 15h1v1h-1zM4 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM7 16h1v1h-1zM10 16h1v1h-1zM12 16h1v1h-1zM15 16h1v1h-1zM17 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM22 16h1v1h-1zM24 16h1v1h-1zM27 16h1v1h-1zM28 16h1v1h-1zM29 16h1v1h-1zM30 16h1v1h-1zM33 16h1v1h-1zM36 16h1v1h-1zM37 16h1v1h-1zM38 16h1v1h-1zM39 16h1v1h-1zM42 16h1v1h-1zM43 16h1v1h-1zM44 16h1v1h-1zM47 16h1v1h-1zM48 16h1v1h-1zM5 17h1v1h-1zM7 17h1v1h-1zM8 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM12 17h1v1h-1zM13 17h1v1h-1zM14 17h1v1h-1zM17 17h1v1h-1zM21 17h1v1h-1zM22 17h1v1h-1zM23 17h1v1h-1zM24 17h1v1h-1zM25 17h1v1h-1zM26 17h1v1h-1zM27 17h1v1h-1zM30 17h1v1h-1zM32 17h1v1h-1zM33 17h1v1h-1zM34 17h1v1h-1zM36 17h1v1h-1zM37 17h1v1h-1zM40 17h1v1h-1zM42 17h1v1h-1zM44 17h1v1h-1zM46 17h1v1h-1zM7 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM15 18h1v1h-1zM18 18h1v1h-1zM19 18h1v1h-1zM22 18h1v1h-1zM24 18h1v1h-1zM25 18h1v1h-1zM28 18h1v1h-1zM29 18h1v1h-1zM30 18h1v1h-1zM34 18h1v1h-1zM35 18h1v1h-1zM36 18h1v1h-1zM38 18h1v1h-1zM39 18h1v1h-1zM40 18h1v1h-1zM42 18h1v1h-1zM44 18h1v1h-1zM45 18h1v1h-1zM47 18h1v1h-1zM5 19h1v1h-1zM6 19h1v1h-1zM7 19h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM14 19h1v1h-1zM16 19h1v1h-1zM17 19h1v1h-1zM19 19h1v1h-1zM20 19h1v1h-1zM21 19h1v1h-1zM24 19h1v1h-1zM25 19h1v1h-1zM27 19h1v1h-1zM29 19h1v1h-1zM32 19h1v1h-1zM33 19h1v1h-1zM34 19h1v1h-1zM35 19h1v1h-1zM36 19h1v1h-1zM37 19h1v1h-1zM38 19h1v1h-1zM40 19h1v1h-1zM43 19h1v1h-1zM45 19h1v1h-1zM46 19h1v1h-1zM47 19h1v1h-1zM48 19h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM11 20h1v1h-1zM12 20h1v1h-1zM17 20h1v1h-1zM19 20h1v1h-1zM22 20h1v1h-1zM24 20h1v1h-1zM25 20h1v1h-1zM27 20h1v1h-1zM30 20h1v1h-1zM34 20h1v1h-1zM35 20h1v1h-1zM36 20h1v1h-1zM37 20h1v1h-1zM39 20h1v1h-1zM40 20h1v1h-1zM41 20h1v1h-1zM43 20h1v1h-1zM45 20h1v1h-1zM47 20h1v1h-1zM48 20h1v1h-1zM9 21h1v1h-1zM12 21h1v1h-1zM14 21h1v1h-1zM15 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM21 21h1v1h-1zM25 21h1v1h-1zM29 21h1v1h-1zM31 21h1v1h-1zM34 21h1v1h-1zM36 21h1v1h-1zM37 21h1v1h-1zM38 21h1v1h-1zM40 21h1v1h-1zM43 21h1v1h-1zM46 21h1v1h-1zM47 21h1v1h-1zM48 21h1v1h-1zM6 22h1v1h-1zM7 22h1v1h-1zM8 22h1v1h-1zM10 22h1v1h-1zM11 22h1v1h-1zM12 22h1v1h-1zM13 22h1v1h-1zM16 22h1v1h-1zM17 22h1v1h-1zM19 22h1v1h-1zM20 22h1v1h-1zM21 22h1v1h-1zM22 22h1v1h-1zM26 22h1v1h-1zM27 22h1v1h-1zM28 22h1v1h-1zM29 22h1v1h-1zM30 22h1v1h-1zM31 22h1v1h-1zM32 22h1v1h-1zM34 22h1v1h-1zM35 22h1v1h-1zM37 22h1v1h-1zM38 22h1v1h-1zM43 22h1v1h-1zM46 22h1v1h-1zM48 22h1v1h-1zM4 23h1v1h-1zM5 23h1v1h-1zM6 23h1v1h-1zM11 23h1v1h-1zM12 23h1v1h-1zM13 23h1v1h-1zM15 23h1v1h-1zM16 23h1v1h-1zM19 23h1v1h-1zM20 23h1v1h-1zM22 23h1v1h-1zM24 23h1v1h-1zM27 23h1v1h-1zM31 23h1v1h-1zM33 23h1v1h-1zM35 23h1v1h-1zM36 23h1v1h-1zM37 23h1v1h-1zM40 23h1v1h-1zM44 23h1v1h-1zM46 23h1v1h-1zM48 23h1v1h-1zM4 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM10 24h1v1h-1zM11 24h1v1h-1zM12 24h1v1h-1zM17 24h1v1h-1zM18 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1zM25 24h1v1h-1zM26 24h1v1h-1zM27 24h1v1h-1zM28 24h1v1h-1zM29 24h1v1h-1zM30 24h1v1h-1zM32 24h1v1h-1zM33 24h1v1h-1zM34 24h1v1h-1zM37 24h1v1h-1zM38 24h1v1h-1zM40 24h1v1h-1zM41 24h1v1h-1zM42 24h1v1h-1zM43 24h1v1h-1zM44 24h1v1h-1zM45 24h1v1h-1zM47 24h1v1h-1zM4 25h1v1h-1zM8 25h1v1h-1zM12 25h1v1h-1zM13 25h1v1h-1zM14 25h1v1h-1zM15 25h1v1h-1zM16 25h1v1h-1zM17 25h1v1h-1zM21 25h1v1h-1zM23 25h1v1h-1zM24 25h1v1h-1zM28 25h1v1h-1zM29 25h1v1h-1zM34 25h1v1h-1zM35 25h1v1h-1zM38 25h1v1h-1zM40 25h1v1h-1zM44 25h1v1h-1zM45 25h1v1h-1zM46 25h1v1h-1zM5 26h1v1h-1zM6 26h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM12 26h1v1h-1zM13 26h1v1h-1zM15 26h1v1h-1zM16 26h1v1h-1zM21 26h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1zM24 26h1v1h-1zM26 26h1v1h-1zM28 26h1v1h-1zM30 26h1v1h-1zM31 26h1v1h-1zM32 26h1v1h-1zM33 26h1v1h-1zM34 26h1v1h-1zM36 26h1v1h-1zM38 26h1v1h-1zM40 26h1v1h-1zM42 26h1v1h-1zM44 26h1v1h-1zM46 26h1v1h-1zM47 26h1v1h-1zM48 26h1v1h-1zM4 27h1v1h-1zM5 27h1v1h-1zM6 27h1v1h-1zM7 27h1v1h-1zM8 27h1v1h-1zM12 27h1v1h-1zM13 27h1v1h-1zM15 27h1v1h-1zM16 27h1v1h-1zM17 27h1v1h-1zM18 27h1v1h-1zM19 27h1v1h-1zM22 27h1v1h-1zM23 27h1v1h-1zM24 27h1v1h-1zM28 27h1v1h-1zM30 27h1v1h-1zM32 27h1v1h-1zM33 27h1v1h-1zM34 27h1v1h-1zM35 27h1v1h-1zM38 27h1v1h-1zM39 27h1v1h-1zM40 27h1v1h-1zM44 27h1v1h-1zM46 27h1v1h-1zM47 27h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM6 28h1v1h-1zM8 28h1v1h-1zM9 28h1v1h-1zM10 28h1v1h-1zM11 28h1v1h-1zM12 28h1v1h-1zM13 28h1v1h-1zM14 28h1v1h-1zM15 28h1v1h-1zM16 28h1v1h-1zM21 28h1v1h-1zM22 28h1v1h-1zM23 28h1v1h-1zM24 28h1v1h-1zM25 28h1v1h-1zM26 28h1v1h-1zM27 28h1v1h-1zM28 28h1v1h-1zM29 28h1v1h-1zM32 28h1v1h-1zM33 28h1v1h-1zM34 28h1v1h-1zM36 28h1v1h-1zM37 28h1v1h-1zM40 28h1v1h-1zM41 28h1v1h-1zM42 28h1v1h-1zM43 28h1v1h-1zM44 28h1v1h-1zM45 28h1v1h-1zM46 28h1v1h-1zM48 28h1v1h-1zM4 29h1v1h-1zM7 29h1v1h-1zM8 29h1v1h-1zM13 29h1v1h-1zM15 29h1v1h-1zM16 29h1v1h-1zM17 29h1v1h-1zM18 29h1v1h-1zM21 29h1v1h-1zM22 29h1v1h-1zM23 29h1v1h-1zM29 29h1v1h-1zM30 29h1v1h-1zM31 29h1v1h-1zM33 29h1v1h-1zM34 29h1v1h-1zM37 29h1v1h-1zM42 29h1v1h-1zM43 29h1v1h-1zM45 29h1v1h-1zM46 29h1v1h-1zM47 29h1v1h-1zM48 29h1v1h-1zM4 30h1v1h-1zM5 30h1v1h-1zM7 30h1v1h-1zM8 30h1v1h-1zM9 30h1v1h-1zM10 30h1v1h-1zM12 30h1v1h-1zM13 30h1v1h-1zM15 30h1v1h-1zM18 30h1v1h-1zM19 30h1v1h-1zM21 30h1v1h-1zM23 30h1v1h-1zM25 30h1v1h-1zM27 30h1v1h-1zM30 30h1v1h-1zM31 30h1v1h-1zM34 30h1v1h-1zM35 30h1v1h-1zM36 30h1v1h-1zM37 30h1v1h-1zM38 30h1v1h-1zM40 30h1v1h-1zM41 30h1v1h-1zM43 30h1v1h-1zM45 30h1v1h-1zM46 30h1v1h-1zM5 31h1v1h-1zM6 31h1v1h-1zM12 31h1v1h-1zM13 31h1v1h-1zM14 31h1v1h-1zM15 31h1v1h-1zM16 31h1v1h-1zM22 31h1v1h-1zM23 31h1v1h-1zM25 31h1v1h-1zM26 31h1v1h-1zM28 31h1v1h-1zM30 31h1v1h-1zM32 31h1v1h-1zM33 31h1v1h-1zM34 31h1v1h-1zM38 31h1v1h-1zM40 31h1v1h-1zM42 31h1v1h-1zM44 31h1v1h-1zM45 31h1v1h-1zM46 31h1v1h-1zM4 32h1v1h-1zM6 32h1v1h-1zM10 32h1v1h-1zM12 32h1v1h-1zM13 32h1v1h-1zM14 32h1v1h-1zM15 32h1v1h-1zM17 32h1v1h-1zM21 32h1v1h-1zM22 32h1v1h-1zM24 32h1v1h-1zM27 32h1v1h-1zM29 32h1v1h-1zM30 32h1v1h-1zM31 32h1v1h-1zM33 32h1v1h-1zM34 32h1v1h-1zM35 32h1v1h-1zM36 32h1v1h-1zM38 32h1v1h-1zM39 32h1v1h-1zM43 32h1v1h-1zM47 32h1v1h-1zM4 33h1v1h-1zM5 33h1v1h-1zM6 33h1v1h-1zM7 33h1v1h-1zM8 33h1v1h-1zM13 33h1v1h-1zM15 33h1v1h-1zM19 33h1v1h-1zM22 33h1v1h-1zM24 33h1v1h-1zM25 33h1v1h-1zM29 33h1v1h-1zM33 33h1v1h-1zM34 33h1v1h-1zM35 33h1v1h-1zM37 33h1v1h-1zM38 33h1v1h-1zM39 33h1v1h-1zM42 33h1v1h-1zM43 33h1v1h-1zM44 33h1v1h-1zM45 33h1v1h-1zM47 33h1v1h-1zM48 33h1v1h-1zM4 34h1v1h-1zM6 34h1v1h-1zM8 34h1v1h-1zM10 34h1v1h-1zM11 34h1v1h-1zM12 34h1v1h-1zM17 34h1v1h-1zM18 34h1v1h-1zM19 34h1v1h-1zM21 34h1v1h-1zM24 34h1v1h-1zM25 34h1v1h-1zM26 34h1v1h-1zM27 34h1v1h-1zM28 34h1v1h-1zM29 34h1v1h-1zM31 34h1v1h-1zM33 34h1v1h-1zM34 34h1v1h-1zM35 34h1v1h-1zM36 34h1v1h-1zM37 34h1v1h-1zM40 34h1v1h-1zM42 34h1v1h-1zM44 34h1v1h-1zM45 34h1v1h-1zM46 34h1v1h-1zM47 34h1v1h-1zM48 34h1v1h-1zM4 35h1v1h-1zM5 35h1v1h-1zM7 35h1v1h-1zM8 35h1v1h-1zM11 35h1v1h-1zM12 35h1v1h-1zM13 35h1v1h-1zM19 35h1v1h-1zM20 35h1v1h-1zM21 35h1v1h-1zM25 35h1v1h-1zM27 35h1v1h-1zM34 35h1v1h-1zM35 35h1v1h-1zM36 35h1v1h-1zM37 35h1v1h-1zM39 35h1v1h-1zM42 35h1v1h-1zM44 35h1v1h-1zM45 35h1v1h-1zM46 35h1v1h-1zM6 36h1v1h-1zM9 36h1v1h-1zM10 36h1v1h-1zM14 36h1v1h-1zM15 36h1v1h-1zM16 36h1v1h-1zM17 36h1v1h-1zM18 36h1v1h-1zM19 36h1v1h-1zM20 36h1v1h-1zM21 36h1v1h-1zM24 36h1v1h-1zM25 36h1v1h-1zM26 36h1v1h-1zM29 36h1v1h-1zM32 36h1v1h-1zM35 36h1v1h-1zM38 36h1v1h-1zM40 36h1v1h-1zM41 36h1v1h-1zM47 36h1v1h-1zM4 37h1v1h-1zM5 37h1v1h-1zM6 37h1v1h-1zM12 37h1v1h-1zM14 37h1v1h-1zM15 37h1v1h-1zM17 37h1v1h-1zM18 37h1v1h-1zM19 37h1v1h-1zM20 37h1v1h-1zM21 37h1v1h-1zM22 37h1v1h-1zM23 37h1v1h-1zM24 37h1v1h-1zM25 37h1v1h-1zM27 37h1v1h-1zM30 37h1v1h-1zM31 37h1v1h-1zM32 37h1v1h-1zM33 37h1v1h-1zM34 37h1v1h-1zM35 37h1v1h-1zM36 37h1v1h-1zM37 37h1v1h-1zM38 37h1v1h-1zM40 37h1v1h-1zM41 37h1v1h-1zM44 37h1v1h-1zM46 37h1v1h-1zM8 38h1v1h-1zM10 38h1v1h-1zM15 38h1v1h-1zM17 38h1v1h-1zM18 38h1v1h-1zM20 38h1v1h-1zM21 38h1v1h-1zM25 38h1v1h-1zM27 38h1v1h-1zM29 38h1v1h-1zM32 38h1v1h-1zM34 38h1v1h-1zM35 38h1v1h-1zM37 38h1v1h-1zM40 38h1v1h-1zM41 38h1v1h-1zM42 38h1v1h-1zM44 38h1v1h-1zM47 38h1v1h-1zM48 38h1v1h-1zM5 39h1v1h-1zM6 39h1v1h-1zM7 39h1v1h-1zM8 39h1v1h-1zM11 39h1v1h-1zM13 39h1v1h-1zM16 39h1v1h-1zM17 39h1v1h-1zM18 39h1v1h-1zM21 39h1v1h-1zM25 39h1v1h-1zM26 39h1v1h-1zM27 39h1v1h-1zM28 39h1v1h-1zM31 39h1v1h-1zM33 39h1v1h-1zM39 39h1v1h-1zM42 39h1v1h-1zM44 39h1v1h-1zM45 39h1v1h-1zM46 39h1v1h-1zM48 39h1v1h-1zM4 40h1v1h-1zM7 40h1v1h-1zM8 40h1v1h-1zM10 40h1v1h-1zM12 40h1v1h-1zM15 40h1v1h-1zM17 40h1v1h-1zM20 40h1v1h-1zM22 40h1v1h-1zM24 40h1v1h-1zM25 40h1v1h-1zM26 40h1v1h-1zM27 40h1v1h-1zM28 40h1v1h-1zM30 40h1v1h-1zM31 40h1v1h-1zM32 40h1v1h-1zM33 40h1v1h-1zM36 40h1v1h-1zM37 40h1v1h-1zM39 40h1v1h-1zM40 40h1v1h-1zM41 40h1v1h-1zM42 40h1v1h-1zM43 40h1v1h-1zM44 40h1v1h-1zM47 40h1v1h-1zM48 40h1v1h-1zM12 41h1v1h-1zM15 41h1v1h-1zM22 41h1v1h-1zM23 41h1v1h-1zM24 41h1v1h-1zM28 41h1v1h-1zM29 41h1v1h-1zM30 41h1v1h-1zM32 41h1v1h-1zM33 41h1v1h-1zM34 41h1v1h-1zM35 41h1v1h-1zM37 41h1v1h-1zM40 41h1v1h-1zM44 41h1v1h-1zM45 41h1v1h-1zM46 41h1v1h-1zM4 42h1v1h-1zM5 42h1v1h-1zM6 42h1v1h-1zM7 42h1v1h-1zM8 42h1v1h-1zM9 42h1v1h-1zM10 42h1v1h-1zM12 42h1v1h-1zM13 42h1v1h-1zM15 42h1v1h-1zM16 42h1v1h-1zM20 42h1v1h-1zM22 42h1v1h-1zM24 42h1v1h-1zM26 42h1v1h-1zM28 42h1v1h-1zM34 42h1v1h-1zM38 42h1v1h-1zM39 42h1v1h-1zM40 42h1v1h-1zM42 42h1v1h-1zM44 42h1v1h-1zM45 42h1v1h-1zM4 43h1v1h-1zM10 43h1v1h-1zM12 43h1v1h-1zM13 43h1v1h-1zM14 43h1v1h-1zM17 43h1v1h-1zM18 43h1v1h-1zM19 43h1v1h-1zM20 43h1v1h-1zM21 43h1v1h-1zM22 43h1v1h-1zM23 43h1v1h-1zM24 43h1v1h-1zM28 43h1v1h-1zM30 43h1v1h-1zM32 43h1v1h-1zM33 43h1v1h-1zM34 43h1v1h-1zM35 43h1v1h-1zM37 43h1v1h-1zM38 43h1v1h-1zM39 43h1v1h-1zM40 43h1v1h-1zM44 43h1v1h-1zM45 43h1v1h-1zM46 43h1v1h-1zM47 43h1v1h-1zM48 43h1v1h-1zM4 44h1v1h-1zM6 44h1v1h-1zM7 44h1v1h-1zM8 44h1v1h-1zM10 44h1v1h-1zM12 44h1v1h-1zM14 44h1v1h-1zM15 44h1v1h-1zM16 44h1v1h-1zM18 44h1v1h-1zM19 44h1v1h-1zM20 44h1v1h-1zM21 44h1v1h-1zM24 44h1v1h-1zM25 44h1v1h-1zM26 44h1v1h-1zM27 44h1v1h-1zM28 44h1v1h-1zM29 44h1v1h-1zM34 44h1v1h-1zM36 44h1v1h-1zM37 44h1v1h-1zM39 44h1v1h-1zM40 44h1v1h-1zM41 44h1v1h-1zM42 44h1v1h-1zM43 44h1v1h-1zM44 44h1v1h-1zM45 44h1v1h-1zM46 44h1v1h-1zM4 45h1v1h-1zM6 45h1v1h-1zM7 45h1v1h-1zM8 45h1v1h-1zM10 45h1v1h-1zM12 45h1v1h-1zM13 45h1v1h-1zM20 45h1v1h-1zM21 45h1v1h-1zM22 45h1v1h-1zM23 45h1v1h-1zM26 45h1v1h-1zM27 45h1v1h-1zM31 45h1v1h-1zM33 45h1v1h-1zM34 45h1v1h-1zM38 45h1v1h-1zM39 45h1v1h-1zM40 45h1v1h-1zM42 45h1v1h-1zM43 45h1v1h-1zM45 45h1v1h-1zM46 45h1v1h-1zM48 45h1v1h-1zM4 46h1v1h-1zM6 46h1v1h-1zM7 46h1v1h-1zM8 46h1v1h-1zM10 46h1v1h-1zM13 46h1v1h-1zM14 46h1v1h-1zM15 46h1v1h-1zM18 46h1v1h-1zM22 46h1v1h-1zM24 46h1v1h-1zM26 46h1v1h-1zM27 46h1v1h-1zM29 46h1v1h-1zM31 46h1v1h-1zM32 46h1v1h-1zM37 46h1v1h-1zM38 46h1v1h-1zM40 46h1v1h-1zM43 46h1v1h-1zM44 46h1v1h-1zM48 46h1v1h-1zM4 47h1v1h-1zM10 47h1v1h-1zM13 47h1v1h-1zM14 47h1v1h-1zM15 47h1v1h-1zM18 47h1v1h-1zM20 47h1v1h-1zM23 47h1v1h-1zM24 47h1v1h-1zM26 47h1v1h-1zM29 47h1v1h-1zM33 47h1v1h-1zM35 47h1v1h-1zM38 47h1v1h-1zM41 47h1v1h-1zM42 47h1v1h-1zM43 47h1v1h-1zM45 47h1v1h-1zM46 47h1v1h-1zM47 47h1v1h-1zM48 47h1v1h-1zM4 48h1v1h-1zM5 48h1v1h-1zM6 48h1v1h-1zM7 48h1v1h-1zM8 48h1v1h-1zM9 48h1v1h-1zM10 48h1v1h-1zM12 48h1v1h-1zM13 48h1v1h-1zM16 48h1v1h-1zM17 48h1v1h-1zM21 48h1v1h-1zM22 48h1v1h-1zM25 48h1v1h-1zM27 48h1v1h-1zM28 48h1v1h-1zM31 48h1v1h-1zM32 48h1v1h-1zM33 48h1v1h-1zM34 48h1v1h-1zM37 48h1v1h-1zM38 48h1v1h-1zM41 48h1v1h-1zM43 48h1v1h-1zM44 48h1v1h-1z" />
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
