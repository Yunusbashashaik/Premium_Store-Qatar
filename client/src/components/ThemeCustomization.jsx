import AdvancedWebsiteDesign from "./AdvancedWebsiteDesign.jsx";
import { UiIcon } from "./UiIcon.jsx";
import { useEffect, useState } from "react";
import {
  CARD_THEMES, FOOTER_THEMES, CARD_BORDER_GLOW_STYLES, CARD_ADVANCED_RANGES, DEFAULT_CARD_THEME, DEFAULT_FOOTER_THEME, isCardBackgroundField,
  normalizeCardTheme, normalizeFooterTheme,
} from "@shared/themeCustomization.js";
import { DEFAULT_BUTTON_HOVER, normalizeButtonHover } from "@shared/buttonHover.js";
import ButtonHoverSettings from "./ButtonHoverSettings.jsx";
import WebsiteThemeSettings from "./WebsiteThemeSettings.jsx";
import { DEFAULT_WEBSITE_THEME, normalizeWebsiteTheme } from "@shared/websiteTheme.js";
import { isExpiredOffer } from "@shared/offers.js";
import { cardGridAppearance, footerAppearance } from "../lib/themeAppearance.js";
import ServiceCard from "./ServiceCard.jsx";
import FooterAtmosphere from "./FooterAtmosphere.jsx";
import Logo from "./Logo.jsx";
import "./theme-customization.css";

