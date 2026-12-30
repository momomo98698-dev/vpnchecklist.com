import { describe, expect, it } from 'vitest';
import {
  createEmptyNote,
  detectPotentialSecret,
  escapePlainText,
  exportNotesToCsv,
  exportNotesToJson,
  generateRenewalIcs,
  parseImportedNotesJson,
  sanitizeCsvCell,
} from '@/lib/trial-notes';

describe('trial-notes privacy, serialization & safety', () => {
  it('CE-25: export JSON -> re-import preserves identical note records', () => {
    const note = createEmptyNote({
      id: 'note-test-1',
      serviceName: '示例服务A',
      deviceOs: 'macOS 15 / iOS',
      noteDate: '2026-12-30',
      scene: '视频会议',
      experience: '晚间测试偶发抖动',
      costRecord: '首月 25 元',
      renewalDate: '2027-01-30',
    });
    const json = exportNotesToJson([note]);
    const parsed = parseImportedNotesJson(json);
    expect(parsed.error).toBeNull();
    expect(parsed.rejectedCount).toBe(0);
    expect(parsed.notes).toHaveLength(1);
    expect(parsed.notes[0].serviceName).toBe('示例服务A');
    expect(parsed.notes[0].experience).toBe('晚间测试偶发抖动');
    expect(parsed.notes[0].costRecord).toBe('首月 25 元');
  });

  it('CE-28: escapes HTML/script payloads as plain text', () => {
    const xss = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
    const escaped = escapePlainText(xss);
    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;');
  });

  it('neutralizes CSV formula injection cells', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeCsvCell('+1+2')).toBe('"\'+1+2"');
    expect(sanitizeCsvCell('-100')).toBe('"\'-100"');
    expect(sanitizeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    const csv = exportNotesToCsv([createEmptyNote({ serviceName: '=HYPERLINK("http://evil")' })]);
    expect(csv).toContain('"\'=HYPERLINK');
  });

  it('warns on accidental secrets without storing remotely', () => {
    expect(detectPotentialSecret('https://example.com/sub?token=abcdef123456')).not.toBeNull();
    expect(detectPotentialSecret('password: mysecretvalue')).not.toBeNull();
    expect(detectPotentialSecret('正常记录：晚间连接耗时约2秒')).toBeNull();
  });

  it('generates RFC 5545 .ics renewal reminders and skips invalid dates', () => {
    const valid = createEmptyNote({
      id: 'ics-1',
      serviceName: '测试,服务;A\n换行',
      renewalDate: '2027-02-15',
      decisionStatus: 'review',
      costRecord: '25 CNY',
    });
    const invalid = createEmptyNote({ id: 'ics-2', serviceName: '无日期', renewalDate: '2027-02-31' });
    const { ics, eventCount } = generateRenewalIcs([valid, invalid]);
    expect(eventCount).toBe(1);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('TRIGGER:-P2D');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270215');
    expect(ics).toContain('测试\\,服务\\;A\\n换行');
    expect(ics).not.toContain('ics-2');
  });
});
