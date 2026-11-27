export interface FaqItem {
  question: string;
  answer: string;
  category: 'general' | 'process';
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What types of printers do you repair?',
    answer:
      'We diagnose and repair mechanical, electrical, paper feeding, print quality, error message, and connectivity faults across common home and office printers, as well as performing preventative printer servicing. If you are unsure whether we service your specific make or model, send us the details via Ask the Surgeon and we will gladly advise you.',
    category: 'general',
  },
  {
    question: 'Can I bring my printer in for diagnosis?',
    answer:
      'Yes. You can bring your printer directly to our workshop at 311 Lynnwood Road, Menlo Park, Pretoria (Entrance in Ox Street). We log the device and reported symptoms during admission, investigate the fault, and communicate our findings with you.',
    category: 'process',
  },
  {
    question: 'Do you repair laptops and computers?',
    answer:
      'Yes. In addition to printer repairs and servicing, we handle laptop and desktop computer troubleshooting, hardware upgrades, operating system issues, software troubleshooting, general maintenance, and practical IT support.',
    category: 'general',
  },
  {
    question: 'Will I receive a quotation before repairs?',
    answer:
      'Yes. After diagnosing your device, we communicate our findings and provide a quotation where necessary so that repairs are only performed once approved by you.',
    category: 'process',
  },
  {
    question: 'Does submitting a Book a Repair form automatically confirm a booking?',
    answer:
      'No. Submitting a repair enquiry through our website sends your device and fault details directly to Printer Surgeon so we can review them and follow up with you. It does not automatically confirm an appointment or workshop booking.',
    category: 'process',
  },
  {
    question: 'Where is Printer Surgeon located?',
    answer:
      'Printer Surgeon is located at 311 Lynnwood Road, Menlo Park, Pretoria, South Africa. Please note that the entrance is in Ox Street.',
    category: 'general',
  },
  {
    question: 'How can I contact Printer Surgeon?',
    answer:
      'You can reach us directly through our Ask the Surgeon form, submit a repair enquiry on the Book a Repair page, or visit our Contact page for our location, directions, and verified direct contact options.',
    category: 'general',
  },
];
