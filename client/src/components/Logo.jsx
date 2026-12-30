import { useSettings } from "../context/SettingsContext.jsx";
import { localizedDesignText } from "@shared/websiteDesign.js";
const logoSrc = `${import.meta.env.BASE_URL || "/"}logo.jpg`;

export default function Logo({ className = "", showTagline = false, lang = typeof document !== "undefined" ? document.documentElement.lang : "en", headerLogo = false }) {
  const { settings } = useSettings();
  const designHeader = settings.websiteDesign?.overrides?.header;
  const customName = localizedDesignText(designHeader,"name",lang,"");
  return (
    <span className={`brand-logo ${className}`.trim()}>
      <span className="brand-mark-wrap" aria-hidden="true"><img className="brand-mark brand-mark-img" src={designHeader?.logo || logoSrc} alt="" width="48" height="48" decoding="async" /></span>
      {!(headerLogo && designHeader?.brandName==="hide") && <span className="brand-text">
        <span className="brand-wordmark">{customName || <>
          PREMIUM <span>STORE</span></>}
        </span>
        {showTagline ? (
          <span className="brand-tagline">Stream More Pay Less</span>
        ) : null}
      </span>}
    </span>
  );
}