const choose = (lang,en,ar) => lang === "ar" ? ar : en;
const speeds = [["slow","Slow","بطيء"],["normal","Normal","عادي"],["fast","Fast","سريع"]];
const sizes = [["small","Small","صغير"],["medium","Medium","متوسط"],["large","Large","كبير"]];
const densities = [["low","Low","منخفض"],["medium","Medium","متوسط"],["high","High","مرتفع"]];
const layouts = [["vertical","Vertical","عمودي"],["horizontal","Horizontal","أفقي"]];
const sizeModes = [["auto","Original auto size","الحجم الأصلي التلقائي"],["custom","Custom width and height","عرض وارتفاع مخصصان"]];
const modes = [["brand","Brand-specific","لون العلامة التجارية"],["theme","Theme colour","لون التصميم"]];
const buttons = [["glass","Glass","زجاجي"],["gradient","Gradient","متدرج"],["solid","Solid","لون ثابت"]];
const opts = themes => themes.map(({id,en,ar})=>[id,en,ar]);
const autoField=(key,en,ar,unit="px")=>[key,en,ar,"autoRange",...CARD_ADVANCED_RANGES[key],unit];
const themeColors=[["theme","Theme default","لون التصميم"],["custom","Custom colour","لون مخصص"]];
const cardFields = [
  ["theme","Background theme","تصميم الخلفية","select",opts(CARD_THEMES)],
  ["layout","Card layout","اتجاه البطاقة","select",layouts],
  ["sizeMode","Card size mode","وضع حجم البطاقة","select",sizeModes],
  ["width","Card width (px)","عرض البطاقة (بكسل)","number",160,560],
  ["height","Card height (px)","ارتفاع البطاقة (بكسل)","number",180,560],
  ["animation","Background animation","حركة الخلفية","toggle"],
  ["speed","Animation speed","سرعة الحركة","select",speeds],
  ["intensity","Animation intensity","شدة الحركة","range",0,100,"%"],
  ["brightness","Background brightness","سطوع الخلفية","range",0,100,"%"],
  ["blur","Background blur","ضبابية الخلفية","range",0,30,"px"],
  ["glow","Border glow","توهج الحدود","toggle"],
  ["glowStrength","Glow intensity","شدة التوهج","range",0,100,"%"],
  ["glowStyle","Border glow style","نمط توهج الحافة","select",opts(CARD_BORDER_GLOW_STYLES)],
  ["glowSpeed","Border glow speed","سرعة توهج الحافة","select",speeds],
  ["glowColorMode","Border glow colour mode","نمط لون توهج الحافة","select",[["theme","Theme colour","لون التصميم"],["custom","Custom colour","لون مخصص"]]],
  ["glowColor","Custom glow colour 1 (primary)","لون التوهج المخصص الأول","color"],
  ["glowColor2","Custom glow colour 2 (secondary)","لون التوهج المخصص الثاني","color"],
  ["glowColor3","Custom glow colour 3 (third)","لون التوهج المخصص الثالث","color"],
  ["color","Colour mode","نمط اللون","select",modes],
  ["colorValue","Custom theme colour","لون مخصص","color"],
  ["transparency","Glass transparency","شفافية الزجاج","range",0,100,"%"],
  ["hover","Hover animation","حركة عند المرور","toggle"],
  ["button","Button style","نمط الزر","select",buttons],
  autoField("cardRadius","Card corner radius","استدارة حواف البطاقة"),
  autoField("cardBorderWidth","Border thickness","سماكة الحافة"),
  autoField("cardPadding","Internal padding","الحشو الداخلي"),
  autoField("cardGapX","Horizontal card spacing","المسافة الأفقية"),
  autoField("cardGapY","Vertical card spacing","المسافة الرأسية"),
  autoField("cardShadowStrength","Card shadow strength","قوة ظل البطاقة","%"),
  autoField("imageSize","Service image size","حجم صورة الخدمة"),
  autoField("imageRadius","Image corner radius","استدارة حواف الصورة"),
  ["imageFit","Service image fit","احتواء الصورة","select",[["theme","Theme default","التصميم الافتراضي"],["contain","Contain full image","احتواء الصورة كاملة"],["cover","Cover frame","ملء الإطار"]]],
  autoField("imageBackgroundOpacity","Image frame background opacity","شفافية خلفية إطار الصورة","%"),
  ["textAlign","Text alignment","محاذاة النص","select",[["theme","Theme default","التصميم الافتراضي"],["left","Left","يسار"],["center","Centre","وسط"],["right","Right","يمين"]]],
  autoField("titleSize","Service title size","حجم اسم الخدمة"),
  autoField("descriptionSize","Service type / description size","حجم وصف نوع الخدمة"),
  autoField("priceSize","Price size","حجم السعر"),
  ["textColorMode","Text colour mode","نمط لون النص","select",themeColors],
  ["textColor","Custom text colour","لون النص المخصص","color"],
  ["priceColorMode","Price colour mode","نمط لون السعر","select",themeColors],
  ["priceColor","Custom price colour","لون السعر المخصص","color"],
  autoField("buttonRadius","Button corner radius","استدارة الزر"),
  autoField("buttonHeight","Button height","ارتفاع الزر"),
  autoField("buttonFontSize","Button text size","حجم نص الزر"),
  ["buttonColorMode","Button colour mode","نمط لون الزر","select",themeColors],
  ["buttonColor","Custom button colour","لون الزر المخصص","color"],
  autoField("badgeRadius","Badge corner radius","استدارة الشارة"),
  autoField("badgeFontSize","Badge text size","حجم نص الشارة"),
];
const CARD_GROUPS=[
  ["background","Background & animation","الخلفية والحركة",["theme","animation","speed","intensity","brightness","blur","color","colorValue","transparency","hover"]],
  ["layout","Layout & spacing","التخطيط والمسافات",["layout","sizeMode","width","height","cardRadius","cardBorderWidth","cardPadding","cardGapX","cardGapY","cardShadowStrength"]],
  ["glow","Rounded border glow","توهج الحواف المستديرة",["glow","glowStrength","glowStyle","glowSpeed","glowColorMode","glowColor","glowColor2","glowColor3"]],
  ["image","Service artwork","صورة الخدمة",["imageSize","imageRadius","imageFit","imageBackgroundOpacity"]],
  ["text","Typography & pricing","النص والأسعار",["textAlign","titleSize","descriptionSize","priceSize","textColorMode","textColor","priceColorMode","priceColor"]],
  ["button","Buttons","الأزرار",["button","buttonRadius","buttonHeight","buttonFontSize","buttonColorMode","buttonColor"]],
  ["badges","Offer & status badges","شارات العرض والحالة",["badgeRadius","badgeFontSize"]],
];
const footerFields = [
  ["theme","Footer animation theme","تصميم حركة التذييل","select",opts(FOOTER_THEMES)],
  ["animation","Footer animation","حركة التذييل","toggle"],
  ["speed","Animation speed","سرعة الحركة","select",speeds],
  ["intensity","Animation intensity","شدة الحركة","range",0,100,"%"],
  ["size","Wave size","حجم الموجة","select",sizes],
  ["density","Wave density","كثافة الموجة","select",densities],
  ["glow","Glow intensity","شدة التوهج","range",0,100,"%"],
  ["brightness","Background brightness","سطوع الخلفية","range",0,100,"%"],
  ["primary","Primary colour","اللون الأساسي","color"],
  ["secondary","Secondary colour","اللون الثانوي","color"],
  ["developer","Developer name animation","حركة اسم المطور","toggle"],
];

