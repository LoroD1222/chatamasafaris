import { Facebook, Instagram, Linkedin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { Locale } from "@/i18n/config";
import type { HomeDictionary } from "@/i18n/types";
import { localizedHref } from "@/utils/routes";

const socialIcons = [
  { Icon: Instagram, href: "https://www.instagram.com/chatama_safari/", label: "Chatama Safaris on Instagram" },
  { Icon: Linkedin, href: "https://www.linkedin.com/in/peter-chatama-3a91ab82/", label: "Peter Chatama on LinkedIn" },
  { Icon: Facebook, href: "#", label: "Social link 4" }
];

export function SiteFooter({ locale, dictionary }: { locale: Locale; dictionary: HomeDictionary }) {
  return (
    <footer className="bg-astra-cream text-astra-cocoa">
      <div className="container flex max-w-[1280px] flex-col items-center gap-[29px] py-16 md:py-[72px]">
        <div className="relative h-[104px] w-[246px]">
          <Image src="/assets/figma/footer-logo-upload.png" alt={dictionary.brand.logoAlt} fill sizes="246px" className="object-contain" />
        </div>
        <div className="flex items-center justify-center gap-2" aria-label="Social links">
          {socialIcons.map(({ Icon, href, label }, index) => (
            <a
              key={index}
              href={href}
              aria-label={label}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
              className="grid size-10 place-items-center rounded-lg border border-astra-gold/25 bg-white text-astra-gold shadow-sm transition hover:bg-astra-gold/10"
            >
              <Icon className="size-5" aria-hidden="true" />
            </a>
          ))}
        </div>
        <nav className="flex flex-wrap justify-center gap-8 text-base font-medium leading-[1.5] tracking-[-0.18px] text-astra-brown/75 md:gap-16" aria-label="Footer">
          {dictionary.footer.links.map((item, index) => (
            <Link key={`${item.label}-${index}`} href={localizedHref(locale, item.href)} className="transition hover:text-astra-gold">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="h-px w-full bg-astra-cocoa/15" />
        <div className="flex w-full flex-col items-center gap-4 text-center text-xs leading-4 text-astra-brown/75 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:text-left">
          <p className="md:justify-self-start">{dictionary.footer.copyright}</p>
          <a
            href="https://www.safaridigital.co.tz/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Website by Safari Digital"
            className="group inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 font-medium transition-[background-color,color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:bg-astra-gold/10 hover:text-astra-cocoa active:translate-y-0 active:scale-[0.98] active:bg-astra-gold/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-astra-gold focus-visible:ring-offset-2 focus-visible:ring-offset-astra-cream motion-reduce:transform-none motion-reduce:transition-none md:justify-self-center"
          >
            <span>Website by</span>
            <Image
              src="/assets/safari-digital-elephant.svg"
              alt=""
              width={22}
              height={17}
              aria-hidden="true"
              className="h-[17px] w-[22px] origin-bottom transition-transform duration-200 ease-out group-hover:-rotate-3 group-hover:scale-110 group-active:rotate-0 group-active:scale-95 motion-reduce:transform-none motion-reduce:transition-none"
            />
          </a>
          <nav className="flex flex-wrap justify-center gap-4 md:justify-self-end" aria-label="Legal">
            {dictionary.footer.legalLinks.map((item) => (
              <a key={item.label} href={item.href} className="transition hover:text-astra-gold">
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
