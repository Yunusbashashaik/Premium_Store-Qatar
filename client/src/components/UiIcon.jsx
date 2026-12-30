export function UiIcon({ name, className = "ui-icon" }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
  };

  switch (name) {
    case "tag":
      return (
        <svg {...common}>
          <path d="M20.6 13.05 12.7 21a1.8 1.8 0 0 1-2.55 0L3 13.85V4.2A1.2 1.2 0 0 1 4.2 3h9.65l6.75 6.75a1.8 1.8 0 0 1 0 2.55z" />
          <circle cx="8.2" cy="8.2" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case "seal":
      return (
        <svg {...common}>
          <path d="M12 2.8 14.2 5l2.7.4-2 2.2.5 2.7L12 9.2 8.6 10.3l.5-2.7-2-2.2 2.7-.4L12 2.8z" />
          <path d="M7 12.5v3.2L12 21l5-5.3v-3.2" />
          <path d="m10 15.2 1.4 1.4L14.5 13" />
        </svg>
      );
    case "grid":
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
        </svg>
      );
    case "rocket":
      return (
        <svg {...common}>
          <path d="M5.5 15.5 4 20l4.5-1.5" />
          <path d="M14.5 4.5c3.2 1.1 5.4 3.3 6.5 6.5-2.2 3.5-5.4 6.5-9.2 8.2-1.4-1.4-2.5-2.8-3.4-4.4C10 11.2 12 7.8 14.5 4.5z" />
          <circle cx="14.2" cy="9.8" r="1.3" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 19 6.2v5.3c0 4.4-2.9 7.5-7 8.9-4.1-1.4-7-4.5-7-8.9V6.2L12 3z" />
          <path d="m9.2 12 1.9 1.9 3.7-3.8" />
        </svg>
      );
    case "cart":
      return (
        <svg {...common}>
          <circle cx="9" cy="20" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="17" cy="20" r="1.2" fill="currentColor" stroke="none" />
          <path d="M3 4h2l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h8.7a1.6 1.6 0 0 0 1.6-1.3L21 8H7" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M12.04 2c-5.46 0-9.91 4.43-9.91 9.9 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.9-4.44 9.9-9.9C21.95 6.44 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24z" />
        </svg>
      );
    case "bolt":
      return (
        <svg {...common}>
          <path d="M13 2 5.5 13.2H12L11 22l7.5-12.5H12L13 2z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <path d="M16.5 19.5v-1.2a3.3 3.3 0 0 0-3.3-3.3H7.8A3.3 3.3 0 0 0 4.5 18.3v1.2" />
          <circle cx="10.5" cy="8.2" r="3" />
          <path d="M19.5 19.5v-1.1a2.8 2.8 0 0 0-2.1-2.7" />
          <path d="M15.2 5.3a3 3 0 0 1 0 5.8" />
        </svg>
      );
    case "headset":
      return (
        <svg {...common}>
          <path d="M4.5 13.5v-1.8A7.5 7.5 0 0 1 12 4.2a7.5 7.5 0 0 1 7.5 7.5v1.8" />
          <rect x="3.2" y="13" width="3.6" height="5.2" rx="1.2" />
          <rect x="17.2" y="13" width="3.6" height="5.2" rx="1.2" />
          <path d="M20.8 16.5v1.2A2.8 2.8 0 0 1 18 20.5h-2.2" />
        </svg>
      );
    case "add":
      return <svg {...common}><path d="M4 12h16M12 4v16" /></svg>;
    case "edit":
      return <svg {...common}><path d="M13.5 6.5l4 4M4 20l4.9-1.1L20 7.8a2.8 2.8 0 0 0-4-4L4.9 14.9 4 20zM13 20h7" /></svg>;
    case "season":
      return <svg {...common}><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10" /></svg>;
    case "palette":
      return <svg {...common}><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.3-3.5A1.6 1.6 0 0 1 15.5 15H18a3 3 0 0 0 3-3c0-5-4-9-9-9zM6.5 11h.01M9 7.5h.01M14 7h.01M17 10h.01" /></svg>;
    case "chat":
      return <svg {...common}><path d="M4 4h16v12H9l-5 4V4zM8 8h8M8 12h5" /></svg>;
    case "download":
      return <svg {...common}><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></svg>;
    case "upload":
      return <svg {...common}><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" /></svg>;
    case "mail":
      return <svg {...common}><path d="M3 5h18v14H3zM3 6l9 7 9-7" /></svg>;
    case "phone":
      return <svg {...common}><path d="M6 3l4 4-2 3 6 6 3-2 4 4c-2 3-5 3-8 1C6 15 3 9 3 6c0-1 .9-2 3-3z" /></svg>;
    case "info":
      return <svg {...common}><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 10v6M12 7h.01" /></svg>;
    case "person":
      return <svg {...common}><path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2" /></svg>;
    case "logout":
      return <svg {...common}><path d="M10 4H4v16h6M10 12h11m-4-4 4 4-4 4" /></svg>;
    case "back":
      return <svg {...common}><path d="M20 12H4m6-6-6 6 6 6" /></svg>;
    case "chevron":
      return <svg {...common}><path d="M9 5l7 7-7 7" /></svg>;
    case "save":
      return <svg {...common}><path d="M5 12l4 4 10-10" /></svg>;
    case "cancel":
      return <svg {...common}><path d="M6 6l12 12M18 6 6 18" /></svg>;
    case "reset":
      return <svg {...common}><path d="M3 11a9 9 0 1 1 3 7m-3-7V4m0 7h7" /></svg>;
    case "layout":
      return <svg {...common}><path d="M3 4h18v16H3zM3 9h18M9 9v11" /></svg>;
    case "wave":
      return <svg {...common}><path d="M3 7c4-7 7 7 11 0s6 1 7 0M3 12c4-7 7 7 11 0s6 1 7 0M3 17c4-7 7 7 11 0s6 1 7 0" /></svg>;
    case "sparkles":
      return <svg {...common}><path d="M12 3l2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5L12 3zM18 2v4M16 4h4" /></svg>;
    case "translate":
      return <svg {...common}><path d="M3 5h12M9 3v2M5 5c1 5 4 8 9 10M12 5c-1 4-4 7-9 10M13 21l4-10 4 10M15 17h4" /></svg>;
    case "image":
      return <svg {...common}><path d="M3 4h18v16H3zM7 8h.01M3 18l6-6 4 4 3-3 5 5" /></svg>;
    case "trash":
      return <svg {...common}><path d="M4 7h16M7 7l1 14h8l1-14M9 7V3h6v4M10 11v6M14 11v6" /></svg>;
    case "send":
      return <svg {...common}><path d="M3 3l18 9-18 9 3-9-3-9zM6 12h15" /></svg>;
    case "clock":
      return <svg {...common}><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2" /></svg>;
    case "sliders":
      return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6" /></svg>;
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}
