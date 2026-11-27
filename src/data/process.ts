export interface TreatmentStage {
  number: string;
  title: string;
  tag: string;
  description: string;
  icon: 'clipboard' | 'search' | 'wrench' | 'check';
}

export interface JourneyStep {
  number: string;
  phase: 'Admission' | 'Diagnosis' | 'Treatment' | 'Discharge';
  title: string;
  description: string;
}

export const TREATMENT_STAGES: TreatmentStage[] = [
  {
    number: '01',
    title: 'Admission',
    tag: 'INTAKE & LOGGING',
    description:
      'Bring your device to Printer Surgeon, where we record its details and reported symptoms.',
    icon: 'clipboard',
  },
  {
    number: '02',
    title: 'Diagnosis',
    tag: 'FAULT INVESTIGATION',
    description:
      'We investigate the problem and determine the appropriate solution.',
    icon: 'search',
  },
  {
    number: '03',
    title: 'Treatment',
    tag: 'APPROVED WORKMANSHIP',
    description:
      'We perform the necessary approved repairs or maintenance.',
    icon: 'wrench',
  },
  {
    number: '04',
    title: 'Discharge',
    tag: 'TESTING & COLLECTION',
    description:
      'Your device is tested and prepared for collection.',
    icon: 'check',
  },
];

export const CUSTOMER_JOURNEY: JourneyStep[] = [
  {
    number: '01',
    phase: 'Admission',
    title: 'Bring in your device',
    description:
      'Visit our workshop at 311 Lynnwood Road, Menlo Park, Pretoria — please note that the entrance is in Ox Street.',
  },
  {
    number: '02',
    phase: 'Admission',
    title: 'We record the reported problem',
    description:
      'Your device details, model information, and the symptoms you have experienced are logged systematically during admission.',
  },
  {
    number: '03',
    phase: 'Diagnosis',
    title: 'We diagnose the fault',
    description:
      'We inspect the device methodically to identify the underlying mechanical, electrical, hardware, or software fault.',
  },
  {
    number: '04',
    phase: 'Diagnosis',
    title: 'We communicate our findings',
    description:
      'We explain clearly what we discovered and outline practical, straightforward options for your device.',
  },
  {
    number: '05',
    phase: 'Diagnosis',
    title: 'We provide a quotation where necessary',
    description:
      'Before proceeding with repair work that requires approval, we provide a quotation so you can make an informed decision.',
  },
  {
    number: '06',
    phase: 'Treatment',
    title: 'Approved repairs are performed',
    description:
      'Once approved, we carry out the required repair, servicing, cleaning, or upgrade with careful attention to detail.',
  },
  {
    number: '07',
    phase: 'Discharge',
    title: 'Your device is tested',
    description:
      'Before release, we verify operation carefully so you receive a device that has been checked thoroughly.',
  },
  {
    number: '08',
    phase: 'Discharge',
    title: 'We notify you when it is ready for collection',
    description:
      'Once testing is complete and your device is prepared, we let you know so you can collect it at our Menlo Park workshop.',
  },
];

export const TRUST_PILLARS = [
  {
    code: '01',
    title: 'Precision Diagnostics',
    description:
      'We investigate symptoms systematically to locate the true underlying fault rather than applying guesswork.',
  },
  {
    code: '02',
    title: 'Professional Workmanship',
    description:
      'Every printer, laptop, and desktop is handled with clean workshop discipline and respect for your equipment.',
  },
  {
    code: '03',
    title: 'Clear Communication',
    description:
      'We explain findings in plain, practical language so you understand what went wrong and what your options are.',
  },
  {
    code: '04',
    title: 'Practical Repair Solutions',
    description:
      'We focus on sensible, realistic recommendations that serve your actual needs rather than unnecessary complexity.',
  },
  {
    code: '05',
    title: 'Careful Testing',
    description:
      'Repaired and serviced devices are checked thoroughly before discharge so reliability is verified prior to collection.',
  },
  {
    code: '06',
    title: 'A Repair-First Approach',
    description:
      'Guided by "The Old Made New", we believe well-built technology deserves a second life before being replaced prematurely.',
  },
];
