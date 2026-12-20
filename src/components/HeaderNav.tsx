"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { StratMarketLogo } from "@/components/StratMarketLogo";

export function HeaderNav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<{ id: string; name: string; role: string; email: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (pathname?.startsWith("/chart")) return;

    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", handleScroll, { passive: true });

    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) setUser(data.user);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  if (pathname?.startsWith("/chart")) {
    return null;
  }

  const navItems = [
    { href: "/market", label: "Strategies" },
    { href: "/chart/all", label: "Charts" },
    { href: "/research", label: "Research" },
    { href: "/docs", label: "Docs" },
  ];

  return (
    <header id="nav" className={scrolled ? "s" : ""}>
      <div className="nav-left">
        <Link href="/" className="logo" style={{ marginRight: 0 }}>
          <StratMarketLogo size={20} className="mk" color="#ffffff" />
          <span className="logo-text">StratMarket</span>
        </Link>
      </div>

      <nav className="nav-simple-links" aria-label="Primary">
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-simple-link ${active ? "is-active" : ""}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="r">
        {!loading && user ? (
          <>
            {user.role === "ADMIN" && (
              <Link href="/admin" className="nav-simple-link nav-desktop-only">
                Admin
              </Link>
            )}
            <Link href="/dashboard" className="pill g sm">
              Dashboard
            </Link>
          </>
        ) : (
          <Link href="/signin" className="nav-simple-link">
            Sign in
          </Link>
        )}
        <Link href="/chart/all" className="pill sm">
          <span className="nav-explore-full">Open chart</span>
          <span className="nav-explore-compact">Chart</span>
        </Link>
      </div>
    </header>
  );
}
