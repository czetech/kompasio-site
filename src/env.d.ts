declare module "*.yaml" {
  const content: unknown;
  export default content;
}

declare module "minimasonry" {
  interface MiniMasonryOptions {
    baseWidth?: number;
    container: string | HTMLElement;
    gutter?: number;
    gutterX?: number;
    gutterY?: number;
    minify?: boolean;
    surroundingGutter?: boolean;
    ultimateGutter?: number;
    wedge?: boolean;
  }

  export default class MiniMasonry {
    constructor(options: MiniMasonryOptions);
    layout(): void;
    destroy(): void;
  }
}

interface ImportMetaEnv {
  /** Origin of kompasio-core; overrides the one derived from the page's host. */
  readonly PUBLIC_API_ORIGIN?: string;
}

interface Window {
  /**
   * `kod=…&email=…` from the link in the sign-in e-mail, taken out of the
   * address bar by an inline script on `/prihlasenie`.
   */
  kompasioSignInLink?: string | undefined;
}
