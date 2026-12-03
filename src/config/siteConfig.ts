export const ENQUIRY_TYPES = [
  'Technology Innovator / Solution Provider',
  'Data Center Operator / Builder',
  'Strategic Partner',
  'Other',
] as const;

export const REGIONS = [
  'North America',
  'Middle East / GCC',
  'APAC',
  'Other / Global',
] as const;

export type EnquiryType = (typeof ENQUIRY_TYPES)[number];
export type EnquiryRegion = (typeof REGIONS)[number];

export const SITE_ASSETS = {
  logo: '/assets/aistudio/6bcd0630-030f-4753-b218-4d8938afa897_96826a68.jpg',
  serverRack: '/assets/aistudio/9603ee0e-5197-4510-b8fe-2909fbb657e7_1a9e1480.jpg',
  dataCenterExterior: '/assets/aistudio/604db4f9-3261-49f9-ae7f-574d3e87d44a_4eda1f82.jpg',
  networkEquipment: '/assets/aistudio/e9d63395-a6de-420d-a650-3bfa3f45e63b_ca5be1ed.jpg',
} as const;

export const CONTACT_DETAILS = {
  email: 'aquagen.ventures@gmail.com',
  linkedinUrl: 'https://linkedin.com',
  // Editable placeholders until final business phone and office address are supplied
  telephonePlaceholder: '[Telephone number to be added]',
  officeAddressPlaceholder: '[Office address to be added]',
} as const;

export const NAV_LINKS = [
  { label: 'About Us', href: '#about', id: 'about' },
  { label: 'For Innovators', href: '#innovators', id: 'innovators' },
  { label: 'For Operators', href: '#operators', id: 'operators' },
  { label: 'Global Markets', href: '#markets', id: 'markets' },
] as const;
