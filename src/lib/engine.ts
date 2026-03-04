// EngageLetter Intelligence Engine
// Scope protection scoring, missing clause detection, fee benchmarking

export interface ScopeItem {
  description: string;
  included: boolean;
}

export interface TermClause {
  id: string;
  category: string;
  name: string;
  text: string;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  included: boolean;
  explanation: string;
}

export interface FeeDetails {
  type: 'fixed' | 'hourly' | 'retainer' | 'value_based';
  amount: number;
  hourly_rate?: number;
  estimated_hours?: number;
  retainer_months?: number;
}

export interface LetterAnalysis {
  strength_score: number;
  strength_grade: string;
  scope_coverage: number;
  terms_coverage: number;
  fee_assessment: string;
  risk_flags: RiskFlag[];
  recommendations: string[];
  liability_exposure: number;
  missing_critical: string[];
}

export interface RiskFlag {
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  category: string;
}

// Service-specific scope templates
export const SERVICE_TEMPLATES: Record<string, { name: string; scopes: string[]; description: string }> = {
  tax_prep_individual: {
    name: 'Individual Tax Preparation',
    description: 'Form 1040 and related schedules for individual taxpayers',
    scopes: [
      'Preparation of federal Form 1040 and applicable schedules',
      'Preparation of state income tax return(s)',
      'Review of client-provided source documents (W-2s, 1099s, etc.)',
      'Calculation of estimated tax payments for following year',
      'E-filing of federal and state returns',
      'Response to IRS/state notices related to prepared returns (1 year)',
      'One post-filing consultation (30 minutes)',
      'Amended return preparation if firm error discovered',
    ],
  },
  tax_prep_business: {
    name: 'Business Tax Preparation',
    description: 'Business entity tax returns (1120, 1120-S, 1065, 990)',
    scopes: [
      'Preparation of federal business income tax return',
      'Preparation of state business tax return(s)',
      'K-1 preparation and distribution to partners/shareholders',
      'Quarterly estimated tax payment calculations',
      'Review of trial balance and adjusting entries',
      'Depreciation schedule maintenance',
      'State nexus analysis for filing requirements',
      'Response to IRS/state notices related to prepared returns (1 year)',
      'Year-end tax planning consultation (1 hour)',
    ],
  },
  bookkeeping: {
    name: 'Monthly Bookkeeping',
    description: 'Ongoing bookkeeping and financial statement preparation',
    scopes: [
      'Monthly bank and credit card reconciliation',
      'Transaction categorization and coding',
      'Accounts receivable tracking and aging reports',
      'Accounts payable tracking',
      'Monthly financial statements (P&L, Balance Sheet)',
      'Payroll journal entry recording',
      'Sales tax tracking and filing preparation',
      'Year-end adjusting entries and 1099 preparation',
      'Quarterly financial review call (30 minutes)',
    ],
  },
  audit: {
    name: 'Financial Statement Audit',
    description: 'Independent audit of financial statements per GAAS',
    scopes: [
      'Audit of financial statements per Generally Accepted Auditing Standards',
      'Testing of internal controls over financial reporting',
      'Confirmation of accounts receivable and payable balances',
      'Physical inventory observation',
      'Issuance of independent auditor\'s report',
      'Management letter with findings and recommendations',
      'Presentation of results to board/audit committee',
      'Response to regulatory inquiries regarding audit (1 year)',
    ],
  },
  review: {
    name: 'Financial Statement Review',
    description: 'Review engagement per SSARS',
    scopes: [
      'Review of financial statements per SSARS',
      'Analytical procedures on financial data',
      'Inquiries of management regarding financial statements',
      'Issuance of review report',
      'Preparation of compiled financial statements',
      'One follow-up consultation on review findings',
    ],
  },
  advisory: {
    name: 'Tax Advisory / Consulting',
    description: 'Strategic tax planning and business advisory services',
    scopes: [
      'Tax planning strategy development and documentation',
      'Entity structure analysis and recommendations',
      'Estimated tax savings calculations',
      'Written tax planning memorandum',
      'Quarterly advisory calls (1 hour each)',
      'Review of proposed transactions for tax implications',
      'Research and response to specific tax questions',
      'Annual strategy review and update',
    ],
  },
  payroll: {
    name: 'Payroll Processing',
    description: 'Payroll processing, tax deposits, and compliance filings',
    scopes: [
      'Processing of regular payroll (bi-weekly/semi-monthly/monthly)',
      'Federal and state payroll tax deposit calculations',
      'Preparation and filing of Form 941 (quarterly)',
      'Preparation and filing of Form 940 (annual)',
      'State unemployment tax return filing',
      'W-2 preparation and distribution',
      'New hire reporting',
      'Direct deposit setup and processing',
      'Workers\' compensation audit support',
    ],
  },
  entity_formation: {
    name: 'Entity Formation & Setup',
    description: 'Business entity creation, EIN, and initial compliance',
    scopes: [
      'Entity type recommendation and analysis',
      'Articles of incorporation/organization filing',
      'EIN (Employer Identification Number) application',
      'Operating agreement or bylaws template',
      'Initial state registrations and licenses guidance',
      'S-election filing (Form 2553) if applicable',
      'Initial accounting system setup consultation',
      'First-year compliance calendar',
    ],
  },
};

