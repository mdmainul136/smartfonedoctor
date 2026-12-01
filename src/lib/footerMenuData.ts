export interface FooterLinkItem {
  id: string;
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface FooterColumn {
  id: string;
  title: string;
  links: FooterLinkItem[];
}

export interface FooterConfig {
  brandSubtitle: string;
  brandTagline: string;
  columns: FooterColumn[];
  cta: {
    enabled: boolean;
    label: string;
    href: string;
  };
  policyLinks: FooterLinkItem[];
  badges: string[];
  copyrightText: string;
  disclaimerText: string;
}

export function newFooterId(prefix = "ft"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  brandSubtitle: "by Certified Tech",
  brandTagline: "Philadelphia's trusted experts for fast, same-day device repairs.",
  columns: [
    {
      id: "col-repairs",
      title: "Repair Services",
      links: [
        { id: "ft-iphone", label: "iPhone Repair", href: "/repairs/smartphone/iphone-repair" },
        { id: "ft-smartphone", label: "Smartphone Repair", href: "/repairs/smartphone" },
        { id: "ft-mac", label: "Mac Repair", href: "/repairs/computer/imac-repair" },
        { id: "ft-computer", label: "Laptop/Computer Repair", href: "/repairs/computer" },
        { id: "ft-tablet", label: "Tablet Repair", href: "/repairs/tablet" },
        { id: "ft-ipad", label: "iPad Repair", href: "/repairs/tablet/ipad-repair" },
      ],
    },
    {
      id: "col-info",
      title: "Information",
      links: [
        { id: "ft-about", label: "About Us", href: "/about" },
        { id: "ft-locations", label: "Locations", href: "/locations" },
        { id: "ft-issues", label: "Common Issues", href: "/common-issues" },
        { id: "ft-faq", label: "FAQ", href: "/faq" },
        { id: "ft-warranty", label: "Warranty", href: "/warranty" },
        { id: "ft-blog", label: "Blog", href: "/blog" },
      ],
    },
    {
      id: "col-programs",
      title: "Programs & Support",
      links: [
        { id: "ft-schedule", label: "Schedule a Repair", href: "/schedule-repair" },
        { id: "ft-track", label: "Track Repair Status", href: "/repair-status" },
        { id: "ft-reviews", label: "Customer Reviews", href: "/review" },
        { id: "ft-supply", label: "Supply Chain Act", href: "/supply-chain" },
      ],
    },
  ],
  cta: {
    enabled: true,
    label: "Get Free Estimate",
    href: "/locations/i/book-repair",
  },
  policyLinks: [
    { id: "pol-privacy", label: "Privacy Policy", href: "/privacy" },
    { id: "pol-terms", label: "Terms of Use", href: "/terms" },
    { id: "pol-supply", label: "California Supply Chain Act", href: "/supply-chain" },
    { id: "pol-access", label: "Accessibility Statement", href: "/accessibility" },
  ],
  badges: ["SAMSUNG", "WISE Certified", "Top 500"],
  copyrightText: "© 2026 SmartFoneDoctor. All Rights Reserved",
  disclaimerText:
    "All SmartFoneDoctor stores are independently owned and operated and may not offer all of the repair and warranty types listed on this website. Contact your local store for their specific repair capabilities and warranty terms. SmartFoneDoctor and its stores are not liable for warranties made by third parties on specific accessories or devices sold at SmartFoneDoctor stores. All product and company names are trademarks of their respective holders. iPhone, iPad, iPod, iPod touch, Mac and iMac are registered trademarks and property of Apple, Inc. SmartFoneDoctor is a third-party repair company and is not affiliated with Apple.",
};