function NumberField({value,onChange,min,max,disabled,id}) {
  const [text,setText]=useState(String(value));
  useEffect(()=>{setText(String(value));},[value]);
  const valid = raw => raw!=="" && Number.isInteger(Number(raw)) && Number(raw)>=min && Number(raw)<=max;
  return <input id={id} type="number" min={min} max={max} step="1" inputMode="numeric"
    value={text} disabled={disabled} onChange={e=>{
      const raw=e.target.value;setText(raw);if(valid(raw))onChange(Number(raw));
    }} onBlur={()=>{
      if(text===""){setText(String(value));return;}
      const next=Math.max(min,Math.min(max,Math.round(Number(text)||min)));
      setText(String(next));if(next!==value)onChange(next);
    }} />;
}

function Field({field,section,value,change,lang,disabled,quick=false}) {
  const [key,en,ar,type,...args]=field;
  const id=`theme-${section}-${quick?"quick-":""}${key}`;
  const label=choose(lang,en,ar);
  const input=type==="select" ? <select id={id} value={value} onChange={e=>change(key,e.target.value)} disabled={disabled}>
    {args[0].map(([v,english,arabic])=><option key={v} value={v}>{choose(lang,english,arabic)}</option>)}
  </select> : type==="number" ? <NumberField id={id} value={value} onChange={v=>change(key,v)} min={args[0]} max={args[1]} disabled={disabled}/> :
    type==="toggle" ? <div className="theme-toggle"><input id={id} type="checkbox" checked={value} disabled={disabled} onChange={e=>change(key,e.target.checked)} /><span>{value?choose(lang,"ON","تشغيل"):choose(lang,"OFF","إيقاف")}</span></div> :
    type==="autoRange" ? <div className="theme-auto-range"><div className="theme-range"><input id={id} type="range" min="0" max={args[1]} step="1" value={value} disabled={disabled} onChange={e=>{const n=Number(e.target.value);change(key,n===0?0:Math.max(args[0],n));}}/><output htmlFor={id}>{value===0?choose(lang,"Default","افتراضي"):`${value}${args[2]}`}</output></div><button type="button" className="theme-auto-default" disabled={disabled||value===0} onClick={()=>change(key,0)}>{choose(lang,"Default","افتراضي")}</button></div> :
    type==="range" ? <div className="theme-range"><input id={id} type="range" min={args[0]} max={args[1]} step="1" value={value} disabled={disabled} onChange={e=>change(key,Number(e.target.value))}/><output htmlFor={id}>{value}{args[2]}</output></div> :
    <div className="theme-color"><input id={id} type="color" value={value} disabled={disabled} onChange={e=>change(key,e.target.value)}/><output htmlFor={id}>{value.toUpperCase()}</output></div>;
  return quick?<label htmlFor={id}>{label}{input}</label>:<div className="theme-control"><label htmlFor={id}>{label}</label>{input}</div>;
}
function Swatches({themes,selected,onSelect,lang,disabled}) {
  return <div className="theme-swatches">
    {themes.map(item=><button key={item.id} type="button" className="theme-swatch" aria-pressed={selected===item.id} disabled={disabled}
      onClick={()=>onSelect(item.id)}>
      <i aria-hidden="true" style={{background:`linear-gradient(145deg,${item.colors[0]},${item.colors[1]} 45%,#091427 85%)`}}/>
      {choose(lang,item.en,item.ar)}
    </button>)}
  </div>;
}

