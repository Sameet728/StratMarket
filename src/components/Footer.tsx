"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { StratMarketLogo } from "@/components/StratMarketLogo";

const FOOTER_LINKS = [
  { href: "/market", label: "Strategies" },
  { href: "/chart/all", label: "Live Chart" },
  { href: "/research", label: "Research" },
  { href: "/blog", label: "Blog" },
  { href: "/docs", label: "Docs" },
  { href: "/docs/faq", label: "FAQ" },
];

export function Footer() {
  const pathname = usePathname();

  if (pathname?.startsWith("/chart")) {
    return null;
  }

  return (
    <footer
      style={{
        borderTop: "1px solid rgba(255, 255, 255, 0.07)",
        background: "#000000",
        padding: "40px 0 112px",
      }}
    >
      <div className="wrap" style={{ maxWidth: "1140px", margin: "0 auto", padding: "0 24px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "20px",
            marginBottom: "24px",
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              color: "#ffffff",
              textDecoration: "none",
              fontSize: "15px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            <StratMarketLogo size={18} color="#ffffff" />
            <span>StratMarket</span>
            <span style={{ color: "#52525b", fontWeight: 400, fontSize: "12px" }}>
              by Elvaris Capital
            </span>
          </Link>

          <nav
            aria-label="Footer"
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "20px",
              fontSize: "13px",
            }}
          >
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                style={{ color: "#71717a", textDecoration: "none" }}
              >
                {link.label}
              </Link>
            ))}
            <a
              href="mailto:elvariscapital@gmail.com"
              style={{ color: "#71717a", textDecoration: "none" }}
            >
              Contact
            </a>
            <a
              href="https://elvariscapital.in"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#a1a1aa", textDecoration: "none" }}
            >
              Elvaris Capital ↗
            </a>
          </nav>
        </div>

        <p style={{ fontSize: "12px", lineHeight: 1.6, color: "#52525b", margin: 0, maxWidth: "780px" }}>
          © 2026 Elvaris Capital ·{" "}
          <a href="mailto:elvariscapital@gmail.com" style={{ color: "#71717a", textDecoration: "none" }}>
            elvariscapital@gmail.com
          </a>
          . All strategies, backtests, and live signals are published free for quantitative research and educational purposes only—not financial advice. Past or simulated performance does not guarantee future results.
        </p>
      </div>
    </footer>
  );
}
