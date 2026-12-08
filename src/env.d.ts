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
