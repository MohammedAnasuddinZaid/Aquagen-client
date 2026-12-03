export interface SearchableSectionItem {
  id: string;
  anchor: string;
  title: string;
  category: string;
  summary: string;
  keywords: string[];
}

export const SEARCH_INDEX: SearchableSectionItem[] = [
  {
    id: 'hero',
    anchor: '#top',
    title: 'Accelerating Sustainable Data Center Deployment',
    category: 'Overview',
    summary:
      'Global commercial origination connecting infrastructure technologies with data center operators across North America, the Middle East, and APAC.',
    keywords: ['hero', 'overview', 'aquagen', 'deployment', 'global', 'sustainable'],
  },
  {
    id: 'about',
    anchor: '#about',
    title: 'About Aquagen & Three Core Pillars',
    category: 'About Us',
    summary:
      'Thermal Management, Behind-the-Meter Power, and Predictive Facility AI advisory bridging 80–130+ kW/rack AI compute demands.',
    keywords: [
      'about',
      'thermal management',
      'waterless liquid cooling',
      'behind-the-meter power',
      'predictive facility ai',
      'advisory',
      'pue',
      'wue',
    ],
  },
  {
    id: 'divide',
    anchor: '#divide',
    title: 'The Commercial Divide',
    category: 'Market Context',
    summary:
      'Contrasting Operator Challenges (stranded capacity, water moratoriums, OEM backlogs) with Innovator Challenges (12–18 month sales cycles).',
    keywords: [
      'commercial divide',
      'operator challenge',
      'innovator challenge',
      'stranded power',
      'water restrictions',
      'backlogs',
      'procurement',
    ],
  },
  {
    id: 'innovators',
    anchor: '#innovators',
    title: 'For Technology Innovators',
    category: 'Suppliers',
    summary:
      'Zero upfront retainers, direct access to facility decision-makers, non-competing corridor alignment, and technical/financial pre-qualification.',
    keywords: [
      'innovators',
      'suppliers',
      'startups',
      'zero upfront',
      'retainers',
      'decision-makers',
      'mep',
      'pre-qualification',
      'capex',
      'opex',
    ],
  },
  {
    id: 'operators',
    anchor: '#operators',
    title: 'For Data Center Operators & Builders',
    category: 'Buyers',
    summary:
      'Zero upfront sourcing cost, bypassing legacy bottlenecks, and solutions pre-qualified for brownfield retrofits and real site constraints.',
    keywords: [
      'operators',
      'builders',
      'colocation',
      'hyperscale',
      'brownfield',
      'retrofit',
      'sourcing',
      'strategic briefing',
    ],
  },
  {
    id: 'markets',
    anchor: '#markets',
    title: 'Global Markets',
    category: 'Regional Coverage',
    summary:
      'North America (Texas, Virginia, US Southwest), Middle East (UAE & GCC), and Asia-Pacific (Singapore & regional hubs).',
    keywords: [
      'markets',
      'north america',
      'texas',
      'virginia',
      'southwest',
      'middle east',
      'uae',
      'gcc',
      'apac',
      'asia-pacific',
      'singapore',
      'pue 1.3',
    ],
  },
  {
    id: 'scope',
    anchor: '#scope',
    title: 'Briefing Scope Configurator',
    category: 'Interactive Tool',
    summary:
      'Configure rack power density, water posture, grid timeline, or innovator focus and load directly into an enquiry.',
    keywords: [
      'scope',
      'configurator',
      'rack density',
      'kw',
      'waterless',
      'briefing',
      'deployment',
      'framing',
    ],
  },
  {
    id: 'contact',
    anchor: '#contact',
    title: 'Contact & Strategic Briefing',
    category: 'Enquiries',
    summary:
      'Submit a commercial enquiry, check an existing reference status, or reach Aquagen via aquagen.ventures@gmail.com and LinkedIn.',
    keywords: [
      'contact',
      'enquiry',
      'briefing',
      'partnership',
      'email',
      'linkedin',
      'aquagen.ventures',
      'reference status',
      'track',
    ],
  },
];

export function searchSections(query: string): SearchableSectionItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return SEARCH_INDEX;
  }

  const terms = normalized.split(/\s+/).filter(Boolean);

  return SEARCH_INDEX.map((item) => {
    const haystack = [item.title, item.category, item.summary, ...item.keywords].join(' ').toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (item.title.toLowerCase().includes(term)) score += 4;
      if (item.category.toLowerCase().includes(term)) score += 3;
      if (item.keywords.some((kw) => kw.includes(term))) score += 2;
      if (haystack.includes(term)) score += 1;
    }
    return { item, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
