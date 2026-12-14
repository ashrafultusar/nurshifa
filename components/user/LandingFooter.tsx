import React from "react";
import { SITE_CONFIG } from "@/data/product";
import type { SiteProfileConfig } from "@/db/store";
import { buildWhatsAppHref } from "@/lib/validation";
import {
  BrandLogo,
  ChevronRightIcon,
  FooterWave,
  MailOutlineIcon,
  PhoneOutlineIcon,
  PinInputIcon,
  SocialIcon,
  WhatsAppIcon,
} from "./Icons";

interface LandingFooterProps {
  siteConfig?: SiteProfileConfig;
}

export function LandingFooter({ siteConfig }: LandingFooterProps) {
  const cfg = siteConfig ?? {
    ...SITE_CONFIG,
    logoUrl: "",
    trustSignals: [],
  };
  const whatsappDisplay = cfg.whatsappNumber?.trim() || cfg.hotlineDisplay;
  const whatsappHref = buildWhatsAppHref(whatsappDisplay, cfg.whatsappMessage);

  return (
    <footer className="cv-auto-footer w-full border-t border-[rgba(145,158,171,0.24)] bg-white">
      <div className="mx-auto max-w-[1440px] px-4 pt-10 pb-8 sm:px-6 lg:px-20 lg:pt-14 lg:pb-10">
        <div className="flex flex-col gap-9 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          {/* Brand & Socials */}
          <div className="max-w-[285px]">
            <div className="hidden lg:block">
              <BrandLogo size="lg" brandName={cfg.brandName} logoUrl={cfg.logoUrl} />
            </div>
            <div className="lg:hidden">
              <BrandLogo size="md" brandName={cfg.brandName} logoUrl={cfg.logoUrl} />
            </div>
            <p className="typo-body2 mt-4 text-[#637381]">{cfg.tagline}</p>
            <div className="mt-5 flex items-center gap-3">
              {cfg.socials.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.name}
                  className="inline-flex h-[35px] w-[35px] items-center justify-center rounded-full bg-gray-50 transition-colors hover:bg-gray-100"
                >
                  <SocialIcon name={social.name} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick link & Support */}
          <div className="grid grid-cols-2 gap-8 lg:flex lg:gap-14 xl:gap-20">
            <div>
              <h3 className="text-[16px] font-bold text-[#212b36]">
                Quick link
              </h3>
              <ul className="mt-4 space-y-2.5">
                {cfg.quickLinks.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-[14px] text-[#212b36] transition-colors hover:text-[#159758]"
                    >
                      <ChevronRightIcon className="h-3.5 w-3.5 text-[#159758]" />
                      <span>{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[16px] font-bold text-[#212b36]">Support</h3>
              <ul className="mt-4 space-y-2.5">
                {cfg.supportLinks.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-[14px] text-[#212b36] transition-colors hover:text-[#159758]"
                    >
                      <ChevronRightIcon className="h-3.5 w-3.5 text-[#159758]" />
                      <span>{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-[16px] font-bold text-[#212b36]">Contact</h3>
            <ul className="mt-4 space-y-3.5 text-[14px] text-[#212b36]">
              <li className="flex items-center gap-2.5">
                <MailOutlineIcon className="h-5 w-5 shrink-0 text-[#159758]" />
                <a
                  href={`mailto:${cfg.email}`}
                  className="transition-colors hover:text-[#159758]"
                >
                  {cfg.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <PhoneOutlineIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#159758]" />
                <div>
                  <div className="font-bold text-[#212b36]">
                    Customer Support / Hotline:
                  </div>
                  <a
                    href={cfg.hotlineHref}
                    className="transition-colors hover:text-[#159758]"
                  >
                    {cfg.hotlineDisplay}
                  </a>
                </div>
              </li>
              {cfg.telesalesNumbers.length > 0 && (
                <li className="flex items-start gap-2.5">
                  <PhoneOutlineIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#159758]" />
                  <div>
                    <div className="font-bold text-[#212b36]">Telesales:</div>
                    <div className="flex flex-wrap items-center gap-1">
                      {cfg.telesalesNumbers.map((num, idx) => (
                        <React.Fragment key={num.display}>
                          {idx > 0 && <span>/</span>}
                          <a
                            href={num.href}
                            className="transition-colors hover:text-[#159758]"
                          >
                            {num.display}
                          </a>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </li>
              )}
              <li className="flex items-start gap-2.5">
                <WhatsAppIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#16a34a]" />
                <div>
                  <div className="font-bold text-[#212b36]">WhatsApp:</div>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#159758]"
                  >
                    {whatsappDisplay}
                  </a>
                </div>
              </li>
            </ul>
          </div>

          {/* Office Location */}
          <div className="max-w-[240px]">
            <h3 className="text-[16px] font-bold text-[#212b36]">
              Office Location
            </h3>
            <div className="mt-4 flex items-start gap-2.5 text-[14px] text-[#212b36]">
              <PinInputIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#159758]" />
              <a
                href={cfg.addressHref}
                target="_blank"
                rel="noreferrer"
                className="leading-[22px] transition-colors hover:text-[#159758]"
              >
                {cfg.address}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Wave & Copyright */}
      <FooterWave />
      <div className="bg-[rgba(15,15,15,0.08)] px-4 pt-1 pb-24 text-center lg:pb-5">
        <p className="typo-caption text-[#212b36]">{cfg.copyright}</p>
      </div>
    </footer>
  );
}
