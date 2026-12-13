import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Link } from "react-router-dom";
import logoImage from "../assets/branding/logo.webp";
import { preloadCatalogLink } from "../config/catalog";

export default function MobileNav({ links, onClose, onNavigate, onEnquireClick, onLogout }) {
  const dialog = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    const panel = dialog.current;
    const trigger = document.activeElement;
    panel.showModal();
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onResize = () => { if (desktop.matches) close.current(); };
    desktop.addEventListener("change", onResize);
    return () => {
      desktop.removeEventListener("change", onResize);
      panel.close();
      document.body.style.overflow = original;
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  return (
    <dialog ref={dialog} aria-label="Mobile navigation" onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => {
        if (event.target !== dialog.current) return;
        const bounds = dialog.current.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-[100dvh] max-h-none w-80 max-w-[88vw] overflow-y-auto border-l border-white/70 bg-white/90 p-0 shadow-2xl backdrop-blur-xl backdrop:bg-slate-950/40">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8E8E8] p-6">
          <Link
            to="/"
            onClick={onClose}
            aria-label="Trazoo Home"
            className="inline-flex items-center"
          >
            <img
              src={logoImage}
              alt="Trazoo"
              className="block h-auto w-[120px] object-contain"
              width="120"
              height="33"
              decoding="async"
            />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6B6B6B] transition-colors hover:bg-[#F5F5F5] hover:text-[#111111]"
            aria-label="Close menu"
          >
            <X size={24} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className="space-y-2 p-6"
          aria-label="Mobile navigation"
        >
          {links.map(link => <Link key={link.path} to={link.path} onClick={() => onNavigate(link.path)}
            onMouseEnter={link.path === "/products" ? preloadCatalogLink : undefined}
            onFocus={link.path === "/products" ? preloadCatalogLink : undefined}
            className="block rounded-lg px-3 py-3 font-medium hover:bg-white">{link.name}</Link>)}
          {onLogout && <button className="px-3 py-3" onClick={onLogout}>Log out</button>}
        </nav>
        {onEnquireClick && (
        <div className="border-t border-[#E8E8E8] p-6">
          <button
            type="button"
            onClick={() => {
              onEnquireClick();
              onClose();
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#F36F21] to-[#FF8C42] py-3 font-semibold text-white transition-[box-shadow,transform] duration-200 hover:shadow-lg"
          >
            Request a Proposal

            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4.5 12h15M13 5.5 19.5 12 13 18.5" />
            </svg>
          </button>
        </div>

        )}
        {/* Contact Info */}
        <div className="space-y-4 border-t border-[#E8E8E8] p-6">
          {/* Phone */}
          <a
            href="tel:+917024804838"
            className="flex min-h-[44px] items-center gap-3 text-sm text-[#6B6B6B] transition-colors hover:text-[#F36F21]"
            onClick={onClose}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M7.2 3.6h3.1l1.5 3.9-2 1.3a11.5 11.5 0 0 0 5.4 5.4l1.3-2 3.9 1.5v3.1a2 2 0 0 1-2.2 2A16.8 16.8 0 0 1 5.2 5.8a2 2 0 0 1 2-2.2Z" />
            </svg>

            +91 70248 04838
          </a>

          {/* Email */}
          <a
            href="mailto:contact@trazooglobal.com"
            className="flex min-h-[44px] items-center gap-3 text-sm text-[#6B6B6B] transition-colors hover:text-[#F36F21]"
            onClick={onClose}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <rect x="3.2" y="5" width="17.6" height="14" rx="3" />
              <path d="m3.6 7.4 8.4 5.4 8.4-5.4" />
            </svg>

            contact@trazooglobal.com
          </a>
        </div>
    </dialog>
  );
}
