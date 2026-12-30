"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { AssetImage } from "@/i18n/types";

export function HeroMedia({ image }: { image: AssetImage }) {
  const [source, setSource] = useState<string>();
  const [hasFrame, setHasFrame] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 767px)");
    const update = () => {
      const filename = mobile.matches ? "serengeti-lioness-mobile.mp4" : "serengeti-lioness.mp4";
      setSource(preference.matches ? undefined : `/assets/video/${filename}`);
      setFailed(false);
      setHasFrame(false);
    };
    update();
    preference.addEventListener("change", update);
    mobile.addEventListener("change", update);
    return () => {
      preference.removeEventListener("change", update);
      mobile.removeEventListener("change", update);
    };
  }, []);

  return (
    <div className="relative -mx-4 h-[214px] overflow-hidden md:absolute md:inset-0 md:mx-0 md:h-auto">
      <Image src={image.src} alt={image.alt} fill priority quality={90} sizes="100vw" className="object-cover object-[center_65%]" />
      {source && !failed && (
        <video
          key={source}
          src={source}
          aria-hidden="true"
          autoPlay
          muted
          loop
          playsInline
          onPlaying={() => setHasFrame(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover ${hasFrame ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#403028,transparent_30%,transparent_75%,#403028)] md:bg-[linear-gradient(69deg,rgba(47,34,27,0.90)_12%,rgba(47,34,27,0.65)_40%,transparent_76%)]" />
    </div>
  );
}
