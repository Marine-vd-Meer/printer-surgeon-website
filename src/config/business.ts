/**
 * Central business configuration for Printer Surgeon.
 *
 * ARCHITECTURAL RULE:
 * Store all verified business information in this single file so contact details,
 * addresses, hours, structured data (JSON-LD), email templates, and footer links
 * stay 100% consistent everywhere on the site.
 *
 * STRICT AUTHENTICITY RULE:
 * Never insert fabricated phone numbers, hours, reviews, warranties, or prices.
 * Any detail not yet supplied by the business owner MUST remain `null`.
 * Run `npm run check:launch` before production deployment to verify all null items
 * have been populated with verified business information.
 */

export interface BusinessHoursEntry {
  days: string;
  hours: string;
  schemaDays: string[];
  opens?: string;
  closes?: string;
}

export interface BusinessConfig {
  name: string;
  legalName: string;
  tagline: string;
  slogan: string;
  philosophy: string;
  bibleReference: string;
  shortDescription: string;
  siteUrl: string;
  locale: string;
  location: {
    streetAddress: string;
    entranceNote: string;
    suburb: string;
    city: string;
    province: string;
    country: string;
    countryCode: string;
    postalCode: string | null;
    googleMapsDirectionsUrl: string;
    googleMapsPlaceUrl: string | null;
    serviceArea: string[];
  };
  contact: {
    /** Display telephone number, e.g. '012 000 0000'. Set to null until verified. */
    phoneDisplay: string | null;
    /** E.164 telephone link value, e.g. '+27120000000'. Set to null until verified. */
    phoneHref: string | null;
    /** Display WhatsApp number. Set to null until verified. */
    whatsappDisplay: string | null;
    /** Digits-only international WhatsApp number (no +, spaces, or dashes), e.g. '27820000000'. */
    whatsappDigits: string | null;
    whatsappDefaultMessage: string;
    /** Public email shown on Contact page & Footer. Set to null until verified. */
    publicEmail: string | null;
  };
  /** Verified operating hours. Leave empty array until confirmed by the business owner. */
  hours: BusinessHoursEntry[];
  privacy: {
    informationOfficerEmail: string | null;
    enquiryRetentionStatement: string;
    lastUpdated: string;
  };
  features: {
    /**
     * Future Workshop OS Repair Tracking feature flag.
     * MUST remain `false` until authenticated token/OTP server proxy is built and verified.
     * Never expose sequential job numbers or internal Supabase endpoints publicly.
     */
    repairTrackingEnabled: false;
  };
}

const rawSiteUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.PUBLIC_SITE_URL) ||
  'https://printersurgeon.co.za';

export const BUSINESS: BusinessConfig = {
  name: 'Printer Surgeon',
  legalName: 'Printer Surgeon',
  tagline: 'The Digital Hospital',
  slogan: 'Reviving Printers with Precision',
  philosophy: 'The Old Made New',
  bibleReference: '2 Cor 5:17',
  shortDescription:
    'Professional printer repairs, servicing, computer & laptop repairs, and IT support in Menlo Park, Pretoria.',
  siteUrl: rawSiteUrl.replace(/\/+$/, ''),
  locale: 'en_ZA',
  location: {
    streetAddress: '311 Lynnwood Road',
    entranceNote: 'ENTRANCE IN OX STREET',
    suburb: 'Menlo Park',
    city: 'Pretoria',
    province: 'Gauteng',
    country: 'South Africa',
    countryCode: 'ZA',
    postalCode: '0081',
    googleMapsDirectionsUrl:
      'https://www.google.com/maps/search/?api=1&query=311+Lynnwood+Road+Menlo+Park+Pretoria+South+Africa',
    googleMapsPlaceUrl: null,
    serviceArea: ['Menlo Park', 'Lynnwood', 'Pretoria East', 'Pretoria'],
  },
  contact: {
    // TODO [LAUNCH]: Populate verified Printer Surgeon telephone, WhatsApp & public email below.
    phoneDisplay: null,
    phoneHref: null,
    whatsappDisplay: null,
    whatsappDigits: null,
    whatsappDefaultMessage:
      'Hello Printer Surgeon, I would like to enquire about a printer or IT repair.',
    publicEmail: null,
  },
  hours: [
    // TODO [LAUNCH]: Populate verified operating hours, e.g.:
    // { days: 'Monday – Friday', hours: '08:00 – 17:00', schemaDays: ['Monday','Tuesday','Wednesday','Thursday','Friday'], opens: '08:00', closes: '17:00' },
  ],
  privacy: {
    informationOfficerEmail: null,
    enquiryRetentionStatement:
      'We retain website enquiry information only for as long as reasonably necessary to respond to your request, manage related workshop communication, or meet applicable South African record-keeping obligations.',
    lastUpdated: 'November 2026',
  },
  features: {
    repairTrackingEnabled: false,
  },
};

export function getWhatsAppUrl(customMessage?: string): string | null {
  if (!BUSINESS.contact.whatsappDigits) return null;
  const text = encodeURIComponent(customMessage || BUSINESS.contact.whatsappDefaultMessage);
  return `https://wa.me/${BUSINESS.contact.whatsappDigits}?text=${text}`;
}

export function getTelUrl(): string | null {
  if (!BUSINESS.contact.phoneHref) return null;
  return `tel:${BUSINESS.contact.phoneHref}`;
}

export function getFullAddress(): string {
  const { streetAddress, suburb, city, country } = BUSINESS.location;
  return `${streetAddress}, ${suburb}, ${city}, ${country}`;
}
