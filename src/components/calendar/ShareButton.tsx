import type { Component } from "solid-js";
import { For, Show, createSignal } from "solid-js";

interface ShareButtonProps {
  title: string;
  /** The share link of the event (plan §5.6). */
  url: string;
}

/**
 * "Zdieľať" (plan §5.6): the phone's share sheet where there is one; elsewhere
 * copying the link and direct links for Facebook, WhatsApp and e-mail.
 */
const ShareButton: Component<ShareButtonProps> = (props) => {
  const [open, setOpen] = createSignal(false);
  const [copied, setCopied] = createSignal(false);

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: props.title, url: props.url });
      } catch {
        // Closed by the person; nothing to do.
      }
      return;
    }
    setCopied(false);
    setOpen(!open());
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const targets = () => [
    [
      "Facebook",
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(props.url)}`,
    ],
    [
      "WhatsApp",
      `https://wa.me/?text=${encodeURIComponent(`${props.title} ${props.url}`)}`,
    ],
    [
      "E-mail",
      `mailto:?subject=${encodeURIComponent(props.title)}&body=${encodeURIComponent(props.url)}`,
    ],
  ];

  return (
    <>
      <button
        type="button"
        aria-expanded={open()}
        onClick={() => void share()}
        class={`text-vibrant-blue hover:bg-shuttle-white-dark bg-shuttle-white
          focus-visible:outline-vibrant-blue inline-flex min-h-11 items-center
          justify-center rounded-full border-2 px-3 text-sm font-medium
          focus-visible:outline-2 focus-visible:outline-offset-2`}
      >
        Zdieľať
      </button>
      <Show when={open()}>
        <div
          class={`bg-shuttle-white col-span-2 flex flex-col gap-y-2 rounded-xl
            border-2 p-3 text-sm`}
        >
          <button
            type="button"
            onClick={() => void copy()}
            class={`text-vibrant-blue-dark min-h-11 text-left font-medium
              underline`}
          >
            Kopírovať odkaz
          </button>
          <Show when={copied()}>
            <p role="status">Odkaz je skopírovaný.</p>
          </Show>
          <For each={targets()}>
            {([label, href]) => (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                class={`text-vibrant-blue-dark flex min-h-11 items-center
                underline`}
              >
                {label}
              </a>
            )}
          </For>
        </div>
      </Show>
    </>
  );
};

export default ShareButton;