// Standard protective terms every engagement letter should have
export const STANDARD_TERMS: TermClause[] = [
  {
    id: 'scope_limitation',
    category: 'Scope Protection',
    name: 'Scope Limitation',
    text: 'Our services are limited to those described above. Any additional services requested will require a separate engagement letter or amendment with agreed-upon fees.',
    risk_level: 'critical',
    included: true,
    explanation: 'Without this, clients can claim you agreed to unlimited services. This is the #1 cause of scope disputes.',
  },
  {
    id: 'client_responsibility',
    category: 'Scope Protection',
    name: 'Client Responsibility for Records',
    text: 'You are responsible for providing complete and accurate information and records. We will not audit or verify the accuracy of information you provide.',
    risk_level: 'critical',
    included: true,
    explanation: 'Protects you when client provides incorrect data. Without this, you may be held liable for errors in client-supplied information.',
  },
  {
    id: 'fee_terms',
    category: 'Fees & Payment',
    name: 'Fee Structure & Payment Terms',
    text: 'Fees for the services described are [FEE_AMOUNT]. Payment is due within 30 days of invoice. A late fee of 1.5% per month will be charged on past-due balances.',
    risk_level: 'critical',
    included: true,
    explanation: 'Clear fee terms prevent billing disputes. Late payment penalties incentivize timely payment.',
  },
  {
    id: 'additional_fees',
    category: 'Fees & Payment',
    name: 'Additional Services Fee Notice',
    text: 'Services beyond the scope described above will be billed at our standard hourly rates. We will notify you of anticipated additional fees before incurring them.',
    risk_level: 'high',
    included: true,
    explanation: 'Establishes that out-of-scope work has a cost and requires communication. Prevents "I thought that was included" disputes.',
  },
  {
    id: 'limitation_of_liability',
    category: 'Liability Protection',
    name: 'Limitation of Liability',
    text: 'Our liability for services under this engagement shall be limited to the fees paid for the specific service giving rise to the claim. We shall not be liable for any indirect, consequential, or punitive damages.',
    risk_level: 'critical',
    included: true,
    explanation: 'Caps your financial exposure. Without this, a client could claim damages far exceeding your fees. This is essential malpractice protection.',
  },
  {
    id: 'indemnification',
    category: 'Liability Protection',
    name: 'Indemnification',
    text: 'You agree to indemnify and hold us harmless from any claims, damages, or expenses arising from your provision of false, misleading, or incomplete information.',
    risk_level: 'high',
    included: true,
    explanation: 'Shifts liability back to the client when their bad data causes problems. Critical for tax preparation.',
  },
  {
    id: 'dispute_resolution',
    category: 'Dispute Resolution',
    name: 'Dispute Resolution / Mediation',
    text: 'Any disputes arising from this engagement shall first be submitted to mediation before either party may pursue litigation or arbitration.',
    risk_level: 'high',
    included: true,
    explanation: 'Mediation is cheaper and faster than litigation. Protects both parties from expensive legal battles.',
  },
  {
    id: 'termination',
    category: 'Engagement Terms',
    name: 'Termination Clause',
    text: 'Either party may terminate this engagement with 30 days written notice. Fees for services rendered through the termination date are due upon termination.',
    risk_level: 'high',
    included: true,
    explanation: 'Ensures you get paid for work done if the engagement ends early. Also gives you an exit if the client is difficult.',
  },
  {
    id: 'document_retention',
    category: 'Engagement Terms',
    name: 'Document Retention & Return',
    text: 'Client-provided original documents will be returned upon completion. Our workpapers are our property. We will retain copies of engagement files for [X] years per our firm policy.',
    risk_level: 'medium',
    included: true,
    explanation: 'Clarifies document ownership. Prevents disputes about workpaper access and retention obligations.',
  },
  {
    id: 'confidentiality',
    category: 'Privacy & Compliance',
    name: 'Confidentiality',
    text: 'We will maintain the confidentiality of your information except as required by law, regulation, or professional standards, or as authorized by you in writing.',
    risk_level: 'high',
    included: true,
    explanation: 'Legal and ethical obligation. Also reassures clients their sensitive financial data is protected.',
  },
  {
    id: 'communication',
    category: 'Privacy & Compliance',
    name: 'Electronic Communication Consent',
    text: 'You consent to our use of email, electronic portals, and other electronic means to communicate and share documents. You acknowledge the inherent risks of electronic communication.',
    risk_level: 'medium',
    included: true,
    explanation: 'Protects you if sensitive data is intercepted via email. Client acknowledges the risk.',
  },
  {
    id: 'force_majeure',
    category: 'Engagement Terms',
    name: 'Force Majeure',
    text: 'Neither party shall be liable for delays or failures in performance resulting from circumstances beyond reasonable control, including natural disasters, pandemics, or government actions.',
    risk_level: 'low',
    included: false,
    explanation: 'Protects both parties from liability during uncontrollable events. Became critical after COVID-19.',
  },
  {
    id: 'governing_law',
    category: 'Dispute Resolution',
    name: 'Governing Law & Jurisdiction',
    text: 'This engagement letter shall be governed by the laws of [STATE]. Any legal proceedings shall be conducted in [COUNTY/STATE].',
    risk_level: 'medium',
    included: true,
    explanation: 'Ensures disputes are handled in your jurisdiction, not the client\'s. Prevents forum shopping.',
  },
  {
    id: 'no_guarantee',
    category: 'Liability Protection',
    name: 'No Guarantee of Results',
    text: 'We do not guarantee any particular tax result, outcome, or financial position. Our services are based on professional judgment and applicable standards.',
    risk_level: 'high',
    included: true,
    explanation: 'Essential for tax and advisory work. Clients cannot claim you promised a specific refund or outcome.',
  },
  {
    id: 'regulatory_changes',
    category: 'Scope Protection',
    name: 'Regulatory Change Limitation',
    text: 'Our services are based on tax laws and regulations in effect at the time of engagement. We are not responsible for changes in law that affect previously filed returns or provided advice.',
    risk_level: 'medium',
    included: true,
    explanation: 'Tax laws change. This prevents clients from blaming you when Congress changes the rules after you filed.',
  },
  {
    id: 'third_party',
    category: 'Liability Protection',
    name: 'Third-Party Reliance Restriction',
    text: 'Our work products are intended solely for your use. No third party may rely on our work without our prior written consent.',
    risk_level: 'medium',
    included: false,
    explanation: 'Prevents lenders, investors, or other third parties from suing you based on work done for the client.',
  },
];

