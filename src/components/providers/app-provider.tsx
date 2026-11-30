"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { dictionaries, type Dictionary, type Locale } from "@/lib/i18n";

type ThemePref = "system" | "light" | "dark";

interface AppContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: Dictionary;
  resolvedTheme: "light" | "dark";
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyThemeToDocument(pref: ThemePref) {
  if (typeof document === "undefined") return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  const resolved = pref === "system" ? getSystemTheme() : pref;

  if (meta) {
    meta.setAttribute("content", pref === "system" ? "light dark" : pref);
  }
  document.documentElement.classList.toggle("dark", resolved === "dark");
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");
  const [themePref, setThemePref] = useState<ThemePref>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const savedLocale = localStorage.getItem("dropzone_locale");
        if (savedLocale === "ar" || savedLocale === "en") {
          setLocaleState(savedLocale);
          document.documentElement.dir = savedLocale === "ar" ? "rtl" : "ltr";
          document.documentElement.lang = savedLocale;
        }

        const savedTheme = localStorage.getItem("color-scheme");
        const initialPref: ThemePref =
          savedTheme === "light" || savedTheme === "dark" ? savedTheme : "system";
        setThemePref(initialPref);
        applyThemeToDocument(initialPref);
        setResolvedTheme(
          initialPref === "system" ? getSystemTheme() : initialPref
        );
      } catch {
        // ignore storage access issues
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (themePref === "system") {
        applyThemeToDocument("system");
        setResolvedTheme(getSystemTheme());
      }
    };
    mq.addEventListener("change", onSystemChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const next: ThemePref =
          e.newValue === "light" || e.newValue === "dark" ? e.newValue : "system";
        setThemePref(next);
        applyThemeToDocument(next);
        setResolvedTheme(next === "system" ? getSystemTheme() : next);
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      mq.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [themePref]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = next;
    try {
      localStorage.setItem("dropzone_locale", next);
    } catch {
      // ignore
    }
  };

  const toggleLocale = () => {
    setLocale(locale === "ar" ? "en" : "ar");
  };

  const toggleTheme = () => {
    const current = themePref === "system" ? getSystemTheme() : themePref;
    const target: "light" | "dark" = current === "dark" ? "light" : "dark";
    const system = getSystemTheme();

    if (target === system) {
      setThemePref("system");
      applyThemeToDocument("system");
      setResolvedTheme(system);
      try {
        localStorage.removeItem("color-scheme");
      } catch {
        // ignore
      }
    } else {
      setThemePref(target);
      applyThemeToDocument(target);
      setResolvedTheme(target);
      try {
        localStorage.setItem("color-scheme", target);
      } catch {
        // ignore
      }
    }
  };

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        t: dictionaries[locale],
        resolvedTheme,
        toggleTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
