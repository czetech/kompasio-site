import { unified, type Plugin } from "unified";
import type { Element, Root } from "hast";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeExternalLinks from "rehype-external-links";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";

/**
 * Markdown rendering shared by the site (`Markdown.astro`) and the Algolia
 * indexer, so search snippets contain the same HTML as the pages.
 *
 * Content comes from Pages CMS rich-text fields: GitHub-flavoured Markdown that
 * may contain raw HTML. External links open in a new tab with `nofollow`.
 */

export interface RenderMarkdownOptions {
  /** Wrap tables in a horizontally scrollable container. */
  scrollableTables?: boolean;
}

/** Wraps every `<table>` in `<div class="markdown-scrollable">`. */
const rehypeScrollableTables: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "table" || !parent || index === undefined) return;
    const wrapper: Element = {
      type: "element",
      tagName: "div",
      properties: { className: ["markdown-scrollable"] },
      children: [node],
    };
    parent.children.splice(index, 1, wrapper);
    // Do not descend into the wrapper we just inserted.
    return index + 1;
  });
};

export const renderMarkdown = async (
  content: string,
  options: RenderMarkdownOptions = {},
): Promise<string> => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw);

  if (options.scrollableTables) {
    processor.use(rehypeScrollableTables);
  }

  const file = await processor
    .use(rehypeExternalLinks, {
      rel: ["nofollow", "noopener", "noreferrer"],
      target: "_blank",
    })
    .use(rehypeStringify)
    .process(content);

  return String(file);
};
