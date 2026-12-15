import { z } from "astro/zod";

/**
 * Zod schemas for the YAML content in `content/`.
 *
 * The field shapes mirror `.pages.yml` (Pages CMS). Keep both in sync when a
 * field is added or renamed. These schemas are shared by the Astro content
 * collections (`src/content.config.ts`) and the Algolia indexer, which reads the
 * same YAML files outside of Astro.
 */

export const uuidSchema = z.uuid();

export const globalSchema = z.object({
  metaTitle: z.string(),
  metaDescription: z.string(),
  metaKeywords: z.array(z.string()).optional(),
  navItemPlaces: z.string(),
  navItemGuides: z.string(),
  navItemEvents: z.string(),
  navItemContact: z.string(),
  navItemDonate: z.string(),
  navItemTerms: z.string(),
  navItemGdpr: z.string(),
  searchPlaceholder: z.string(),
});

/** `namespace:value`, as kompasio-core accepts tag keys. */
export const tagKeySchema = z.string().regex(/^[a-z0-9-]+:[a-z0-9+.-]+$/);

/**
 * The shared vocabulary (plan P9), sent to kompasio-core by CI: event types,
 * regions and age groups. Keys are referenced by data in the core, so only
 * labels should change.
 */
export const tagsSchema = z.object({
  namespaces: z
    .array(
      z.object({
        key: z.string().regex(/^[a-z0-9-]+$/),
        label: z.string(),
        tags: z.array(z.object({ key: tagKeySchema, label: z.string() })),
      }),
    )
    .superRefine((namespaces, ctx) => {
      for (const [i, namespace] of namespaces.entries()) {
        for (const [j, tag] of namespace.tags.entries()) {
          if (!tag.key.startsWith(`${namespace.key}:`)) {
            ctx.addIssue({
              code: "custom",
              path: [i, "tags", j, "key"],
              message: `${tag.key} does not start with ${namespace.key}:`,
            });
          }
        }
      }
    }),
});

/**
 * Questions of the questionnaire (plan P19, October design §4.2). Each answer
 * stands for tags; the calendar uses those of `region` and `age`.
 */
export const onboardingSchema = z.object({
  questions: z.array(
    z.object({
      key: z.string().regex(/^[a-z0-9-]+$/),
      title: z.string(),
      hint: z.string().optional(),
      type: z.enum(["single", "multi"]),
      options: z
        .array(
          z.object({ label: z.string(), tags: z.array(tagKeySchema).min(1) }),
        )
        .min(1),
    }),
  ),
});

export type Tags = z.infer<typeof tagsSchema>;
export type Onboarding = z.infer<typeof onboardingSchema>;

export const cardColorSchema = z.enum(["blue", "orange", "white"]);

export const landingSchema = z.object({
  heroTitle: z.string(),
  heroImage: z.string(),
  cards: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      color: cardColorSchema.default("white"),
      image: z.string().optional(),
      description: z.string().optional(),
    }),
  ),
});

export const guidesSchema = z.object({
  featured: z.array(uuidSchema).default([]),
});

export const guideCategorySchema = z.object({
  title: z.string(),
  description: z.string().default(""),
  uuid: uuidSchema,
});

export const guideTaskSchema = z.object({
  body: z.string(),
  uuid: uuidSchema,
});

export const guideStepSchema = z.object({
  title: z.string(),
  body: z.string(),
  tasks: z.array(guideTaskSchema).optional(),
  uuid: uuidSchema,
});

export const guideJourneyTypeSchema = z.enum(["knowledge", "journey"]);

export const guideJourneySchema = z.object({
  title: z.string(),
  active: z.boolean().default(false),
  category: uuidSchema,
  type: guideJourneyTypeSchema,
  description: z.string().default(""),
  steps: z.array(guideStepSchema).min(1),
  uuid: uuidSchema,
});

export const contactSchema = z.object({
  title: z.string(),
  body: z.string(),
  cardTitle: z.string(),
  emailLabel: z.string(),
  emailAddress: z.string(),
});

export const donateSchema = z.object({
  title: z.string(),
  body: z.string(),
  stripePayButtonId: z.string().optional(),
  stripePublishableKey: z.string().optional(),
});

export const legalPageSchema = z.object({
  title: z.string(),
  body: z.string(),
});

