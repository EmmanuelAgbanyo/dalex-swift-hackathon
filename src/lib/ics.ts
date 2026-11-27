import { Opportunity } from '../types/opportunity';

function formatIcsDate(isoDate: string): string {
  const d = new Date(isoDate);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function downloadOpportunityIcs(opp: Opportunity): void {
  const start = formatIcsDate(opp.deadline);
  const endDate = new Date(new Date(opp.deadline).getTime() + 60 * 60 * 1000);
  const end = formatIcsDate(endDate.toISOString());
  const now = formatIcsDate(new Date().toISOString());

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OPENPATH//Youth Opportunity Desk//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:openpath-${opp.id}@openpath.gh`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(`Deadline: ${opp.title}`)}`,
    `DESCRIPTION:${escapeIcsText(
      `${opp.organisation}\\nOfficial link: ${opp.officialUrl}\\nConfidence: ${opp.proof.confidence}`
    )}`,
    `URL:${opp.officialUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${opp.id}-deadline.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
