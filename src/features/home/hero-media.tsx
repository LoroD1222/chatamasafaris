"use client";

import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { AssetImage } from "@/i18n/types";

export function HeroMedia({ image }: { image: AssetImage }) {
  const video = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState<string>();
  const [playing, setPlaying] = useState(false);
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
      setPlaying(false);
    };
    update();
    preference.addEventListener("change", update);
    mobile.addEventListener("change", update);
    return () => {
      preference.removeEventListener("change", update);
      mobile.removeEventListener("change", update);
    };
  }, []);

  function togglePlayback() {
    const player = video.current;
    if (!player) return;
    if (player.paused) {
      player.play().catch(() => setPlaying(false));
    } else {
      player.pause();
    }
  }

  return (
    <div className="relative -mx-4 h-[214px] overflow-hidden md:absolute md:inset-0 md:mx-0 md:h-auto">
      <Image src={image.src} alt={image.alt} fill priority quality={90} sizes="100vw" className="object-cover object-[center_65%]" />
      {source && !failed && (
        <video
          key={source}
          src={source}
          ref={video}
          aria-hidden="true"
          autoPlay
          muted
          loop
          playsInline
          onPlaying={() => {
            setHasFrame(true);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover ${hasFrame ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#403028,transparent_30%,transparent_75%,#403028)] md:bg-[linear-gradient(69deg,rgba(47,34,27,0.90)_12%,rgba(47,34,27,0.65)_40%,transparent_76%)]" />
      {source && !failed && (
        <button
          type="button"
          aria-label={playing ? "Pause safari video" : "Play safari video"}
          onClick={togglePlayback}
          className="absolute right-4 top-3 grid size-11 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75 focus-visible:outline focus-visible:outline-2 md:bottom-3 md:top-auto"
        >
          {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
        </button>
      )}
    </div>
  );
}
