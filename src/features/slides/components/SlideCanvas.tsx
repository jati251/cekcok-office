import { useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import type { SlideElement, SlidePage, SlideThemeId } from "@/types/office";
import {
  SLIDE_LOGICAL_HEIGHT,
  SLIDE_LOGICAL_WIDTH,
} from "../data/slideTemplates";
import { getSlideTheme } from "../data/slideThemes";

type ResizeHandle = "nw" | "ne" | "sw" | "se";

interface DragDraft {
  id: string;
  mode: "move" | ResizeHandle;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  x: number;
  y: number;
  width: number;
  height: number;
  moved: boolean;
}

export interface SlideElementViewProps {
  element: SlideElement;
  themeId: SlideThemeId;
  overrideRect?: { x: number; y: number; width: number; height: number };
}

export function SlideElementVisual({
  element,
  themeId,
  overrideRect,
}: SlideElementViewProps) {
  const theme = getSlideTheme(themeId);
  const x = overrideRect ? overrideRect.x : element.x;
  const y = overrideRect ? overrideRect.y : element.y;
  const width = overrideRect ? overrideRect.width : element.width;
  const height = overrideRect ? overrideRect.height : element.height;

  const baseStyle: CSSProperties = {
    position: "absolute",
    left: x,
    top: y,
    width,
    height,
    zIndex: element.zIndex,
    opacity: element.opacity ?? 1,
  };

  if (element.type === "text") {
    const fontWeight =
      element.fontWeight === "bold"
        ? 700
        : element.fontWeight === "semibold"
          ? 600
          : 400;

    return (
      <div
        style={{
          ...baseStyle,
          color: element.color ?? theme.primaryText,
          backgroundColor:
            element.bgColor && element.bgColor !== "transparent"
              ? element.bgColor
              : "transparent",
          fontSize: element.fontSize ?? 20,
          fontWeight,
          fontStyle: element.fontStyle ?? "normal",
          textDecoration: element.textDecoration ?? "none",
          textAlign: element.textAlign ?? "left",
          fontFamily:
            (element.fontSize ?? 20) >= 28 ? theme.headingFont : theme.bodyFont,
          lineHeight: 1.32,
          padding: "4px 6px",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          overflow: "hidden",
        }}
      >
        {element.content ?? ""}
      </div>
    );
  }

  if (element.type === "shape") {
    const kind = element.shapeKind ?? "rect";
    if (kind === "line") {
      return (
        <div
          style={{
            ...baseStyle,
            display: "flex",
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              height: Math.max(2, element.strokeWidth ?? 2),
              backgroundColor:
                element.strokeColor ?? element.bgColor ?? theme.accent,
              borderRadius: 9999,
            }}
          />
        </div>
      );
    }

    const borderRadius =
      kind === "ellipse" ? "9999px" : kind === "rounded" ? "14px" : "2px";

    return (
      <div
        style={{
          ...baseStyle,
          backgroundColor:
            element.bgColor && element.bgColor !== "transparent"
              ? element.bgColor
              : "transparent",
          border:
            element.strokeColor && (element.strokeWidth ?? 0) > 0
              ? `${element.strokeWidth}px solid ${element.strokeColor}`
              : "none",
          borderRadius,
        }}
      />
    );
  }

  if (element.type === "image") {
    return (
      <div
        style={{
          ...baseStyle,
          overflow: "hidden",
          borderRadius: 6,
          backgroundColor: theme.surface,
        }}
      >
        {element.src ? (
          <img
            src={element.src}
            alt={element.content || "Slide graphic"}
            draggable={false}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : null}
      </div>
    );
  }

  return null;
}

export interface SlidePreviewStageProps {
  slide: SlidePage;
  themeId: SlideThemeId;
  scale: number;
  className?: string;
}

export function SlidePreviewStage({
  slide,
  themeId,
  scale,
  className,
}: SlidePreviewStageProps) {
  const theme = getSlideTheme(themeId);
  const bg = slide.backgroundColor || theme.background;
  const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      className={className}
      style={{
        width: SLIDE_LOGICAL_WIDTH * scale,
        height: SLIDE_LOGICAL_HEIGHT * scale,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: SLIDE_LOGICAL_WIDTH,
          height: SLIDE_LOGICAL_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          position: "relative",
          backgroundColor: bg,
          overflow: "hidden",
        }}
      >
        {sorted.map((el) => (
          <SlideElementVisual key={el.id} element={el} themeId={themeId} />
        ))}
      </div>
    </div>
  );
}

export interface SlideCanvasProps {
  slide: SlidePage;
  themeId: SlideThemeId;
  selectedElementId: string | null;
  onSelectElement: (elementId: string | null) => void;
  onUpdateElement: (
    elementId: string,
    patch: Partial<SlideElement>
  ) => void;
  onDeleteElement: (elementId: string) => void;
}

const HANDLES: { id: ResizeHandle; cursor: string; posClass: string }[] = [
  { id: "nw", cursor: "nwse-resize", posClass: "-top-1.5 -left-1.5" },
  { id: "ne", cursor: "nesw-resize", posClass: "-top-1.5 -right-1.5" },
  { id: "sw", cursor: "nesw-resize", posClass: "-bottom-1.5 -left-1.5" },
  { id: "se", cursor: "nwse-resize", posClass: "-bottom-1.5 -right-1.5" },
];

export function SlideCanvas({
  slide,
  themeId,
  selectedElementId,
  onSelectElement,
  onUpdateElement,
  onDeleteElement,
}: SlideCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.75);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [dragDraft, setDragDraft] = useState<DragDraft | null>(null);

  // Sync scale to container dimensions via ResizeObserver (external DOM system)
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const computeScale = () => {
      const rect = node.getBoundingClientRect();
      const padX = 48;
      const padY = 40;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(120, rect.height - padY);
      const nextScale = Math.min(
        availW / SLIDE_LOGICAL_WIDTH,
        availH / SLIDE_LOGICAL_HEIGHT,
        1.15
      );
      setScale(Math.max(0.2, nextScale));
    };

    computeScale();
    const observer = new ResizeObserver(computeScale);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const theme = getSlideTheme(themeId);
  const background = slide.backgroundColor || theme.background;
  const sortedElements = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);

  // If the editing element no longer exists or is no longer selected, treat as not editing
  const activeEditingId =
    editingElementId &&
    editingElementId === selectedElementId &&
    slide.elements.some((el) => el.id === editingElementId && el.type === "text")
      ? editingElementId
      : null;

  const startDrag = (
    event: ReactPointerEvent<HTMLElement>,
    el: SlideElement,
    mode: "move" | ResizeHandle
  ) => {
    if (event.button !== 0) return;
    if (activeEditingId === el.id && mode === "move") return;

    event.stopPropagation();
    onSelectElement(el.id);
    if (activeEditingId && activeEditingId !== el.id) {
      setEditingElementId(null);
    }
    stageRef.current?.focus();

    event.currentTarget.setPointerCapture(event.pointerId);
    setDragDraft({
      id: el.id,
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      x: el.x,
      y: el.y,
      width: el.width,
      height: el.height,
      moved: false,
    });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!dragDraft) return;
    const dx = (event.clientX - dragDraft.startClientX) / scale;
    const dy = (event.clientY - dragDraft.startClientY) / scale;

    if (!dragDraft.moved && Math.abs(dx) < 2 && Math.abs(dy) < 2) {
      return;
    }

    const minW = 28;
    const minH = 12;

    if (dragDraft.mode === "move") {
      setDragDraft({
        ...dragDraft,
        x: Math.round(dragDraft.origX + dx),
        y: Math.round(dragDraft.origY + dy),
        moved: true,
      });
      return;
    }

    let nextX = dragDraft.origX;
    let nextY = dragDraft.origY;
    let nextW = dragDraft.origW;
    let nextH = dragDraft.origH;

    if (dragDraft.mode === "se") {
      nextW = Math.max(minW, Math.round(dragDraft.origW + dx));
      nextH = Math.max(minH, Math.round(dragDraft.origH + dy));
    } else if (dragDraft.mode === "sw") {
      const clampedW = Math.max(minW, Math.round(dragDraft.origW - dx));
      nextX = dragDraft.origX + (dragDraft.origW - clampedW);
      nextW = clampedW;
      nextH = Math.max(minH, Math.round(dragDraft.origH + dy));
    } else if (dragDraft.mode === "ne") {
      nextW = Math.max(minW, Math.round(dragDraft.origW + dx));
      const clampedH = Math.max(minH, Math.round(dragDraft.origH - dy));
      nextY = dragDraft.origY + (dragDraft.origH - clampedH);
      nextH = clampedH;
    } else if (dragDraft.mode === "nw") {
      const clampedW = Math.max(minW, Math.round(dragDraft.origW - dx));
      const clampedH = Math.max(minH, Math.round(dragDraft.origH - dy));
      nextX = dragDraft.origX + (dragDraft.origW - clampedW);
      nextY = dragDraft.origY + (dragDraft.origH - clampedH);
      nextW = clampedW;
      nextH = clampedH;
    }

    setDragDraft({
      ...dragDraft,
      x: nextX,
      y: nextY,
      width: nextW,
      height: nextH,
      moved: true,
    });
  };

  const commitDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (!dragDraft) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (dragDraft.moved) {
      onUpdateElement(dragDraft.id, {
        x: dragDraft.x,
        y: dragDraft.y,
        width: dragDraft.width,
        height: dragDraft.height,
      });
    }
    setDragDraft(null);
  };

  const handleStageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (activeEditingId) return;
    if (!selectedElementId) return;

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onDeleteElement(selectedElementId);
      return;
    }

    if (
      event.key === "ArrowUp" ||
      event.key === "ArrowDown" ||
      event.key === "ArrowLeft" ||
      event.key === "ArrowRight"
    ) {
      const el = slide.elements.find((item) => item.id === selectedElementId);
      if (!el) return;
      event.preventDefault();
      const step = event.shiftKey ? 10 : 2;
      const dx =
        event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
      const dy =
        event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
      onUpdateElement(el.id, { x: el.x + dx, y: el.y + dy });
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-1 items-center justify-center overflow-hidden bg-[var(--bg-canvas)] p-5 select-none"
      onPointerDown={() => {
        onSelectElement(null);
        setEditingElementId(null);
      }}
    >
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={handleStageKeyDown}
        className="relative rounded-md border border-[var(--border-subtle)] outline-none"
        style={{
          width: SLIDE_LOGICAL_WIDTH * scale,
          height: SLIDE_LOGICAL_HEIGHT * scale,
          boxShadow: "var(--shadow-paper)",
        }}
      >
        <div
          style={{
            width: SLIDE_LOGICAL_WIDTH,
            height: SLIDE_LOGICAL_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            position: "relative",
            backgroundColor: background,
            overflow: "hidden",
          }}
        >
          {sortedElements.map((el) => {
            const isSelected = el.id === selectedElementId;
            const isEditing = el.id === activeEditingId;
            const overrideRect =
              dragDraft && dragDraft.id === el.id
                ? {
                    x: dragDraft.x,
                    y: dragDraft.y,
                    width: dragDraft.width,
                    height: dragDraft.height,
                  }
                : undefined;

            const rectX = overrideRect ? overrideRect.x : el.x;
            const rectY = overrideRect ? overrideRect.y : el.y;
            const rectW = overrideRect ? overrideRect.width : el.width;
            const rectH = overrideRect ? overrideRect.height : el.height;

            return (
              <div key={el.id}>
                {!isEditing ? (
                  <SlideElementVisual
                    element={el}
                    themeId={themeId}
                    overrideRect={overrideRect}
                  />
                ) : (
                  <textarea
                    autoFocus
                    value={el.content ?? ""}
                    onChange={(event) =>
                      onUpdateElement(el.id, { content: event.target.value })
                    }
                    onBlur={() => setEditingElementId(null)}
                    onKeyDown={(event) => {
                      event.stopPropagation();
                      if (event.key === "Escape") {
                        setEditingElementId(null);
                      }
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    style={{
                      position: "absolute",
                      left: rectX,
                      top: rectY,
                      width: rectW,
                      height: rectH,
                      zIndex: el.zIndex + 50,
                      color: el.color ?? theme.primaryText,
                      backgroundColor:
                        el.bgColor && el.bgColor !== "transparent"
                          ? el.bgColor
                          : "rgba(79, 70, 229, 0.06)",
                      fontSize: el.fontSize ?? 20,
                      fontWeight:
                        el.fontWeight === "bold"
                          ? 700
                          : el.fontWeight === "semibold"
                            ? 600
                            : 400,
                      fontStyle: el.fontStyle ?? "normal",
                      textDecoration: el.textDecoration ?? "none",
                      textAlign: el.textAlign ?? "left",
                      fontFamily:
                        (el.fontSize ?? 20) >= 28
                          ? theme.headingFont
                          : theme.bodyFont,
                      lineHeight: 1.32,
                      padding: "4px 6px",
                      border: "none",
                      outline: "2px solid var(--accent)",
                      resize: "none",
                      overflow: "hidden",
                    }}
                  />
                )}

                {/* Interactive hit-box + selection frame + resize handles */}
                {!isEditing && (
                  <div
                    onPointerDown={(event) => startDrag(event, el, "move")}
                    onPointerMove={handlePointerMove}
                    onPointerUp={commitDrag}
                    onPointerCancel={commitDrag}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      if (el.type === "text") {
                        onSelectElement(el.id);
                        setEditingElementId(el.id);
                      }
                    }}
                    style={{
                      position: "absolute",
                      left: rectX,
                      top: rectY,
                      width: rectW,
                      height: Math.max(rectH, 14),
                      zIndex: el.zIndex + 20,
                      cursor: dragDraft?.id === el.id ? "grabbing" : "grab",
                      outline: isSelected
                        ? "2px solid var(--accent)"
                        : "1px solid transparent",
                      outlineOffset: 1,
                    }}
                    className="hover:outline-[var(--accent)]/50"
                  >
                    {isSelected &&
                      HANDLES.map((handle) => (
                        <div
                          key={handle.id}
                          onPointerDown={(event) =>
                            startDrag(event, el, handle.id)
                          }
                          onPointerMove={handlePointerMove}
                          onPointerUp={commitDrag}
                          onPointerCancel={commitDrag}
                          style={{ cursor: handle.cursor }}
                          className={`absolute ${handle.posClass} h-3 w-3 rounded-[3px] border-2 border-[var(--accent)] bg-white shadow-sm`}
                        />
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
