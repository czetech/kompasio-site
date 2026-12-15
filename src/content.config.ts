import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";

import {
  contactSchema,
  donateSchema,
  footerSchema,
  globalSchema,
  guideCategorySchema,
  guideJourneySchema,
  guidesSchema,
  landingSchema,
  legalPageSchema,
  onboardingSchema,
  tagsSchema,
} from "~/content/schemas";

// Singletons are one file each (`content/<name>.yaml`, entry id = name);
// guides categories and journeys are one file per entry, the file name is the
// URL slug. Field shapes live in `src/content/schemas.ts` and `.pages.yml`.

const base = "content";

export const collections = {
  global: defineCollection({
    loader: glob({ pattern: "global.yaml", base }),
    schema: globalSchema,
  }),
  landing: defineCollection({
    loader: glob({ pattern: "landing.yaml", base }),
    schema: landingSchema,
  }),
  guides: defineCollection({
    loader: glob({ pattern: "guides.yaml", base }),
    schema: guidesSchema,
  }),
  guidesCategories: defineCollection({
    loader: glob({ pattern: "*.yaml", base: `${base}/guides_categories` }),
    schema: guideCategorySchema,
  }),
  guidesJourneys: defineCollection({
    loader: glob({ pattern: "*.yaml", base: `${base}/guides_journeys` }),
    schema: guideJourneySchema,
  }),
  contact: defineCollection({
    loader: glob({ pattern: "contact.yaml", base }),
    schema: contactSchema,
  }),
  donate: defineCollection({
    loader: glob({ pattern: "donate.yaml", base }),
    schema: donateSchema,
  }),
  vop: defineCollection({
    loader: glob({ pattern: "vop.yaml", base }),
    schema: legalPageSchema,
  }),
  gdpr: defineCollection({
    loader: glob({ pattern: "gdpr.yaml", base }),
    schema: legalPageSchema,
  }),
  footer: defineCollection({
    loader: glob({ pattern: "footer.yaml", base }),
    schema: footerSchema,
  }),
  tags: defineCollection({
    loader: glob({ pattern: "tags.yaml", base }),
    schema: tagsSchema,
  }),
  onboarding: defineCollection({
    loader: glob({ pattern: "onboarding.yaml", base }),
    schema: onboardingSchema,
  }),
};
