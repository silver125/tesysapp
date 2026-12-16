import type { Lead } from '../types';

export function lastContact(l: Lead) {
  return Math.max(...[l.createdAt,l.connectionRequestedAt,l.connectionApprovedAt].map(d => Date.parse(d || '') || 0));
}

// Same end-of-month clamping as PostgreSQL + interval '1 month' in UTC.
export function expiresAt(timestamp: number) {
  const date = new Date(timestamp);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth()+2,0);
  date.setUTCDate(Math.min(day,date.getUTCDate()));
  return date.getTime();
}

export function contactCycle(leads: Lead[], now: number) {
  const ordered = [...leads].sort((a,b)=>lastContact(b)-lastContact(a));
  const seen = new Set<string>();
  const active: Lead[] = [];
  const expired: Lead[] = [];
  for (const lead of ordered) {
    const key = lead.companyId + ':' + lead.doctorId;
    if (!lead.archived && expiresAt(lastContact(lead)) > now) active.push(lead);
    else if (!seen.has(key) && !lead.archived) expired.push(lead);
    seen.add(key);
  }
  return {active, expired};
}
