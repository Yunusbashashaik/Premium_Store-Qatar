import { useEffect, useRef } from "react";

// One shared observer, no timers or animation frames on every catalog card.
// CSS pauses the compositor animation outside the actual viewport.
let observer;
function watchGlow(element) {
  if(typeof IntersectionObserver==="undefined") return ()=>{};
  observer ||= new IntersectionObserver(entries=>{
    for(const entry of entries) entry.target.dataset.glowVisible=String(entry.isIntersecting);
  },{threshold:0});
  observer.observe(element);
  return ()=>observer.unobserve(element);
}
export default function CardBorderGlow({theme}) {
  const ref=useRef(null);
  const enabled=theme.glow && theme.glowStrength>0;
  useEffect(()=>{
    if(!enabled||!ref.current)return;
    return watchGlow(ref.current);
  },[enabled]);
  if(!enabled)return null;
  const custom=theme.glowColorMode==="custom";
  const glowStyle={
      "--border-glow-color":custom?theme.glowColor:"var(--coherence-accent,#d4af37)",
      "--border-glow-secondary":custom?theme.glowColor2:"var(--glow-theme-secondary,var(--coherence-secondary,#5edeca))",
      "--border-glow-third":custom?theme.glowColor3:"var(--glow-theme-third,#d996e7)",
      "--border-glow-duration":{slow:"10s",normal:"6s",fast:"3s"}[theme.glowSpeed],
      "--border-glow-opacity":theme.glowStrength/100,
      "--border-glow-width":1.25 + theme.glowStrength*.025+"px",
  };
  return <>
    <span className="subscription-border-halo" aria-hidden="true" style={glowStyle}/>
    <span ref={ref} className="subscription-border-glow" aria-hidden="true"
      data-glow-style={theme.glowStyle} data-glow-visible="false" style={glowStyle}/>
  </>;
}
