import { CustomerDetails, TravelDetails, QualificationDetails } from './types';

const UNSPECIFIED = 'unspecified';

function isSpecified(value: string | number | null | undefined): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string' && (value.trim() === '' || value.toLowerCase() === UNSPECIFIED || value === 'Unknown')) return false;
  return true;
}

/**
 * Normalizes travel date strings into standard format (e.g. DD/MM/YY or 26 Jun 2026)
 */
export function formatDateString(dateStr: string | null): string | null {
  if (!dateStr || dateStr.trim() === '' || dateStr.trim().toLowerCase() === UNSPECIFIED) return null;
  const str = dateStr.trim();

  // If already formatted like DD/MM/YY or DD/MM/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(str)) return str;

  // Match e.g. "26 of this month", "26th of June", "26 June"
  const dayMatch = str.match(/(\d{1,2})(?:st|nd|rd|th)?/);
  const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const shortMonths = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

  let foundMonthIndex = -1;
  const lower = str.toLowerCase();

  for (let i = 0; i < monthNames.length; i++) {
    if (lower.includes(monthNames[i]) || lower.includes(shortMonths[i])) {
      foundMonthIndex = i;
      break;
    }
  }

  if (dayMatch) {
    const day = parseInt(dayMatch[1], 10).toString().padStart(2, '0');
    const month = (foundMonthIndex >= 0 ? foundMonthIndex + 1 : new Date().getMonth() + 1).toString().padStart(2, '0');
    const year = new Date().getFullYear().toString().slice(-2);
    return `${day}/${month}/${year}`;
  }

  // Handle phrases like "end of this month" / "this month"
  const now = new Date();
  if (lower.includes('end of this month') || lower.includes('end of month')) {
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear().toString().slice(-2);
    return `${lastDay}/${month}/${year}`;
  }
  if (lower.includes('this month')) {
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear().toString().slice(-2);
    return `01/${month}/${year}`;
  }

  return dateStr;
}

/**
 * Formats budget strings into Indian Rupees format with ₹ symbol (e.g. ₹20,000, ₹2,00,000)
 */