export const footerSchema = z.object({
  newPointText: z.string(),
  newPointUrl: z.string(),
  howItWorksText: z.string(),
  howItWorksUrl: z.string(),
  supportUsText: z.string(),
  supportUsUrl: z.string(),
  facebookUrl: z.string().optional(),
  instagramUrl: z.string().optional(),
  youtubeUrl: z.string().optional(),
  linkedinUrl: z.string().optional(),
  githubUrl: z.string().optional(),
  earthUrl: z.string().optional(),
  fundingHeadline: z.string().optional(),
  fundingText: z.string().optional(),
  partners: z
    .array(
      z.object({
        title: z.string(),
        image: z.string(),
      }),
    )
    .default([]),
});

export const cookieConsentSchema = z.object({
  consentTitle: z.string(),
  consentDescription: z.string(),
  consentPrimaryButton: z.string(),
  consentSecondaryButton: z.string(),
  consentSettingsButton: z.string(),
  settingsTitle: z.string(),
  settingsSaveButton: z.string(),
  settingsAcceptAllButton: z.string(),
  settingsRejectAllButton: z.string(),
  settingsCloseButton: z.string(),
  settingsTableCol1: z.string(),
  settingsTableCol2: z.string(),
  settingsTableCol3: z.string(),
  settingsTableCol4: z.string(),
  settingsBlocksUsageTitle: z.string(),
  settingsBlocksUsageDescription: z.string(),
  settingsBlocksNecessaryTitle: z.string(),
  settingsBlocksNecessaryDescription: z.string(),
  settingsBlocksNecessaryCookie1Col1: z.string(),
  settingsBlocksNecessaryCookie1Col2: z.string(),
  settingsBlocksNecessaryCookie1Col3: z.string(),
  settingsBlocksNecessaryCookie1Col4: z.string(),
  settingsBlocksNecessaryCookie2Col1: z.string(),
  settingsBlocksNecessaryCookie2Col2: z.string(),
  settingsBlocksNecessaryCookie2Col3: z.string(),
  settingsBlocksNecessaryCookie2Col4: z.string(),
  settingsBlocksNecessaryCookie3Col1: z.string(),
  settingsBlocksNecessaryCookie3Col2: z.string(),
  settingsBlocksNecessaryCookie3Col3: z.string(),
  settingsBlocksNecessaryCookie3Col4: z.string(),
  settingsBlocksNecessaryCookie4Col1: z.string(),
  settingsBlocksNecessaryCookie4Col2: z.string(),
  settingsBlocksNecessaryCookie4Col3: z.string(),
  settingsBlocksNecessaryCookie4Col4: z.string(),
  settingsBlocksNecessaryCookie5Col1: z.string(),
  settingsBlocksNecessaryCookie5Col2: z.string(),
  settingsBlocksNecessaryCookie5Col3: z.string(),
  settingsBlocksNecessaryCookie5Col4: z.string(),
  settingsBlocksNecessaryCookie6Col1: z.string(),
  settingsBlocksNecessaryCookie6Col2: z.string(),
  settingsBlocksNecessaryCookie6Col3: z.string(),
  settingsBlocksNecessaryCookie6Col4: z.string(),
  settingsBlocksNecessaryCookie7Col1: z.string(),
  settingsBlocksNecessaryCookie7Col2: z.string(),
  settingsBlocksNecessaryCookie7Col3: z.string(),
  settingsBlocksNecessaryCookie7Col4: z.string(),
  settingsBlocksAnalyticsTitle: z.string(),
  settingsBlocksAnalyticsDescription: z.string(),
  settingsBlocksAnalyticsCookie1Col1: z.string(),
  settingsBlocksAnalyticsCookie1Col2: z.string(),
  settingsBlocksAnalyticsCookie1Col3: z.string(),
  settingsBlocksAnalyticsCookie1Col4: z.string(),
  settingsBlocksAnalyticsCookie2Col1: z.string(),
  settingsBlocksAnalyticsCookie2Col2: z.string(),
  settingsBlocksAnalyticsCookie2Col3: z.string(),
  settingsBlocksAnalyticsCookie2Col4: z.string(),
  settingsBlocksInfoTitle: z.string(),
  settingsBlocksInfoDescription: z.string(),
});

export type GuideCategory = z.infer<typeof guideCategorySchema>;
export type GuideJourney = z.infer<typeof guideJourneySchema>;
export type GuideStep = z.infer<typeof guideStepSchema>;
export type GuideTask = z.infer<typeof guideTaskSchema>;
export type CookieConsentContent = z.infer<typeof cookieConsentSchema>;
