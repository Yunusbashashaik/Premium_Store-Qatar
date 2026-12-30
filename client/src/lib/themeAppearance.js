import { CARD_THEMES, DEFAULT_CARD_THEME, normalizeCardTheme, normalizeFooterTheme, isOriginalTheme, isCardBackgroundField, CARD_ADVANCED_RANGES } from "@shared/themeCustomization.js";

function cardTuning(theme) {
  const active=[];const style={};
  for(const key of Object.keys(CARD_ADVANCED_RANGES)) {
    if(!theme[key])continue;
    active.push(key);
    style["--tuned-"+key]=theme[key]+(["cardShadowStrength","imageBackgroundOpacity"].includes(key)?"%":"px");
  }
  for(const key of ["imageFit","textAlign"])if(theme[key]!=="theme"){active.push(key);style["--tuned-"+key]=theme[key];}
  for(const key of ["text","price","button"])if(theme[key+"ColorMode"]==="custom"){
    active.push(key+"Color");style["--tuned-"+key+"Color"]=theme[key+"Color"];
  }
  if(theme.buttonColorMode==="custom"){
    const rgb=theme.buttonColor.slice(1).match(/../g).map(p=>parseInt(p,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    const lum=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    style["--tuned-buttonInk"]=lum>.179?"#111111":"#ffffff";
  }
  return {"data-card-tuned":active.join(" "),style};
}
export function cardAppearance(value) {
  const theme = normalizeCardTheme(value);
  const tuning=cardTuning(theme);
  const palette = CARD_THEMES.find(item => item.id === theme.theme).colors;
  const changed = Object.keys(DEFAULT_CARD_THEME).some(key => isCardBackgroundField(key) && theme[key] !== DEFAULT_CARD_THEME[key]);
  const accent = theme.color === "theme" ? theme.colorValue : "var(--brand)";
  const p1 = theme.theme === "original" ? accent : palette[0];
  const p2 = theme.theme === "original" ? accent : palette[1];
  return {
    "data-card-custom": String(changed), "data-card-theme": theme.theme,
    "data-card-tuned":tuning["data-card-tuned"],
    "data-card-layout": theme.layout, "data-card-size": theme.sizeMode,
    "data-card-motion": String(theme.animation), "data-card-glow": String(theme.glow && theme.glowStrength>0),
    "data-card-hover": String(theme.hover), "data-card-button": theme.button,
    style: {
      ...tuning.style,
      "--custom-card-width": theme.width + "px", "--custom-card-height": theme.height + "px",
      "--theme-card-accent": accent, "--theme-card-primary": p1, "--theme-card-secondary": p2,
      "--theme-card-duration": { slow: "24s", normal: "13s", fast: "6s" }[theme.speed],
      "--theme-card-intensity": Math.min(1, theme.intensity / 100) * (0.35 + theme.brightness / 150),
      "--theme-card-brightness": Math.round(8 + theme.brightness * 0.33) + "%",
      "--theme-card-blur": theme.blur + "px",
      "--theme-card-glow": theme.glowStrength / 100,
      "--theme-card-glow-radius": 3 + theme.glowStrength * 0.22 + "px",
      "--theme-card-transparency": (100-theme.transparency) / 500,
      "--theme-card-tint": (72 - theme.transparency * .56) + "%",
      "--theme-card-sheen": Math.min(1, theme.intensity / 100) * (0.05 + theme.brightness / 500),
    },
  };
}
export function cardGridAppearance(value) {
  const theme = normalizeCardTheme(value);
  const tuning=cardTuning(theme);
  return {
    "data-card-layout": theme.layout, "data-card-size": theme.sizeMode, "data-card-tuned":tuning["data-card-tuned"],
    style: { ...tuning.style,"--custom-card-width": theme.width + "px", "--custom-card-height": theme.height + "px" },
  };
}
export function footerAppearance(value) {
  const theme = normalizeFooterTheme(value);
  return {
    "data-footer-custom": String(!isOriginalTheme("footerTheme", theme)),
    "data-footer-theme": theme.theme, "data-footer-motion": String(theme.animation),
    "data-footer-density": theme.density, "data-footer-developer": String(theme.developer),
    style: {
      "--footer-theme-primary": theme.primary, "--footer-theme-secondary": theme.secondary,
      "--footer-theme-duration": { slow: "22s", normal: "11s", fast: "6s" }[theme.speed],
      "--footer-theme-intensity": theme.intensity / 100,
      "--footer-theme-glow": theme.glow / 10 + "px",
      "--footer-theme-brightness": 8 + theme.brightness * 0.36 + "%",
      "--footer-theme-size": { small: .76, medium: 1, large: 1.25 }[theme.size],
    },
  };
}