export function formatBudgetCurrency(budgetStr: string | null): string | null {
  if (!budgetStr || budgetStr.trim() === '' || budgetStr.trim().toLowerCase() === UNSPECIFIED) return null;
  const clean = budgetStr.trim();

  // If already has ₹ symbol
  if (clean.includes('₹')) return clean;

  // K / Thousand handling e.g. "50k" -> "50,000"
  const kMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand|thousands)\b/i);
  if (kMatch) {
    const amount = parseFloat(kMatch[1]) * 1000;
    return `₹${amount.toLocaleString('en-IN')}`;
  }

  // Lakh / Lakhs handling e.g. "2 lakh" -> "2,00,000"
  const lakhMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs)\b/i);
  if (lakhMatch) {
    const amount = parseFloat(lakhMatch[1]) * 100000;
    return `₹${amount.toLocaleString('en-IN')}`;
  }

  // Raw numeric extraction e.g. "20,000 rupees" or "20000"
  const numMatch = clean.match(/(\d[\d,]*)/);
  if (numMatch) {
    const rawNum = parseInt(numMatch[1].replace(/,/g, ''), 10);
    if (!isNaN(rawNum) && rawNum > 0) {
      return `₹${rawNum.toLocaleString('en-IN')}`;
    }
  }

  return `₹${clean.replace(/rupees|rs\.?|inr/gi, '').trim()}`;
}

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

  // Format date and budget
  travel.travelDate = formatDateString(travel.travelDate);
  travel.budget = formatBudgetCurrency(travel.budget);

  // 1. Destination (Max 10 pts)
  if (isSpecified(travel.destination)) {
    score += 10;
    reasons.push(`Destination identified (${travel.destination})`);
  }

  // 2. Departure City (Max 5 pts)
  if (isSpecified(travel.departureCity)) {
    score += 5;
    reasons.push(`Departure from ${travel.departureCity}`);
  }

  // 3. Trip Type (Max 10 pts)
  if (isSpecified(travel.tripType)) {
    score += 10;
    reasons.push(`Trip type specified (${travel.tripType})`);
  }

  // 4. Travellers Count (Max 10 pts)
  if (travel.travellers && travel.travellers > 0) {
    score += 10;
    reasons.push(`${travel.travellers} traveller(s)`);
  }

  // 5. Budget (Max 15 pts)
  if (isSpecified(travel.budget)) {
    score += 15;
    reasons.push(`Budget provided (${travel.budget})`);
  }

  // 6. Travel Dates / Month (Max 10 pts)
  if (isSpecified(travel.travelDate)) {
    const isVague = /sometime|someday|future|next year|maybe|this month/i.test(travel.travelDate!);
    if (isVague) {
      score += 3;
      reasons.push('Vague travel window given');
    } else {
      score += 10;
      reasons.push(`Travel dates specified (${travel.travelDate})`);
    }
  }

  // 7. Duration (Max 5 pts)
  if (isSpecified(travel.duration)) {
    score += 5;
    reasons.push(`Duration: ${travel.duration}`);
  }

  // 8. Urgency / Importance signal (Max 10 pts)
  const urgencyTexts = [aiReasoning || '', travel.specialRequirements || ''].join(' ');
  const hasUrgency = /important|urgent|must go|have to go|essential|crucial|need to go|necessary|have to be there|must attend/i.test(urgencyTexts);
  if (hasUrgency) {
    score += 10;
    reasons.push('Urgent/important trip indicated');
  }

  // 9. Contact Information (Max 40 pts)
  const hasName = Boolean(customer.name && customer.name.trim().length > 1 && customer.name !== UNSPECIFIED);
  const hasPhone = Boolean(customer.phone && customer.phone.replace(/\D/g, '').length >= 7 && customer.phone !== UNSPECIFIED);
  const hasEmail = Boolean(customer.email && customer.email.includes('@') && customer.email !== UNSPECIFIED);

  if (hasName) {
    score += 15;
    reasons.push('Customer name provided');
  }
  if (hasPhone) {
    score += 20;
    reasons.push('Phone number captured');
  }
  if (hasEmail) {
    score += 5;
    reasons.push('Email address captured');
  }

  // Cap score at 100
  score = Math.min(100, Math.max(0, score));

  // Determine Confidence - more gradual thresholds
  let confidence: 'Low' | 'Medium' | 'High' = 'Low';
  const travelFieldsCount = [
    travel.destination,
    travel.travelDate,
    travel.travellers,
    travel.budget,
    travel.tripType,
    travel.departureCity,
    travel.duration
  ].filter((f) => isSpecified(f)).length;

  if ((hasPhone || hasEmail) && hasName && travelFieldsCount >= 3) {
    confidence = 'High';
  } else if (travelFieldsCount >= 4 || (hasPhone && travelFieldsCount >= 2)) {
    confidence = 'Medium';
  } else if (travelFieldsCount >= 1) {
    confidence = 'Low';
  }

  // Status mapping - more gradual
  let status: QualificationDetails['status'] = 'Exploring';
  if (score >= 85) status = 'Hot Lead';
  else if (score >= 55) status = 'Qualified Lead';
  else if (score >= 25) status = 'Engaged';

  const isQualified = hasPhone && (hasName || score >= 50) && score >= 50;

  // Build Summary
  const summaryParts = [];
  if (customer.name && customer.name !== UNSPECIFIED) summaryParts.push(customer.name);
  if (isSpecified(travel.tripType)) summaryParts.push(`planning a ${travel.tripType!.toLowerCase()}`);
  else summaryParts.push('planning a trip');
  if (isSpecified(travel.destination)) summaryParts.push(`to ${travel.destination}`);
  if (isSpecified(travel.travelDate)) summaryParts.push(`on ${travel.travelDate}`);
  if (travel.travellers) summaryParts.push(`for ${travel.travellers} traveler(s)`);
  if (isSpecified(travel.budget)) summaryParts.push(`with a budget of ${travel.budget}`);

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
