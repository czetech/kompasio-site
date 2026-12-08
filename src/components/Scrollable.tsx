import type { ParentComponent } from "solid-js";
import { createMemo, createSignal, onMount } from "solid-js";
import { createPresence } from "@solid-primitives/presence";
import { createStore, produce } from "solid-js/store";
import { makeEventListener } from "@solid-primitives/event-listener";
import { makeResizeObserver } from "@solid-primitives/resize-observer";

interface ScrollableProps {
  class?: string;
  /** Horizontal room reserved for the custom track, in Tailwind spacing units. */
  paddingTrack?: number;
}

const BORDER_WIDTH = 2;
const MIN_THUMB_SIZE = 32;

/**
 * Vertically scrollable area with a custom scrollbar drawn in the component's
 * padding. The native scrollbar is hidden; the thumb is draggable and the track
 * is clickable.
 */
const Scrollable: ParentComponent<ScrollableProps> = (props) => {
  let componentRef!: HTMLDivElement;
  let scrollableRef!: HTMLDivElement;
  let contentRef!: HTMLDivElement;
  let trackRef!: HTMLDivElement;
  let thumbRef!: HTMLDivElement;

  const [scrollable, setScrollable] = createStore({
    clientHeight: 0,
    scrollHeight: 0,
  });
  const [padding, setPadding] = createStore({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  });
  const [scroll, setScroll] = createSignal(0);

  const trackSize = createMemo(
    () => scrollable.clientHeight - padding.top - padding.bottom,
  );

  const thumbSize = createMemo(() => {
    const viewableRatio = scrollable.clientHeight / scrollable.scrollHeight;
    return Math.max(MIN_THUMB_SIZE, viewableRatio * scrollable.clientHeight);
  });

  const thumbTravelDistance = () =>
    trackSize() - thumbSize() - BORDER_WIDTH * 2;

  const maxScrollTop = () => scrollable.scrollHeight - scrollable.clientHeight;

  const thumbPosition = createMemo(() => {
    const scrollPercentage = scroll() / maxScrollTop();
    return scrollPercentage * thumbTravelDistance();
  });

  const { isVisible } = createPresence(thumbPosition, {
    transitionDuration: 500,
  });

  const paddingTopStyle = createMemo(() => `${padding.top}px`);
  const paddingRightStyle = createMemo(() => `${padding.right}px`);
  const paddingBottomStyle = createMemo(() => `${padding.bottom}px`);
  const paddingLeftStyle = createMemo(() => `${padding.left}px`);
  const trackSizeStyle = createMemo(() => `${trackSize()}px`);
  const trackOpacityStyle = createMemo(() => (isVisible() ? "0.2" : "1"));
  const thumbSizeStyle = createMemo(() => `${thumbSize()}px`);
  const thumbPositionTranslate = createMemo(
    () => `translateY(${thumbPosition()}px)`,
  );
  const maskStyle = createMemo(
    () => `linear-gradient(
      to bottom,
      transparent 0,
      black ${paddingTopStyle()},
      black calc(100% - ${paddingBottomStyle()}),
      transparent 100%
    )`,
  );

  const handlePointerdown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const { clientX, clientY } = event;
    const trackRect = trackRef.getBoundingClientRect();
    if (
      clientY < trackRect.top ||
      clientX > trackRect.right ||
      clientY > trackRect.bottom ||
      clientX < trackRect.left
    ) {
      return;
    }

    event.preventDefault();

    let startScroll: number;
    const thumbRect = thumbRef.getBoundingClientRect();
    if (clientY < thumbRect.top || clientY > thumbRect.bottom) {
      // Click on the track outside the thumb: jump there, then allow dragging.
      if (thumbTravelDistance() <= 0) return;
      const clickYOnTrack = clientY - trackRect.top;
      const targetThumbY = clickYOnTrack - thumbSize() / 2;
      const scrollPercentage = targetThumbY / thumbTravelDistance();
      startScroll = Math.max(
        0,
        Math.min(scrollPercentage * maxScrollTop(), maxScrollTop()),
      );
      scrollableRef.scrollTop = startScroll;
    } else {
      startScroll = scroll();
    }

    const handleTouchmove = (moveEvent: TouchEvent) => {
      moveEvent.preventDefault();
    };

    const handlePointermove = (moveEvent: PointerEvent) => {
      const deltaY = moveEvent.clientY - clientY;
      const scrollRatio = maxScrollTop() / (trackSize() - thumbSize());
      scrollableRef.scrollTop = startScroll + deltaY * scrollRatio;
    };

    const handlePointerup = () => {
      clearTouchmove();
      clearPointermove();
      clearPointerup();
    };

    const clearTouchmove = makeEventListener(
      document,
      "touchmove",
      handleTouchmove,
      { passive: false },
    );
    const clearPointermove = makeEventListener(
      document,
      "pointermove",
      handlePointermove,
      { passive: true },
    );
    const clearPointerup = makeEventListener(
      document,
      "pointerup",
      handlePointerup,
      { passive: true },
    );
  };

  const measureScrollable = () => {
    setScrollable(
      produce((scrollable) => {
        scrollable.clientHeight = scrollableRef.clientHeight;
        scrollable.scrollHeight = scrollableRef.scrollHeight;
      }),
    );
  };

  const handleScroll = () => {
    setScroll(scrollableRef.scrollTop);
  };

  onMount(() => {
    const componentStyle = window.getComputedStyle(componentRef);
    setPadding({
      top: parseFloat(componentStyle.paddingTop),
      right: parseFloat(componentStyle.paddingRight),
      bottom: parseFloat(componentStyle.paddingBottom),
      left: parseFloat(componentStyle.paddingLeft),
    });

    makeEventListener(componentRef, "pointerdown", handlePointerdown);
    makeResizeObserver(measureScrollable).observe(scrollableRef);
    makeResizeObserver(measureScrollable).observe(contentRef);
    makeEventListener(scrollableRef, "scroll", handleScroll, { passive: true });
  });

  return (
    <div
      ref={componentRef}
      class="relative h-full"
      classList={{ [props.class ?? ""]: !!props.class }}
      style={{
        "--padding-right": paddingRightStyle(),
        "--track-opacity": trackOpacityStyle(),
        "--padding-track": String(props.paddingTrack ?? 20),
      }}
    >
      <div
        ref={scrollableRef}
        class={`scrollbar-hide absolute top-0 left-0 h-full w-full
          overflow-y-auto pr-(--padding-right)
          md:pr-[calc(var(--padding-right)_+_(var(--spacing)_*_var(--padding-track)))]`}
        style={{
          "padding-top": paddingTopStyle(),
          "padding-bottom": paddingBottomStyle(),
          "padding-left": paddingLeftStyle(),
          "mask-image": maskStyle(),
          "-webkit-mask-image": maskStyle(),
        }}
      >
        <div ref={contentRef}>{props.children}</div>
      </div>
      <div
        ref={trackRef}
        class={`text-vibrant-blue pointer-events-none absolute right-0 w-4
          flex-none rounded-full bg-white opacity-(--track-opacity)
          transition-opacity duration-1000 md:right-(--padding-right)
          md:opacity-100`}
        style={{
          top: paddingTopStyle(),
          "border-width": `${BORDER_WIDTH}px`,
          height: trackSizeStyle(),
        }}
      >
        <div
          ref={thumbRef}
          class="absolute w-[12px] cursor-pointer rounded-full bg-current"
          style={{
            height: thumbSizeStyle(),
            transform: thumbPositionTranslate(),
          }}
        />
      </div>
    </div>
  );
};

export default Scrollable;
