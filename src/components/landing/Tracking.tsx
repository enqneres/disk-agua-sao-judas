"use client";

import Link from "next/link";
import { useEffect } from "react";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];

/** Guarda UTMs da landing para atribuir o cadastro à campanha. */
export function UtmCapture() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    UTM_KEYS.forEach((k) => {
      const v = params.get(k);
      if (v) found[k] = v.slice(0, 120);
    });
    if (Object.keys(found).length) sessionStorage.setItem("utm", JSON.stringify(found));
  }, []);
  return null;
}

export function UtmField() {
  return (
    <input
      type="hidden"
      name="utm"
      ref={(el) => {
        if (el) el.value = sessionStorage.getItem("utm") ?? "";
      }}
    />
  );
}

export function CtaLink({
  href,
  children,
  className,
  event = "Lead",
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  event?: string;
  external?: boolean;
}) {
  const onClick = () => window.fbq?.("track", event);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" onClick={onClick} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} onClick={onClick} className={className}>
      {children}
    </Link>
  );
}