// Fee benchmarks by service type (annual/engagement basis)
export const FEE_BENCHMARKS: Record<string, { low: number; median: number; high: number; unit: string }> = {
  tax_prep_individual: { low: 200, median: 450, high: 1200, unit: 'per return' },
  tax_prep_business: { low: 800, median: 1800, high: 5000, unit: 'per return' },
  bookkeeping: { low: 300, median: 750, high: 2500, unit: 'per month' },
  audit: { low: 8000, median: 25000, high: 75000, unit: 'per engagement' },
  review: { low: 2000, median: 5000, high: 15000, unit: 'per engagement' },
  advisory: { low: 2000, median: 5000, high: 20000, unit: 'per year' },
  payroll: { low: 100, median: 250, high: 800, unit: 'per month' },
  entity_formation: { low: 500, median: 1500, high: 4000, unit: 'per engagement' },
};

export function analyzeLetter(
  serviceType: string,
  scopeItems: ScopeItem[],
  terms: TermClause[],
  feeDetails: FeeDetails,
  exclusions: string[],
  clientEntityType: string,
): LetterAnalysis {
  const riskFlags: RiskFlag[] = [];
  const recommendations: string[] = [];

  // 1. Scope Coverage Analysis
  const includedScopes = scopeItems.filter((s) => s.included).length;
  const totalScopes = scopeItems.length;
  const scopeCoverage = totalScopes > 0 ? Math.round((includedScopes / totalScopes) * 100) : 0;

  if (scopeCoverage < 50) {
    riskFlags.push({
      severity: 'high',
      message: `Only ${scopeCoverage}% of standard scope items included. Vague scope invites disputes.`,
      category: 'Scope',
    });
    recommendations.push('Include more specific scope items to prevent "I thought that was included" disputes.');
  }

  // 2. Terms Coverage Analysis
  const includedTerms = terms.filter((t) => t.included).length;
  const totalTerms = terms.length;
  const termsCoverage = totalTerms > 0 ? Math.round((includedTerms / totalTerms) * 100) : 0;

  const missingCritical = terms
    .filter((t) => t.risk_level === 'critical' && !t.included)
    .map((t) => t.name);

  if (missingCritical.length > 0) {
    riskFlags.push({
      severity: 'critical',
      message: `Missing critical clauses: ${missingCritical.join(', ')}. These protect against the most expensive disputes.`,
      category: 'Terms',
    });
  }

  const missingHigh = terms.filter((t) => t.risk_level === 'high' && !t.included);
  if (missingHigh.length > 0) {
    riskFlags.push({
      severity: 'high',
      message: `Missing ${missingHigh.length} high-risk clauses: ${missingHigh.map((t) => t.name).join(', ')}`,
      category: 'Terms',
    });
  }

  // 3. Fee Assessment
  const benchmark = FEE_BENCHMARKS[serviceType];
  let feeAssessment = 'No benchmark available';
  if (benchmark && feeDetails.amount > 0) {
    if (feeDetails.amount < benchmark.low) {
      feeAssessment = `Below market (${formatCurrency(feeDetails.amount)} vs ${formatCurrency(benchmark.low)}-${formatCurrency(benchmark.high)} range). You may be undercharging.`;
      riskFlags.push({
        severity: 'medium',
        message: `Fee of ${formatCurrency(feeDetails.amount)} is below the low end of market range (${formatCurrency(benchmark.low)} ${benchmark.unit})`,
        category: 'Fee',
      });
      recommendations.push(`Consider raising fees to at least ${formatCurrency(benchmark.low)} ${benchmark.unit} to align with market rates.`);
    } else if (feeDetails.amount > benchmark.high) {
      feeAssessment = `Above market (${formatCurrency(feeDetails.amount)} vs ${formatCurrency(benchmark.low)}-${formatCurrency(benchmark.high)} range). Ensure value justification is clear.`;
      recommendations.push('Above-market fees are fine if justified. Make sure your letter communicates the added value clearly.');
    } else if (feeDetails.amount >= benchmark.median) {
      feeAssessment = `At or above median (${formatCurrency(feeDetails.amount)} vs median ${formatCurrency(benchmark.median)} ${benchmark.unit}). Well-positioned.`;
    } else {
      feeAssessment = `Below median but within range (${formatCurrency(feeDetails.amount)} vs median ${formatCurrency(benchmark.median)} ${benchmark.unit}).`;
    }
  }

  // 4. Exclusions Check
  if (exclusions.length === 0) {
    riskFlags.push({
      severity: 'medium',
      message: 'No exclusions listed. Explicitly stating what is NOT included prevents scope creep.',
      category: 'Scope',
    });
    recommendations.push('Add explicit exclusions (e.g., "This engagement does not include audit services, legal advice, or investment advisory services").');
  }

  // 5. Entity-specific checks
  if ((clientEntityType === 'trust' || clientEntityType === 'nonprofit') && serviceType.includes('tax')) {
    const hasTrustSpecific = scopeItems.some((s) =>
      s.description.toLowerCase().includes('trust') ||
      s.description.toLowerCase().includes('990') ||
      s.description.toLowerCase().includes('nonprofit'),
    );
    if (!hasTrustSpecific) {
      riskFlags.push({
        severity: 'medium',
        message: `Client is a ${clientEntityType} but scope items don't include ${clientEntityType}-specific services.`,
        category: 'Scope',
      });
    }
  }

  // 6. Liability Exposure Estimate
  const hasLiabilityCap = terms.some((t) => t.id === 'limitation_of_liability' && t.included);
  const hasIndemnification = terms.some((t) => t.id === 'indemnification' && t.included);
  const hasNoGuarantee = terms.some((t) => t.id === 'no_guarantee' && t.included);

  let liabilityMultiplier = 1;
  if (!hasLiabilityCap) liabilityMultiplier *= 5;
  if (!hasIndemnification) liabilityMultiplier *= 2;
  if (!hasNoGuarantee) liabilityMultiplier *= 1.5;

  const liabilityExposure = Math.round(feeDetails.amount * liabilityMultiplier);

  if (liabilityExposure > feeDetails.amount * 3) {
    riskFlags.push({
      severity: 'critical',
      message: `Estimated liability exposure: ${formatCurrency(liabilityExposure)}. Without proper clauses, you could face claims ${Math.round(liabilityMultiplier)}x your fee.`,
      category: 'Liability',
    });
    recommendations.push('Add limitation of liability, indemnification, and no-guarantee clauses to cap your exposure.');
  }

  // Calculate overall strength score
  let score = 0;

  // Scope coverage (30 points)
  score += Math.round((scopeCoverage / 100) * 30);

  // Terms coverage (40 points)
  const criticalTerms = terms.filter((t) => t.risk_level === 'critical');
  const criticalIncluded = criticalTerms.filter((t) => t.included).length;
  const criticalScore = criticalTerms.length > 0 ? (criticalIncluded / criticalTerms.length) * 20 : 20;
  const generalTermsScore = (termsCoverage / 100) * 20;
  score += Math.round(criticalScore + generalTermsScore);

  // Fee clarity (10 points)
  if (feeDetails.amount > 0) score += 5;
  if (feeDetails.type) score += 3;
  if (terms.some((t) => t.id === 'fee_terms' && t.included)) score += 2;

  // Exclusions (10 points)
  score += Math.min(exclusions.length * 2, 10);

  // Risk flags penalty (10 points possible deduction)
  const criticalFlags = riskFlags.filter((f) => f.severity === 'critical').length;
  const highFlags = riskFlags.filter((f) => f.severity === 'high').length;
  score -= criticalFlags * 5;
  score -= highFlags * 2;

  // Bonus for completeness (10 points)
  if (exclusions.length >= 3) score += 3;
  if (includedScopes >= 5) score += 3;
  if (includedTerms >= 10) score += 4;

  score = Math.max(0, Math.min(100, score));

  const grade =
    score >= 90 ? 'A' :
    score >= 80 ? 'B' :
    score >= 70 ? 'C' :
    score >= 60 ? 'D' : 'F';

  return {
    strength_score: score,
    strength_grade: grade,
    scope_coverage: scopeCoverage,
    terms_coverage: termsCoverage,
    fee_assessment: feeAssessment,
    risk_flags: riskFlags.sort((a, b) => {
      const order = { critical: 0, high: 1, medium: 2, low: 3 };
      return order[a.severity] - order[b.severity];
    }),
    recommendations,
    liability_exposure: liabilityExposure,
    missing_critical: missingCritical,
  };
}

