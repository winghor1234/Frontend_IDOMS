/**
 * Continent and zone names.
 *
 * The backend sends these as English strings — `region: 'Asia'`, `subregion: 'South-Eastern
 * Asia'` — because they are the UN's own labels and the join key between the country catalog
 * and the language catalog. Translating them there would mean shipping five copies of a
 * geography table; translating them here costs one bundle and keeps the wire value stable.
 *
 * Keys are the English name in camelCase, produced by `geoKey()` in `shared/geo/geo-names`.
 * A name with no key falls back to the English the server sent, so a future subregion renders
 * as prose rather than as a raw dotted path.
 */
export const en = {
  geo: {
    regions: {
      asia: 'Asia',
      oceania: 'Oceania',
      europe: 'Europe',
      americas: 'Americas',
      africa: 'Africa',
      antarctic: 'Antarctic',
    },
    zones: {
      southEasternAsia: 'South-Eastern Asia',
      easternAsia: 'Eastern Asia',
      southernAsia: 'Southern Asia',
      centralAsia: 'Central Asia',
      westernAsia: 'Western Asia',
      australiaAndNewZealand: 'Australia and New Zealand',
      melanesia: 'Melanesia',
      micronesia: 'Micronesia',
      polynesia: 'Polynesia',
      westernEurope: 'Western Europe',
      northernEurope: 'Northern Europe',
      southernEurope: 'Southern Europe',
      centralEurope: 'Central Europe',
      southeastEurope: 'Southeast Europe',
      easternEurope: 'Eastern Europe',
      northAmerica: 'North America',
      centralAmerica: 'Central America',
      caribbean: 'Caribbean',
      southAmerica: 'South America',
      southernAfrica: 'Southern Africa',
      easternAfrica: 'Eastern Africa',
      westernAfrica: 'Western Africa',
      middleAfrica: 'Middle Africa',
      northernAfrica: 'Northern Africa',
    },
  },
}

/** NO `as const` — the `lo` bundle is typed as this and must not be pinned to English. */
export type GeoI18nBundle = typeof en
