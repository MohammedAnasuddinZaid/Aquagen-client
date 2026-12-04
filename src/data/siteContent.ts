/**
 * Central structured content for the Aquagen marketing site.
 *
 * This module is the single source of truth for all copy consumed by the
 * marketing components. Keep entries typed, ordered, and free of HTML so
 * server-side rendering and client components stay in sync.
 */

export type PillarId = 'thermal' | 'power' | 'ai';

export interface PillarItem {
  /** Pillar identifier — also used as the icon key in `PILLAR_ICONS`. */
  id: PillarId;
  /** Zero-padded ordinal label, e.g. "01". */
  index: string;
  title: string;
  description: string;
}

export const ABOUT_PILLARS: PillarItem[] = [
  {
    id: 'thermal',
    index: '01',
    title: 'Thermal Management Loop',
    description:
      'Waterless liquid cooling architectures that remove heat at the chip level before it ever reaches the atmosphere, collapsing the municipal water moratorium risk that constrains legacy air-cooled deployments.',
  },
  {
    id: 'power',
    index: '02',
    title: 'Behind-the-Meter Power',
    description:
      'Co-located substation generation and behind-the-meter storage that unblocks stranded capacity and converts curtailed renewable energy into deployable AI compute capacity.',
  },
  {
    id: 'ai',
    index: '03',
    title: 'Predictive Facility AI',
    description:
      'Facility intelligence layers that predict thermal and power demand before it becomes an operational constraint, turning data center AI into an asset rather than an afterthought.',
  },
];

export interface BenefitItem {
  index: string;
  title: string;
  description: string;
}

export const INNOVATOR_BENEFITS: BenefitItem[] = [
  {
    index: '01',
    title: 'Zero Upfront Retainers',
    description:
      'Commercial origination without equipment procurement risk. Innovators fund their own deployment narrative while Aquagen de-risks the buyer journey.',
  },
  {
    index: '02',
    title: 'Direct Facility Decision-Maker Access',
    description:
      'Non-competing corridor alignment that places solutions in front of operators who are actively signing off on brownfield retrofits and greenfield capacity.',
  },
];

export const OPERATOR_BENEFITS: BenefitItem[] = [
  {
    index: '01',
    title: 'Zero Upfront Sourcing Cost',
    description:
      'Skip legacy broker markups and procurement bottlenecks with a curated, deployment-ready pipeline of vetted thermal, power, and AI solution providers.',
  },
  {
    index: '02',
    title: 'Bypass Legacy Bottlenecks',
    description:
      'Short-circuit OEM backlogs and 50–100+ week traditional sales cycles through parallel technical and commercial validation tracks.',
  },
  {
    index: '03',
    title: 'Pre-Qualified Deployment Solutions',
    description:
      'Technologies pre-qualified against real site constraints — rack density, water posture, substation timelines — before commercial terms are ever discussed.',
  },
];

export const INNOVATOR_CHALLENGES: string[] = [
  '12–18 month enterprise sales cycles against breakthrough engineering roadmaps',
  'Technical validation translated into financial and procurement language buyers trust',
  'Fragmented data center markets with limited access to decision-maker networks',
];

export const OPERATOR_CHALLENGES: string[] = [
  'Stranded capacity stranded behind constrained substation interconnection queues',
  'Municipal water moratoriums blocking legacy cooling retrofits',
  'OEM hardware backlogs delaying critical high-density deployments',
];

export interface GlobalMarket {
  id: 'north-america' | 'middle-east' | 'apac';
  regionLabel: string;
  coordinates: string;
  subRegions: string;
  context: string;
}

export const GLOBAL_MARKETS: GlobalMarket[] = [
  {
    id: 'north-america',
    regionLabel: 'North America',
    coordinates: 'LAT 32.00 / LON -96.00',
    subRegions: 'Texas · Virginia · US Southwest',
    context:
      'Stranded substation capacity, water moratorium exposure, and legacy OEM backlog pressure across the highest-density AI corridors.',
  },
  {
    id: 'middle-east',
    regionLabel: 'Middle East / GCC',
    coordinates: 'LAT 24.00 / LON 54.00',
    subRegions: 'UAE · Saudi Arabia · Qatar',
    context:
      'Rapid hyperscale absorption versus constrained renewable interconnection and desalination water budgets for next-generation cooling.',
  },
  {
    id: 'apac',
    regionLabel: 'APAC',
    coordinates: 'LAT 1.35 / LON 103.82',
    subRegions: 'Singapore · India · Japan',
    context:
      'Ultra-dense deployment corridors in Singapore and regional hubs colliding with land, grid, and skilled engineering capacity limits.',
  },
];
