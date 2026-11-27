export type ServiceIconName = 'printer' | 'wrench' | 'laptop' | 'network';

export interface ServiceItem {
  id: string;
  code: string;
  title: string;
  shortDescription: string;
  detailedIntro: string;
  icon: ServiceIconName;
  accent: 'cyan' | 'magenta';
  capabilities: string[];
  enquiryCategory: 'Printer' | 'Laptop' | 'Desktop computer' | 'IT support';
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'printer-repairs',
    code: 'DEPT 01 // DIAGNOSTICS & REPAIR',
    title: 'Printer Repairs',
    shortDescription:
      'Professional diagnosis and repair of mechanical, electrical, paper feeding and print quality problems.',
    detailedIntro:
      'When your printer stops working mid-task or produces inconsistent output, we inspect the root mechanical, electronic, or print-path fault carefully rather than guessing at symptoms.',
    icon: 'printer',
    accent: 'cyan',
    capabilities: [
      'Paper jams',
      'Paper feeding problems',
      'Print quality issues',
      'Error messages',
      'Mechanical faults',
      'Connectivity problems',
    ],
    enquiryCategory: 'Printer',
  },
  {
    id: 'printer-servicing',
    code: 'DEPT 02 // PREVENTATIVE CARE',
    title: 'Printer Servicing',
    shortDescription:
      'Preventative maintenance, cleaning, inspection and general printer care.',
    detailedIntro:
      'Dust, worn rollers, and accumulated residue gradually shorten printer life and degrade print output. Regular servicing keeps your equipment reliable and helps prevent avoidable breakdowns.',
    icon: 'wrench',
    accent: 'cyan',
    capabilities: [
      'General maintenance',
      'Internal cleaning',
      'Feed roller inspection',
      'Preventative maintenance',
      'Performance-related troubleshooting',
    ],
    enquiryCategory: 'Printer',
  },
  {
    id: 'computer-laptop-repairs',
    code: 'DEPT 03 // SYSTEMS RESTORATION',
    title: 'Computer and Laptop Repairs',
    shortDescription:
      'Troubleshooting, hardware upgrades, maintenance and software-related repairs.',
    detailedIntro:
      'From sluggish workstations and failing hardware components to operating system faults, we diagnose and restore laptops and desktop computers with structured testing and careful workmanship.',
    icon: 'laptop',
    accent: 'magenta',
    capabilities: [
      'Hardware troubleshooting',
      'Software troubleshooting',
      'Hardware upgrades',
      'Operating system problems',
      'General maintenance',
    ],
    enquiryCategory: 'Laptop',
  },
  {
    id: 'it-support',
    code: 'DEPT 04 // TECHNICAL ASSISTANCE',
    title: 'IT Support',
    shortDescription:
      'Printer installation, networking, driver configuration, software troubleshooting and technical assistance.',
    detailedIntro:
      'Even a healthy printer or computer needs clean setup and dependable connectivity. We assist homes and businesses in Pretoria with installation, network sharing, drivers, and practical technical support.',
    icon: 'network',
    accent: 'cyan',
    capabilities: [
      'Printer installations',
      'Driver configuration',
      'Network printer setup',
      'Software support',
      'General technical assistance',
    ],
    enquiryCategory: 'IT support',
  },
];
