/**
 * Single source of truth for company NAP (name, address, phone).
 * Every visible address, schema block and machine-readable map imports from
 * here so the details stay identical everywhere — consistency matters for
 * local search and knowledge-panel signals.
 */

export const company = {
  name: "Vedha Technologies",
  legalName: "Vedha Technologies LLC-FZ",
  email: "info@vedha.ae",
  /** E.164 for tel: links and schema */
  phone: "+971506583342",
  /** Human-readable phone, as shown in the UI */
  phoneDisplay: "(+971) 50 658 3342",
  address: {
    street: "3101, Prism Tower",
    area: "Business Bay",
    city: "Dubai",
    country: "United Arab Emirates",
    countryCode: "AE",
  },
} as const;

/** Address lines for multi-line display (footer, contact, legal). */
export const addressLines = [
  `${company.address.street},`,
  `${company.address.area}, ${company.address.city},`,
  company.address.country,
] as const;

/** Single-line address for meta descriptions, llms.txt, alt text. */
export const addressInline = `${company.address.street}, ${company.address.area}, ${company.address.city}, ${company.address.country}`;

/** Short locality string for titles / kickers. */
export const localityShort = `${company.address.area}, ${company.address.city}`;

export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Prism Tower, ${company.address.area}, ${company.address.city}`
)}`;

/** schema.org PostalAddress, reused by Organization / Service providers. */
export const postalAddressSchema = {
  "@type": "PostalAddress",
  streetAddress: `${company.address.street}, ${company.address.area}`,
  addressLocality: company.address.city,
  addressRegion: company.address.city,
  addressCountry: company.address.countryCode,
} as const;
