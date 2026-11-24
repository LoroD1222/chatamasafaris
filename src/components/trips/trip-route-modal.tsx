"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Crosshair, MapPin, X } from "lucide-react";
import { useState } from "react";

import { TripRouteMap } from "@/components/trips/trip-route-map";
import type { RouteStop } from "@/features/trips/trip-data";

type TripRouteModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stops: RouteStop[];
  activeStopId: string;
  onStopSelect: (stopId: string) => void;
};

function coordinateLabel(stop: RouteStop) {
  return `${stop.latitude.toFixed(5)}, ${stop.longitude.toFixed(5)}`;
}

/**
 * A reusable route explorer. Radix supplies focus trapping, Escape handling,
 * outside-click dismissal, and scroll locking while the dialog is open.
 */
export function TripRouteModal({ open, onOpenChange, stops, activeStopId, onStopSelect }: TripRouteModalProps) {
  const [fitRouteRequest, setFitRouteRequest] = useState(0);
  const activeStop = stops.find((stop) => stop.id === activeStopId) ?? stops[0];

  if (!activeStop) return null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100001] bg-[#173D35]/75 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby="trip-route-explorer-description"
          className="fixed left-1/2 top-1/2 z-[100002] flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[1240px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[22px] border border-[#E0B880]/55 bg-[#FFF8F0] text-[#173D35] shadow-[0_28px_90px_rgba(10,45,38,0.48)] outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#173D35]/12 bg-[#173D35] px-5 py-4 text-[#FFF8F0] sm:px-7">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E0B880]">BBM route explorer</p>
              <DialogPrimitive.Title className="mt-1 text-[22px] font-semibold leading-tight sm:text-[26px]">Explore the complete itinerary route</DialogPrimitive.Title>
              <DialogPrimitive.Description id="trip-route-explorer-description" className="mt-1 text-[13px] font-medium text-[#FFF8F0]/76">
                Select a numbered marker or a day to see its details.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              className="grid size-10 shrink-0 place-items-center rounded-full border border-[#FFF8F0]/30 bg-[#FFF8F0]/10 text-[#FFF8F0] transition hover:bg-[#FFF8F0]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E0B880] focus-visible:ring-offset-2 focus-visible:ring-offset-[#173D35]"
              aria-label="Close route explorer"
            >
              <X className="size-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </header>

          <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_330px]">
            <div className="relative min-h-[48dvh] border-b border-[#173D35]/12 lg:min-h-[min(680px,calc(100dvh-11rem))] lg:border-b-0 lg:border-r">
              <TripRouteMap
                stops={stops}
                activeStopId={activeStop.id}
                onStopSelect={onStopSelect}
                fitRouteRequest={fitRouteRequest}
                interactivePreview
              />
              <button
                type="button"
                onClick={() => setFitRouteRequest((request) => request + 1)}
                className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full border border-[#173D35]/15 bg-[#FFF8F0]/95 px-4 py-2.5 text-[13px] font-bold text-[#173D35] shadow-[0_10px_24px_rgba(23,61,53,0.18)] backdrop-blur transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E0B880] focus-visible:ring-offset-2"
                aria-label="Fit the entire route in the map"
              >
                <Crosshair className="size-4" aria-hidden="true" />
                Fit entire route
              </button>
            </div>

            <aside className="min-h-0 overflow-y-auto bg-[#FFF8F0]">
              <section className="border-b border-[#173D35]/12 p-5 sm:p-6">
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#B27720]">{activeStop.dayLabel}</p>
                <h3 className="mt-2 text-[24px] font-semibold leading-[1.15] text-[#173D35]">{activeStop.name}</h3>
                <p className="mt-4 text-[14px] font-medium leading-[1.6] text-[#173D35]/78">{activeStop.description || "Details for this day are included in the itinerary."}</p>
                <dl className="mt-5 grid gap-3 border-t border-[#173D35]/12 pt-4 text-[13px] leading-[1.45]">
                  <div>
                    <dt className="font-bold uppercase tracking-[0.08em] text-[#173D35]/55">Accommodation</dt>
                    <dd className="mt-1 font-semibold text-[#173D35]">{activeStop.accommodation || "Not specified"}</dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-[0.08em] text-[#173D35]/55">Coordinates</dt>
                    <dd className="mt-1 font-semibold text-[#173D35]">{coordinateLabel(activeStop)}</dd>
                  </div>
                </dl>
              </section>

              <nav className="p-4" aria-label="Itinerary days">
                <p className="px-2 pb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[#173D35]/55">Itinerary days</p>
                <div className="grid gap-1.5">
                  {stops.map((stop) => {
                    const selected = stop.id === activeStop.id;
                    return (
                      <button
                        key={stop.id}
                        type="button"
                        onClick={() => onStopSelect(stop.id)}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E0B880] ${selected ? "bg-[#173D35] text-[#FFF8F0]" : "text-[#173D35] hover:bg-[#E0B880]/18"}`}
                        aria-current={selected ? "step" : undefined}
                        aria-label={`${stop.dayLabel}: ${stop.name}`}
                      >
                        <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold ${selected ? "bg-[#E0B880] text-[#173D35]" : "bg-[#173D35]/10 text-[#173D35]"}`}>{stop.markerLabel}</span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold uppercase tracking-[0.08em] opacity-70">{stop.dayLabel}</span>
                          <span className="block truncate text-[13px] font-bold">{stop.name}</span>
                        </span>
                        <MapPin className="ml-auto size-4 shrink-0 opacity-70" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </nav>
            </aside>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
