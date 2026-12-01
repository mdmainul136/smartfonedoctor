"use client";

import React, { createContext, useContext } from "react";
import {
  DEFAULT_SITE_BRAND,
  normalizeTwitterHandle,
  twitterHandleToUrl,
  type SiteBrandSettings,
} from "@/lib/siteBrand";
import { DEFAULT_FOOTER_CONFIG, type FooterConfig } from "@/lib/footerMenuData";

export {
  DEFAULT_SITE_BRAND,
  normalizeTwitterHandle,
  twitterHandleToUrl,
  type SiteBrandSettings,
};

const SiteBrandContext = createContext<SiteBrandSettings>(DEFAULT_SITE_BRAND);
const FooterConfigContext = createContext<FooterConfig>(DEFAULT_FOOTER_CONFIG);

export function SiteBrandProvider({
  value,
  footer = DEFAULT_FOOTER_CONFIG,
  children,
}: {
  value: SiteBrandSettings;
  footer?: FooterConfig;
  children: React.ReactNode;
}) {
  return (
    <SiteBrandContext.Provider value={value}>
      <FooterConfigContext.Provider value={footer}>
        {children}
      </FooterConfigContext.Provider>
    </SiteBrandContext.Provider>
  );
}

export function useSiteBrand(): SiteBrandSettings {
  return useContext(SiteBrandContext);
}

export function useFooterConfig(): FooterConfig {
  return useContext(FooterConfigContext);
}
