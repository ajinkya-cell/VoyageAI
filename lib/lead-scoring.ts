import { CustomerDetails, TravelDetails, QualificationDetails } from './types';

/**
 * Computes deterministic Lead Score (0 to 100) and Confidence based on extracted parameters
 * and intent signals.
 */
export function calculateLeadMetrics(
  customer: CustomerDetails,
  travel: TravelDetails,
  aiReasoning?: string
): QualificationDetails {
  let score = 0;
  const reasons: string[] = [];

  // 1. Destination (Max 20 pts)
  if (travel.destination && travel.destination.trim() !== '' && travel.destination !== 'Unknown') {
    score += 20;
    reasons.push(`Destination identified (${travel.destination})`);
  }

  // 2. Trip Type (Max 15 pts)
  if (travel.tripType && travel.tripType.trim() !== '' && travel.tripType !== 'General') {
    score += 15;
    reasons.push(`Trip type specified (${travel.tripType})`);
  }

  // 3. Travellers Count (Max 10 pts)
  if (travel.travellers && travel.travellers > 0) {
    score += 10;
    reasons.push(`${travel.travellers} traveller(s)`);
  }

  // 4. Budget (Max 15 pts)
  if (travel.budget && travel.budget.trim() !== '') {
    score += 15;
    reasons.push(`Budget provided (${travel.budget})`);
  }

  // 5. Travel Dates / Month (Max 15 pts)
  if (travel.travelDate && travel.travelDate.trim() !== '') {
    const isVague = /sometime|someday|future|next year|maybe/i.test(travel.travelDate);
    if (isVague) {
      score += 5;
      reasons.push('Vague travel window given');
    } else {
      score += 15;
      reasons.push(`Travel dates specified (${travel.travelDate})`);
    }
  }

  // 6. Contact Information (Max 25 pts)
  const hasName = Boolean(customer.name && customer.name.trim().length > 1);
  const hasPhone = Boolean(customer.phone && customer.phone.replace(/\D/g, '').length >= 7);
  const hasEmail = Boolean(customer.email && customer.email.includes('@'));

  if (hasName) {
    score += 10;
    reasons.push('Customer name provided');
  }
  if (hasPhone) {
    score += 15;
    reasons.push('Phone number captured');
  }
  if (hasEmail) {
    score += 5;
    reasons.push('Email address captured');
  }

  // Cap score at 100
  score = Math.min(100, Math.max(0, score));

  // Determine Confidence
  let confidence: 'Low' | 'Medium' | 'High' = 'Low';
  const travelFieldsCount = [
    travel.destination,
    travel.travelDate,
    travel.travellers,
    travel.budget,
    travel.tripType
  ].filter(Boolean).length;

  if ((hasPhone || hasEmail) && hasName && travelFieldsCount >= 2) {
    confidence = 'High';
  } else if (travelFieldsCount >= 3 || (hasPhone && travelFieldsCount >= 1)) {
    confidence = 'Medium';
  } else if (travelFieldsCount >= 1) {
    confidence = 'Low';
  }

  // Status mapping
  let status: QualificationDetails['status'] = 'Exploring';
  if (score >= 90) status = 'Hot Lead';
  else if (score >= 60) status = 'Qualified Lead';
  else if (score >= 30) status = 'Engaged';

  const isQualified = hasPhone && (hasName || score >= 50) && score >= 50;

  // Build Summary
  const summaryParts = [];
  if (customer.name) summaryParts.push(customer.name);
  if (travel.tripType) summaryParts.push(`planning a ${travel.tripType.toLowerCase()}`);
  else summaryParts.push('planning a trip');
  if (travel.destination) summaryParts.push(`to ${travel.destination}`);
  if (travel.travelDate) summaryParts.push(`in ${travel.travelDate}`);
  if (travel.travellers) summaryParts.push(`for ${travel.travellers} traveler(s)`);
  if (travel.budget) summaryParts.push(`with a budget of ${travel.budget}`);

  const summary = summaryParts.join(' ');

  return {
    leadScore: score,
    confidence,
    reason: aiReasoning || reasons.join(' • ') || 'Initial conversation underway.',
    summary: summary || 'User exploring travel options.',
    isQualified,
    status
  };
}
