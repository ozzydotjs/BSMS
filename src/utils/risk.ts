import type { RiskLevel } from '../types/database';

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(5, Math.max(1, Math.round(value)));
}

export function calculateRiskScore(likelihood: number, consequence: number): number {
  return clampScore(likelihood) * clampScore(consequence);
}

export function deriveRiskLevel(riskScore: number): RiskLevel {
  if (riskScore >= 15) return 'high';
  if (riskScore >= 7) return 'medium';
  return 'low';
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatCurrencyPhp(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function calculateAge(
  birthdate: string,
  referenceDate: Date = new Date()
): number | null {
  if (!birthdate) return null;
  const trimmed = birthdate.trim();
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  let birthYear: number;
  let birthMonth: number;
  let birthDay: number;

  if (dateOnlyMatch) {
    birthYear = Number(dateOnlyMatch[1]);
    birthMonth = Number(dateOnlyMatch[2]);
    birthDay = Number(dateOnlyMatch[3]);
  } else {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    birthYear = parsed.getFullYear();
    birthMonth = parsed.getMonth() + 1;
    birthDay = parsed.getDate();
  }

  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth() + 1;
  const refDay = referenceDate.getDate();

  let age = refYear - birthYear;
  if (refMonth < birthMonth || (refMonth === birthMonth && refDay < birthDay)) {
    age -= 1;
  }

  return age >= 0 && age <= 130 ? age : null;
}

export function isSeniorCitizen(
  birthdate: string,
  referenceDate: Date = new Date()
): boolean {
  const age = calculateAge(birthdate, referenceDate);
  return age !== null && age >= 60;
}

export function formatAuditTimestamp(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