export function generateLetterText(
  firmName: string,
  firmAddress: string,
  firmEmail: string,
  firmLicense: string,
  clientName: string,
  clientContactName: string,
  clientAddress: string,
  serviceType: string,
  scopeItems: ScopeItem[],
  exclusions: string[],
  terms: TermClause[],
  feeDetails: FeeDetails,
  customNotes: string,
  expirationDays: number = 30,
): string {
  const today = new Date();
  const expirationDate = new Date(today);
  expirationDate.setDate(expirationDate.getDate() + expirationDays);

  const serviceName = SERVICE_TEMPLATES[serviceType]?.name || serviceType;
  const includedScopes = scopeItems.filter((s) => s.included);
  const includedTerms = terms.filter((t) => t.included);

  let letter = '';

  // Header
  letter += `${'='.repeat(60)}\n`;
  letter += `${firmName.toUpperCase()}\n`;
  if (firmAddress) letter += `${firmAddress}\n`;
  if (firmEmail) letter += `${firmEmail}\n`;
  if (firmLicense) letter += `License: ${firmLicense}\n`;
  letter += `${'='.repeat(60)}\n\n`;

  // Date and recipient
  letter += `Date: ${today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}\n\n`;
  letter += `${clientContactName || clientName}\n`;
  letter += `${clientName}\n`;
  if (clientAddress) letter += `${clientAddress}\n`;
  letter += '\n';

  // Opening
  letter += `Dear ${clientContactName || clientName},\n\n`;
  letter += `Thank you for selecting ${firmName} to provide ${serviceName.toLowerCase()} services. `;
  letter += `This letter confirms the terms of our engagement and the nature and scope of services we will provide.\n\n`;

  // Scope of Services
  letter += `${'─'.repeat(40)}\n`;
  letter += `SCOPE OF SERVICES\n`;
  letter += `${'─'.repeat(40)}\n\n`;
  letter += `We will provide the following ${serviceName.toLowerCase()} services:\n\n`;
  includedScopes.forEach((scope, i) => {
    letter += `  ${i + 1}. ${scope.description}\n`;
  });
  letter += '\n';

  // Exclusions
  if (exclusions.length > 0) {
    letter += `${'─'.repeat(40)}\n`;
    letter += `SERVICES NOT INCLUDED\n`;
    letter += `${'─'.repeat(40)}\n\n`;
    letter += `This engagement specifically does NOT include:\n\n`;
    exclusions.forEach((exc) => {
      letter += `  • ${exc}\n`;
    });
    letter += '\nAny services beyond those described above will require a separate engagement letter.\n\n';
  }

  // Fees
  letter += `${'─'.repeat(40)}\n`;
  letter += `FEES AND PAYMENT\n`;
  letter += `${'─'.repeat(40)}\n\n`;
  if (feeDetails.type === 'fixed') {
    letter += `The fee for the services described above is ${formatCurrency(feeDetails.amount)}.\n`;
  } else if (feeDetails.type === 'hourly') {
    letter += `Services will be billed at ${formatCurrency(feeDetails.hourly_rate || feeDetails.amount)}/hour. `;
    if (feeDetails.estimated_hours) {
      letter += `Estimated total: ${formatCurrency((feeDetails.hourly_rate || feeDetails.amount) * feeDetails.estimated_hours)} (${feeDetails.estimated_hours} hours). `;
    }
    letter += '\n';
  } else if (feeDetails.type === 'retainer') {
    letter += `A monthly retainer of ${formatCurrency(feeDetails.amount)} will be billed on the first of each month.\n`;
  } else if (feeDetails.type === 'value_based') {
    letter += `The fee for the services described above is ${formatCurrency(feeDetails.amount)}, based on the complexity and value of the engagement.\n`;
  }
  letter += '\n';

  // Terms and Conditions
  letter += `${'─'.repeat(40)}\n`;
  letter += `TERMS AND CONDITIONS\n`;
  letter += `${'─'.repeat(40)}\n\n`;
  includedTerms.forEach((term, i) => {
    letter += `${i + 1}. ${term.name}\n`;
    letter += `   ${term.text.replace('[FEE_AMOUNT]', formatCurrency(feeDetails.amount)).replace('[STATE]', '____________').replace('[COUNTY/STATE]', '____________').replace('[X]', '7')}\n\n`;
  });

  // Custom Notes
  if (customNotes) {
    letter += `${'─'.repeat(40)}\n`;
    letter += `ADDITIONAL NOTES\n`;
    letter += `${'─'.repeat(40)}\n\n`;
    letter += `${customNotes}\n\n`;
  }

  // Acceptance
  letter += `${'─'.repeat(40)}\n`;
  letter += `ACCEPTANCE\n`;
  letter += `${'─'.repeat(40)}\n\n`;
  letter += `This engagement letter is effective upon your signature below and expires on `;
  letter += `${expirationDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} if not signed.\n\n`;
  letter += `If this letter correctly describes the services and terms, please sign and return one copy.\n\n\n`;

  // Signature blocks
  letter += `AGREED AND ACCEPTED:\n\n\n`;
  letter += `_________________________________     _________________________________\n`;
  letter += `${firmName}                            ${clientName}\n`;
  letter += `Authorized Signature                   Client Signature\n\n\n`;
  letter += `_________________________________     _________________________________\n`;
  letter += `Print Name                             Print Name\n\n\n`;
  letter += `_________________________________     _________________________________\n`;
  letter += `Date                                   Date\n\n`;
  letter += `${'='.repeat(60)}\n`;
  letter += `Generated by EngageLetter • engageletter.app\n`;

  return letter;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
