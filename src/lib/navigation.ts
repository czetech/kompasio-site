import { getSingleton } from "~/lib/content";

export interface NavItem {
  title: string;
  href: string;
  /** Regular expression source matched against the current pathname. */
  test?: string;
}

const global = await getSingleton("global");

export const navItemsPrimary: NavItem[] = [
  {
    title: global.data.navItemPlaces,
    href: "/app/sk/map/zoznam",
    test: "^/app/sk/map/",
  },
  {
    title: global.data.navItemGuides,
    href: "/navody",
    test: "^/(?:navody|zivotne-situacie)(?:/|$)",
  },
  {
    title: global.data.navItemEvents,
    href: "/kalendar",
    test: "^/kalendar(?:/|$)",
  },
  {
    title: global.data.navItemContact,
    href: "/kontakt",
  },
  {
    title: global.data.navItemDonate,
    href: "/podpora",
  },
];

export const navItemsSecondary: NavItem[] = [
  {
    title: global.data.navItemTerms,
    href: "/vop",
  },
  {
    title: global.data.navItemGdpr,
    href: "/gdpr",
  },
];