export default function ThemeCustomization({settings,services,t,lang,onSave,onUploadDesignAsset}) {
  const [tab,setTab]=useState("websiteTheme");
  const [siteTheme,setSiteTheme]=useState(()=>normalizeWebsiteTheme(settings.websiteTheme));
  const [savedSite,setSavedSite]=useState(()=>normalizeWebsiteTheme(settings.websiteTheme));
  const [card,setCard]=useState(()=>normalizeCardTheme(settings.cardTheme));
  const [savedCard,setSavedCard]=useState(()=>normalizeCardTheme(settings.cardTheme));
  const [footer,setFooter]=useState(()=>normalizeFooterTheme(settings.footerTheme));
  const [buttonHover,setButtonHover]=useState(()=>normalizeButtonHover(settings.buttonHover));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const samples=services.filter(service=>!isExpiredOffer(service)).slice(0,2);
  const activeSite=tab==="websiteTheme";
  const activeAdvanced=tab==="advancedDesign";
  const activeCard=tab==="cardTheme";
  const activeHover=tab==="buttonHover";
  function changeCard(key,value) {
    setCard(old=>{
      if(key==="theme"){
        const theme=CARD_THEMES.find(item=>item.id===value);
        if(!theme)return old;
        return {...old,theme:value,colorValue:value==="original"?DEFAULT_CARD_THEME.colorValue:theme.colors[0]};
      }
      return {...old,[key]:value,...(["width","height"].includes(key)?{sizeMode:"custom"}:{})};
    });
  }
  function changeFooter(key,value) {
    setFooter(old=>{
      if(key==="theme"){
        const theme=FOOTER_THEMES.find(item=>item.id===value);
        if(!theme)return old;
        return {...old,theme:value,primary:theme.colors[0],secondary:theme.colors[1]};
      }
      return {...old,[key]:value};
    });
  }
  async function persist(patch) {
    setBusy(true);setError("");
    try {
      const saved=await onSave(patch);
      // Preserve unsaved choices in the other tab.
      if(patch.cardTheme!==undefined){const next=normalizeCardTheme(saved.cardTheme);setCard(next);setSavedCard(next);}
      if(patch.footerTheme!==undefined)setFooter(normalizeFooterTheme(saved.footerTheme));
      if(patch.buttonHover!==undefined)setButtonHover(normalizeButtonHover(saved.buttonHover));
      if(patch.websiteTheme!==undefined){
        const next=normalizeWebsiteTheme(saved.websiteTheme);setSavedSite(next);
        if(patch.websiteTheme.theme!==undefined)setSiteTheme(next);
        else setSiteTheme(old=>({...old,...patch.websiteTheme}));
      }
      return saved;
    } catch(e) {setError(e.message || choose(lang,"Unable to save settings","تعذر حفظ الإعدادات"));}
    finally {setBusy(false);}
  }
  const overrideKey=activeCard?"cardOverride":"footerOverride";
  const changedCardFields=Object.keys(DEFAULT_CARD_THEME).filter(key=>card[key]!==savedCard[key]);
  const visualCardChange=changedCardFields.some(isCardBackgroundField);
  const independentDraft=savedSite.cardOverride||visualCardChange;
  const save=()=>persist({...(activeCard?{cardTheme:card}:{footerTheme:footer}),...((activeCard?visualCardChange:savedSite.theme!=="original")?{websiteTheme:{[overrideKey]:true}}:{})});
  const reset=()=>persist({...(activeCard?{cardTheme:{...DEFAULT_CARD_THEME}}:{footerTheme:{...DEFAULT_FOOTER_THEME}}),websiteTheme:{[overrideKey]:false}});
  const resetAll=()=>persist({cardTheme:{...DEFAULT_CARD_THEME},footerTheme:{...DEFAULT_FOOTER_THEME},buttonHover:DEFAULT_BUTTON_HOVER,websiteTheme:{...DEFAULT_WEBSITE_THEME}});
  return <section className="oman-theme-editor" aria-label={t.adminThemeTitle}>
    <div className="theme-topline">
      <p>{choose(lang,"Customize the whole website, cards, footer animation and button effects independently.","خصص تصميم البطاقات وحركة التذييل بشكل مستقل.")}</p>
      {!activeAdvanced&&<button className="btn btn-ghost" type="button" disabled={busy} onClick={resetAll}><UiIcon name="reset"/> {choose(lang,"Reset All","إعادة ضبط الكل")}</button>}
    </div>
    <p className="theme-hint">{choose(lang,"Reset applies the default for that section immediately. Other settings save only when you press Save & Apply.","تعيد إعادة الضبط التصميم الأصلي فوراً. تحفظ الإعدادات الأخرى عند الضغط على حفظ وتطبيق.")}</p>
    <div className="theme-tabs">
      <button type="button" className="btn btn-primary" disabled={busy} aria-pressed={activeSite} onClick={()=>setTab("websiteTheme")}><UiIcon name="palette"/> {choose(lang,"Website Theme","تصميم الموقع")}</button>
      <button type="button" className="btn btn-primary" disabled={busy} aria-pressed={activeCard} onClick={()=>setTab("cardTheme")}><UiIcon name="grid"/> {choose(lang,"Subscription Card Settings","إعدادات بطاقات الاشتراك")}</button>
      <button type="button" className="btn btn-primary" disabled={busy} aria-pressed={tab==="footerTheme"} onClick={()=>setTab("footerTheme")}><UiIcon name="wave"/> {choose(lang,"Footer Animation Settings","إعدادات حركة التذييل")}</button>
      <button type="button" className="btn btn-primary" disabled={busy} aria-pressed={activeHover} onClick={()=>setTab("buttonHover")}><UiIcon name="sparkles"/> {choose(lang,"Button Hover Effects","تأثيرات الأزرار")}</button>
      <button type="button" className="btn btn-primary" disabled={busy} aria-pressed={activeAdvanced} onClick={()=>setTab("advancedDesign")}><UiIcon name="palette"/> {choose(lang,"Advanced Website Customization","تخصيص الموقع المتقدم")}</button>
    </div>
    {error&&<p className="error-text" role="alert">{error}</p>}
    {activeAdvanced ? <AdvancedWebsiteDesign settings={settings} lang={lang} t={t} onSave={persist} onUploadDesignAsset={onUploadDesignAsset} onOpenTab={setTab}/> : activeSite ? <WebsiteThemeSettings value={siteTheme} onChange={setSiteTheme} lang={lang} busy={busy} t={t}
      onSave={()=>persist({websiteTheme:siteTheme})} onReset={()=>persist({websiteTheme:{...DEFAULT_WEBSITE_THEME}})}/> : activeHover ? <ButtonHoverSettings value={buttonHover} setValue={setButtonHover} lang={lang} busy={busy} t={t}
      onSave={()=>persist({buttonHover})} onReset={()=>persist({buttonHover:DEFAULT_BUTTON_HOVER})}/> : <div className="theme-settings-grid">
      <div className="theme-panel">
        <h2>{activeCard?choose(lang,"Subscription Card Settings","إعدادات بطاقات الاشتراك"):choose(lang,"Footer Animation Settings","إعدادات حركة التذييل")}</h2>
        {(activeCard||savedSite.theme!=="original")&&<p className="theme-hint">{choose(lang,"Saving visual settings activates its independent override. Changing border glow or dimensions preserves theme matching. Saving without changes also preserves matching. Reset returns this section to the selected website theme.","حفظ إعدادات التصميم يفعل التخصيص المستقل. تغيير توهج الحواف أو أبعاد البطاقات يحافظ على توافق التصميم. إعادة الضبط تعيد تصميم الموقع المحدد.")}</p>}
        <div className="theme-control-list">
          {activeCard?CARD_GROUPS.map(([id,en,ar,keys],index)=><details key={id} className="card-settings-group" open={index===0?true:undefined}>
            <summary><span>{choose(lang,en,ar)}</span><small>{keys.length} {choose(lang,"controls","إعدادات")}</small></summary>
            <div className="card-settings-group-body">
              {id==="glow"&&<p className="theme-hint">{choose(lang,"Theme colour mode uses three complementary colours automatically. Custom colour mode uses your three selected colours.","يستخدم نمط التصميم ثلاثة ألوان متناسقة تلقائياً. يستخدم النمط المخصص الألوان الثلاثة المختارة.")}</p>}
              {keys.map(key=>{const field=cardFields.find(f=>f[0]===key);return <Field key={key} field={field} section={tab} value={card[key]} change={changeCard} lang={lang} disabled={busy}/>;})}
              <button type="button" className="btn btn-ghost card-group-reset" disabled={busy} onClick={()=>setCard(old=>({...old,...Object.fromEntries(keys.map(k=>[k,DEFAULT_CARD_THEME[k]]))}))}><UiIcon name="reset"/> {choose(lang,"Reset this group (draft)","إعادة ضبط هذه المجموعة (مسودة)")}</button>
            </div>
          </details>):footerFields.map(field=><Field key={field[0]} field={field} section={tab} value={footer[field[0]]} change={changeFooter} lang={lang} disabled={busy}/>)}
        </div>
        <div className="theme-actions">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={reset}><UiIcon name="reset"/> {activeCard?choose(lang,"Reset Cards","إعادة ضبط البطاقات"):choose(lang,"Reset Footer","إعادة ضبط التذييل")}</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={save}><UiIcon name="save"/> {busy?t.adminWorking:choose(lang,"Save & Apply","حفظ وتطبيق")}</button>
        </div>
      </div>
      <div className="theme-panel theme-preview-panel">
        <h2>{activeCard?choose(lang,"Live Card Preview","معاينة البطاقة"):choose(lang,"Live Footer Preview","معاينة التذييل")}</h2>
        <label className="theme-quick-label">{choose(lang,"Choose theme","اختر التصميم")}
          <select className="theme-quick-select" value={activeCard?card.theme:footer.theme} disabled={busy}
            onChange={e=>(activeCard?changeCard:changeFooter)("theme",e.target.value)}>
            {(activeCard?CARD_THEMES:FOOTER_THEMES).map(item=><option key={item.id} value={item.id}>{choose(lang,item.en,item.ar)}</option>)}
          </select>
        </label>
        {activeCard ? <>
          <div className="theme-quick-size">
            {cardFields.filter(f=>["layout","sizeMode","width","height"].includes(f[0])).map(field=><Field key={field[0]} field={field} section="cardTheme" value={card[field[0]]} change={changeCard} lang={lang} disabled={busy} quick/>)}
          </div>
          <p className="theme-hint">{card.sizeMode==="custom"?`${card.width} × ${card.height} px · ${choose(lang,"Fits available width; height expands if needed for content.","يتناسب العرض مع الشاشة ويزداد الارتفاع للمحتوى عند الحاجة.")}`:choose(lang,"Original size adapts to the screen.","يتكيف الحجم الأصلي مع الشاشة.")}</p>
          <p className="theme-hint" role="status">{independentDraft?choose(lang,"Previewing separate card settings","معاينة إعدادات البطاقة المستقلة"):choose(lang,"Following the active website theme","يتبع تصميم الموقع النشط")}</p>
          <div className="theme-quick-size">
            {cardFields.filter(f=>["glow","glowStyle"].includes(f[0])).map(field=><Field key={field[0]} field={field} section="cardTheme" value={card[field[0]]} change={changeCard} lang={lang} disabled={busy} quick/>)}
          </div>
          <div className="theme-preview-grid services-grid all-services-grid" {...cardGridAppearance(card)}>
            {samples.map(service=><ServiceCard key={service.id} service={service} lang={lang} t={t} themeOverride={card} independentAppearance={independentDraft} preview />)}
          </div>
          {!samples.length&&<p className="theme-hint">{choose(lang,"Add a service to see its card preview.","أضف خدمة لمشاهدة البطاقة.")}</p>}
          <Swatches themes={CARD_THEMES} selected={card.theme} onSelect={v=>changeCard("theme",v)} disabled={busy} lang={lang}/>
        </> : <>
          <div className="site-footer theme-preview-footer" {...footerAppearance(footer)}>
            <FooterAtmosphere value={footer}/>
            <div className="theme-footer-preview-content">
              <div><Logo className="logo-footer"/><span>{choose(lang,"Existing owner details","بيانات المالك الحالية")}</span></div>
              <div><strong>✉ {choose(lang,"Email Id","البريد الإلكتروني")}</strong><span>{settings.complaintEmail}</span><strong>{choose(lang,"WhatsApp","واتساب")}</strong><span>{(settings.whatsappNumbers||[]).join(" · ")}</span></div>
              <div dir="ltr">Designed &amp; Developed by<div className="developer-name-slot"><strong className="footer-developer-name">Yunusbasha Shaik</strong></div>Developer &lt;/&gt;</div>
            </div>
          </div>
          <Swatches themes={FOOTER_THEMES} selected={footer.theme} onSelect={v=>changeFooter("theme",v)} disabled={busy} lang={lang}/>
        </>}
        <p className="theme-hint">{choose(lang,"These are previews until saved. Existing catalog, prices, images, and contact details remain unchanged.","هذه معاينات حتى الحفظ. يبقى الكتالوج والأسعار والصور وبيانات الاتصال دون تغيير.")}</p>
      </div>
    </div>}
  </section>;
}
