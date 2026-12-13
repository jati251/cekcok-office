import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  X,
} from "lucide-react";
import type { PresentationDeck } from "@/types/office";
import {
  SLIDE_LOGICAL_HEIGHT,
  SLIDE_LOGICAL_WIDTH,
} from "../data/slideTemplates";
import { SlidePreviewStage } from "./SlideCanvas";

export interface PresentationOverlayProps {
  deck: PresentationDeck;
  initialSlideIndex?: number;
  onExit: () => void;
}

export function PresentationOverlay({
  deck,
  initialSlideIndex = 0,
  onExit,
}: PresentationOverlayProps) {
  const totalSlides = deck.slides.length;
  const safeInitial = Math.min(
    Math.max(0, initialSlideIndex),
    Math.max(0, totalSlides - 1)
  );
  const [currentIndex, setCurrentIndex] = useState(safeInitial);
  const [showNotes, setShowNotes] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  const hideTimerRef = useRef<number | null>(null);

  const goNext = () => {
    setDirection("next");
    setCurrentIndex((prev) => Math.min(totalSlides - 1, prev + 1));
  };

  const goPrev = () => {
    setDirection("prev");
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  // Subscribe to window keyboard and resize events for fullscreen slideshow
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onExit();
        return;
      }
      if (
        event.key === "ArrowRight" ||
        event.key === " " ||
        event.key === "Enter" ||
        event.key === "PageDown"
      ) {
        event.preventDefault();
        setDirection("next");
        setCurrentIndex((prev) => Math.min(totalSlides - 1, prev + 1));
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        setDirection("prev");
        setCurrentIndex((prev) => Math.max(0, prev - 1));
        return;
      }
      if (event.key.toLowerCase() === "n") {
        setShowNotes((prev) => !prev);
      }
    };

    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [onExit, totalSlides]);

  const revealHud = () => {
    setHudVisible(true);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setHudVisible(false);
    }, 2600);
  };

  const currentSlide = deck.slides[currentIndex];
  if (!currentSlide) return null;

  const notesHeight = showNotes ? 124 : 0;
  const availW = Math.max(320, viewport.width - 48);
  const availH = Math.max(180, viewport.height - 48 - notesHeight);
  const scale = Math.min(
    availW / SLIDE_LOGICAL_WIDTH,
    availH / SLIDE_LOGICAL_HEIGHT
  );

  const transitionClass =
    deck.transition === "fade"
      ? "animate-[slideFadeIn_260ms_ease-out]"
      : deck.transition === "slide"
        ? direction === "next"
          ? "animate-[slideFromRight_280ms_cubic-bezier(0.22,1,0.36,1)]"
          : "animate-[slideFromLeft_280ms_cubic-bezier(0.22,1,0.36,1)]"
        : "";

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white select-none"
      onMouseMove={revealHud}
      onClick={() => {
        if (currentIndex < totalSlides - 1) {
          goNext();
        }
      }}
    >
      <style>{`
        @keyframes slideFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideFromRight {
          from { opacity: 0; transform: translateX(48px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideFromLeft {
          from { opacity: 0; transform: translateX(-48px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      {/* Main 16:9 stage */}
      <div className="flex flex-1 items-center justify-center w-full overflow-hidden">
        <div
          key={currentSlide.id}
          className={`rounded-sm shadow-2xl ${transitionClass}`}
        >
          <SlidePreviewStage
            slide={currentSlide}
            themeId={deck.themeId}
            scale={scale}
          />
        </div>
      </div>

      {/* Optional Speaker Notes drawer */}
      {showNotes && (
        <div
          onClick={(event) => event.stopPropagation()}
          className="w-full max-w-4xl border-t border-white/15 bg-zinc-950/95 px-6 py-3.5 text-sm text-zinc-200 backdrop-blur"
        >
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Speaker Notes — {currentSlide.title}
          </div>
          <p className="max-h-20 overflow-y-auto whitespace-pre-wrap leading-relaxed text-zinc-200">
            {currentSlide.notes.trim() || "No speaker notes for this slide."}
          </p>
        </div>
      )}

      {/* Subtle Floating Bottom HUD */}
      <div
        onClick={(event) => event.stopPropagation()}
        onMouseEnter={() => setHudVisible(true)}
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-white/15 bg-zinc-900/85 px-3 py-1.5 text-xs text-zinc-100 shadow-xl backdrop-blur-md transition-opacity duration-200 ${
          hudVisible ? "opacity-100" : "opacity-0 hover:opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={goPrev}
          disabled={currentIndex === 0}
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
          title="Previous slide (Left Arrow)"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span className="min-w-[56px] text-center font-medium tabular-nums">
          {currentIndex + 1} / {totalSlides}
        </span>

        <button
          type="button"
          onClick={goNext}
          disabled={currentIndex >= totalSlides - 1}
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
          title="Next slide (Right Arrow / Space)"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="mx-1 h-4 w-px bg-white/15" />

        <button
          type="button"
          onClick={() => setShowNotes((prev) => !prev)}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
            showNotes
              ? "bg-white/20 text-white"
              : "text-zinc-300 hover:bg-white/10"
          }`}
          title="Toggle speaker notes (N)"
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          <span>Notes</span>
        </button>

        <button
          type="button"
          onClick={onExit}
          className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
          title="Exit presentation (Esc)"
        >
          <X className="h-3.5 w-3.5" />
          <span>Exit</span>
        </button>
      </div>
    </div>
  );
}
