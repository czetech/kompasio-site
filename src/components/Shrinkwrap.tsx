import type { JSX, ParentComponent } from "solid-js";
import { createMemo, createSignal, onMount, splitProps } from "solid-js";
import { makeResizeObserver } from "@solid-primitives/resize-observer";

interface ShrinkwrapProps extends JSX.HTMLAttributes<HTMLDivElement> {
  /** Element placed right after the content, e.g. a breadcrumb separator. */
  after?: JSX.Element;
}

/**
 * Keeps `after` glued to the end of inline `children` even when the children
 * wrap onto several lines: the trailing element is shifted by the difference
 * between the inline content's width and its block container.
 */
const Shrinkwrap: ParentComponent<ShrinkwrapProps> = (props) => {
  let containerRef!: HTMLDivElement;
  let contentRef!: HTMLDivElement;

  const [local, divProps] = splitProps(props, ["class", "after", "children"]);

  const [widthDiff, setWidthDiff] = createSignal(0);

  const translateX = createMemo(() =>
    widthDiff() ? `translateX(${widthDiff()}px)` : undefined,
  );

  const handleContainerResize = () => {
    const { width: containerWidth } = containerRef.getBoundingClientRect();
    const { width: contentWidth } = contentRef.getBoundingClientRect();
    setWidthDiff(contentWidth - containerWidth);
  };

  onMount(() => {
    makeResizeObserver(handleContainerResize).observe(containerRef);
  });

  return (
    <div
      class="flex"
      classList={{ [local.class ?? ""]: !!local.class }}
      {...divProps}
    >
      <div ref={containerRef}>
        <div ref={contentRef} class="inline">
          {local.children}
        </div>
      </div>
      <div style={{ transform: translateX() }}>{local.after}</div>
    </div>
  );
};

export default Shrinkwrap;
