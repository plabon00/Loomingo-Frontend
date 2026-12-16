"use client";

import { useState } from "react";
import { Play, Clock3, ChevronRight, ExternalLink } from "lucide-react";
import Link from "next/link";

const YOUTUBE_URL = "https://youtu.be/GFMwaw4sjuM";
const YOUTUBE_EMBED_URL = "https://www.youtube.com/embed/GFMwaw4sjuM?autoplay=1&rel=0";

export default function GettingStartedGuide() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div className="font-apple w-full max-w-5xl mx-auto px-6 text-center">
      {/* Centered header — same pattern as every other band */}
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--apple-gray-2)] mb-3">
        Quick start
      </p>
      <h2 className="apple-display text-[34px] md:text-[48px]">
        Set up your first auto-DM
      </h2>
      <p className="text-[17px] md:text-[21px] leading-relaxed text-[var(--apple-gray)] mt-4 max-w-xl mx-auto">
        A quick step-by-step walkthrough on picking a reel, setting triggers, configuring follow gates, and previewing your DMs.
      </p>

      {/* Video player / thumbnail — plays inline YouTube tutorial on click */}
      <div className="group relative block w-full max-w-2xl mx-auto aspect-video rounded-[18px] bg-[#0A0C10] overflow-hidden mt-12 md:mt-16 border border-black/10 shadow-sm">
        {isPlaying ? (
          <iframe
            src={YOUTUBE_EMBED_URL}
            title="How to start an automation in Loomingo"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label="Play the getting started tutorial video"
            className="relative w-full h-full block cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--apple-blue)] focus-visible:outline-offset-4"
          >
            <img
              src="/images/features/feature-comment-replies.png"
              alt="Loomingo Auto-DM setup tutorial preview"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[1000ms]"
            />
            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors duration-[320ms]" />

            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[12px] font-medium text-white">
              <Clock3 className="size-3" aria-hidden="true" />
              1 min
            </span>

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex size-16 items-center justify-center rounded-full bg-white/95 shadow-lg group-hover:scale-110 transition-transform duration-[320ms]">
              <Play className="size-6 text-[var(--apple-ink)] ml-0.5 fill-current" aria-hidden="true" />
            </div>
          </button>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
        <Link
          href="/help/getting-started"
          className="apple-link inline-flex items-center gap-1 text-[17px] group/link"
        >
          Read the full guide
          <ChevronRight className="size-4 transition-transform duration-[240ms] group-hover/link:translate-x-1" aria-hidden="true" />
        </Link>
        <a
          href={YOUTUBE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="apple-link inline-flex items-center gap-1.5 text-[17px] text-[var(--apple-gray)] hover:text-[var(--apple-ink)]"
        >
          Watch on YouTube
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
