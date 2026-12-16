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

export function invitationDeadline(lead: Lead) {
  return Date.parse(lead.connectionRequestedAt || lead.createdAt) + 7 * 86400000;
}

export function contactCycle(leads: Lead[], now: number) {
  const ordered = [...leads].sort((a,b)=>lastContact(b)-lastContact(a));
  const seen = new Set<string>();
  const active: Lead[] = [];
  const expired: Lead[] = [];
  for (const lead of ordered) {
    const key = lead.companyId + ':' + lead.doctorId;
    if (expiresAt(lastContact(lead)) > now) {
      if (!lead.archived && !lead.invitationClosedAt &&
        (lead.connectionStatus !== 'requested' || now < invitationDeadline(lead))) active.push(lead);
    }
    else if (!seen.has(key) && !lead.archived) expired.push(lead);
    seen.add(key);
  }
  return {active, expired};
}

// Group only unapproved interests. The invitation always uses the primary item's own ID.
export function groupInterests(leads: Lead[]) {
  const groups = new Map<string, Lead>();
  const result: Lead[] = [];
  for (const lead of leads) {
    if (lead.contactConsentAt || (lead.connectionStatus && lead.connectionStatus !== 'none')) {
      result.push(lead);
      continue;
    }
    const key = lead.companyId + ':' + lead.doctorId;
    const first = groups.get(key);
    if (first) {
      (first.relatedInterests ??= []).push({name:lead.itemName,intent:lead.intent});
    } else {
      const copy = {...lead};
      groups.set(key,copy);
      result.push(copy);
    }
  }
  return result;
}
