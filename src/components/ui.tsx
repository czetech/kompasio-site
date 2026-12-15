import type { Component, JSX, ParentComponent } from "solid-js";
import { Show, createUniqueId, splitProps } from "solid-js";

/**
 * Building blocks of the account and calendar screens (plan §4.3, §5.5): the
 * label above each field, errors next to the field and announced to screen
 * readers, targets at least 44 px high.
 */

interface FieldProps extends JSX.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  ref?: HTMLInputElement | ((element: HTMLInputElement) => void);
}

export const Field: Component<FieldProps> = (props) => {
  const [local, inputProps] = splitProps(props, [
    "label",
    "hint",
    "error",
    "id",
    "class",
  ]);
  const id = local.id ?? createUniqueId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = () =>
    [local.hint ? hintId : "", local.error ? errorId : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div class="flex flex-col gap-y-1">
      <label for={id} class="font-medium">
        {local.label}
      </label>
      <Show when={local.hint}>
        <p id={hintId} class="text-frontier-gray text-sm">
          {local.hint}
        </p>
      </Show>
      <input
        id={id}
        aria-invalid={local.error ? true : undefined}
        aria-describedby={describedBy()}
        class={`text-space-blue focus:outline-vibrant-blue min-h-12 rounded-xl
          border-2 px-4 py-2 focus:outline-2 focus:outline-offset-2`}
        classList={{
          "border-red-orange": !!local.error,
          "border-frontier-gray": !local.error,
          [local.class ?? ""]: !!local.class,
        }}
        {...inputProps}
      />
      <Show when={local.error}>
        <p id={errorId} class="text-red-orange text-sm" role="alert">
          {local.error}
        </p>
      </Show>
    </div>
  );
};

interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  busy?: boolean;
  ref?: HTMLButtonElement | ((element: HTMLButtonElement) => void);
}

const buttonBase = `inline-flex min-h-12 items-center justify-center rounded-full
  px-6 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-60
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-vibrant-blue`;

export const PrimaryButton: ParentComponent<ButtonProps> = (props) => {
  const [local, buttonProps] = splitProps(props, ["busy", "class", "children"]);
  return (
    <button
      type="submit"
      disabled={local.busy}
      aria-busy={local.busy ? true : undefined}
      class={`${buttonBase} bg-vibrant-blue text-shuttle-white
        hover:bg-vibrant-blue-dark`}
      classList={{ [local.class ?? ""]: !!local.class }}
      {...buttonProps}
    >
      {local.children}
    </button>
  );
};

export const SecondaryButton: ParentComponent<ButtonProps> = (props) => {
  const [local, buttonProps] = splitProps(props, ["busy", "class", "children"]);
  return (
    <button
      type="button"
      disabled={local.busy}
      aria-busy={local.busy ? true : undefined}
      class={`${buttonBase} text-vibrant-blue hover:bg-shuttle-white-dark
        border-2`}
      classList={{ [local.class ?? ""]: !!local.class }}
      {...buttonProps}
    >
      {local.children}
    </button>
  );
};

/** A button that looks like a link, for secondary actions in running text. */
export const TextButton: ParentComponent<ButtonProps> = (props) => {
  const [local, buttonProps] = splitProps(props, ["busy", "class", "children"]);
  return (
    <button
      type="button"
      disabled={local.busy}
      class={`text-vibrant-blue-dark min-h-11 font-medium underline
        disabled:opacity-60`}
      classList={{ [local.class ?? ""]: !!local.class }}
      {...buttonProps}
    >
      {local.children}
    </button>
  );
};

type NoticeKind = "info" | "success" | "error";

/** A message for the whole form: errors are alerts, the rest polite status. */
export const Notice: ParentComponent<{ kind: NoticeKind }> = (props) => (
  <div
    role={props.kind === "error" ? "alert" : "status"}
    class="rounded-xl border-2 px-4 py-3"
    classList={{
      "border-red-orange text-red-orange-dark": props.kind === "error",
      "border-vibrant-blue text-space-blue": props.kind === "info",
      "border-vibrant-blue bg-vibrant-blue text-shuttle-white":
        props.kind === "success",
    }}
  >
    {props.children}
  </div>
);

/** A titled block of the account page. */
export const Panel: ParentComponent<{ title: string; id?: string }> = (
  props,
) => {
  const headingId = createUniqueId();
  return (
    <section
      id={props.id}
      aria-labelledby={headingId}
      class="flex flex-col gap-y-4 rounded-2xl border-2 p-6"
    >
      <h2 id={headingId} class="text-vibrant-blue text-xl font-semibold">
        {props.title}
      </h2>
      {props.children}
    </section>
  );
};

/** Shown while an island waits for the API. */
export const Loading: Component = () => (
  <p role="status" class="text-frontier-gray">
    Načítava sa…
  </p>
);

/** Links that look like `PrimaryButton` and `SecondaryButton`. */
export const LINK_BUTTON = {
  primary: `${buttonBase} bg-vibrant-blue text-shuttle-white
    hover:bg-vibrant-blue-dark`,
  secondary: `${buttonBase} text-vibrant-blue hover:bg-shuttle-white-dark
    border-2`,
} as const;

interface ChipProps extends Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-pressed"
> {
  pressed: boolean;
}

/** An on/off switch drawn as a pill: the calendar's filters, the form's choices. */
export const Chip: ParentComponent<ChipProps> = (props) => {
  const [local, buttonProps] = splitProps(props, [
    "pressed",
    "class",
    "children",
  ]);
  return (
    <button
      type="button"
      aria-pressed={local.pressed}
      class={`focus-visible:outline-vibrant-blue inline-flex min-h-10
        items-center justify-center gap-x-2 rounded-full border-2 px-3.5 text-sm
        font-medium whitespace-nowrap focus-visible:outline-2
        focus-visible:outline-offset-2`}
      classList={{
        "bg-red-orange border-red-orange text-shuttle-white": local.pressed,
        "border-frontier-gray/50 bg-shuttle-white text-space-blue hover:bg-shuttle-white-dark":
          !local.pressed,
        [local.class ?? ""]: !!local.class,
      }}
      {...buttonProps}
    >
      {local.children}
    </button>
  );
};
