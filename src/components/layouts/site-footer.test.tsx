import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "@/components/layouts/site-footer";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

describe("SiteFooter", () => {
  it("renders the Safari Digital website credit as a safe external link", () => {
    render(<SiteFooter locale={defaultLocale} dictionary={getDictionary(defaultLocale)} />);

    const credit = screen.getByRole("link", { name: "Website by Safari Digital" });

    expect(credit).toHaveAttribute("href", "https://www.safaridigital.co.tz/");
    expect(credit).toHaveAttribute("target", "_blank");
    expect(credit).toHaveAttribute("rel", "noopener noreferrer");
    expect(credit.querySelector('img[src="/assets/safari-digital-elephant.svg"]')).toBeInTheDocument();
  });
});
