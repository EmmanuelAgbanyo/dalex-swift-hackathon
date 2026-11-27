import React, { useState } from 'react';
import { Eye, Save, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useDesk } from '../../context/DeskContext';
import {
  DEFAULT_PROOF_CHECKS,
  EducationLevel,
  GHANA_REGIONS,
  OpportunityCategory,
} from '../../types/opportunity';
import { isSafeHttpUrl } from '../../lib/sanitize';

export const OpportunityEditorPanel: React.FC = () => {
  const { createManualOpportunity, userLabel } = useDesk();

  const [title, setTitle] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [category, setCategory] = useState<OpportunityCategory>('scholarship');
  const [plainSummary, setPlainSummary] = useState('');
  const [description, setDescription] = useState('');

  const [mandatoryText, setMandatoryText] = useState('');
  const [preferredText, setPreferredText] = useState('');
  const [level, setLevel] = useState<EducationLevel>('tertiary');
  const [region, setRegion] = useState('National');
  const [isFree, setIsFree] = useState(true);
  const [isRemote, setIsRemote] = useState(false);

  const [deadline, setDeadline] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [instructions, setInstructions] = useState('');
  const [materialsText, setMaterialsText] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [verificationNotes, setVerificationNotes] = useState('');

  const [showPreview, setShowPreview] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const validateForPublish = (): string | null => {
    if (title.trim().length < 5) return 'Opportunity title must be at least 5 characters.';
    if (organisation.trim().length < 2) return 'Publishing organisation is required.';
    if (description.trim().length < 20) return 'Full description must be at least 20 characters.';
    if (!deadline) return 'Application deadline is required before publishing.';
    if (!isSafeHttpUrl(officialUrl)) return 'A valid http/https official application URL is required.';
    if (!isSafeHttpUrl(sourceUrl)) return 'A valid http/https original source URL is required.';
    return null;
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    setStatusMsg(null);
    if (targetStatus === 'published') {
      const err = validateForPublish();
      if (err) {
        setStatusMsg({ type: 'err', text: err });
        return;
      }
    } else if (title.trim().length < 3 || organisation.trim().length < 2) {
      setStatusMsg({
        type: 'err',
        text: 'Title and organisation are required even for a draft.',
      });
      return;
    }

    const deadlineIso = deadline
      ? new Date(`${deadline}T23:59:00`).toISOString()
      : new Date(Date.now() + 14 * 86400_000).toISOString();

    const mandatoryCriteria = mandatoryText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((line, i) => ({
        id: `mand-${Date.now()}-${i}`,
        label: line,
        description: line,
        criterionType: 'yes_no' as const,
        operator: 'eq' as const,
        expectedValue: 'yes',
        sourceReference: line,
      }));

    const preferredCriteria = preferredText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((line, i) => ({
        id: `pref-${Date.now()}-${i}`,
        label: line,
        description: line,
        criterionType: 'yes_no' as const,
        operator: 'eq' as const,
        expectedValue: 'yes',
        sourceReference: line,
      }));

    const applicationRequirements = materialsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label) => ({ label, sourceReference: 'Specified in editor form' }));

    try {
      await createManualOpportunity({
        title: title.trim(),
        organisation: organisation.trim(),
        category,
        description: description.trim() || plainSummary.trim(),
        plainSummary: plainSummary.trim() || undefined,
        eligibility: [
          {
            field: 'level',
            operator: 'eq',
            value: level,
            label: `Education stage: ${level}`,
            sourceExcerpt: mandatoryCriteria[0]?.label || `Stage: ${level}`,
          },
          {
            field: 'region',
            operator: 'eq',
            value: region,
            label: `Region: ${region}`,
            sourceExcerpt: `Location: ${region}`,
          },
        ],
        structuredEligibility: {
          mandatoryCriteria,
          preferredCriteria,
          applicationRequirements,
        },
        region,
        level,
        isFree,
        isRemote,
        deadline: deadlineIso,
        officialUrl: officialUrl.trim() || 'https://example.org',
        sourceUrl: sourceUrl.trim() || 'https://example.org',
        status: targetStatus,
        reviewStatus: targetStatus === 'published' ? 'published' : 'draft',
        assignedEditor: userLabel,
        applicationInstructions: instructions.trim() || undefined,
        contactInfo: contactInfo.trim() || undefined,
        verificationNotes: verificationNotes.trim() || undefined,
        proof: {
          checks: DEFAULT_PROOF_CHECKS.map((c) => ({ ...c })),
          confidence: targetStatus === 'published' ? 'Partially verified' : 'Unconfirmed',
          lastChecked: targetStatus === 'published' ? new Date().toISOString() : null,
          checkedBy: targetStatus === 'published' ? userLabel : null,
          missing:
            targetStatus === 'published'
              ? []
              : ['Complete verification checklist before publishing'],
        },
      });

      setStatusMsg({
        type: 'ok',
        text:
          targetStatus === 'published'
            ? 'Opportunity published to the public directory and recorded in the audit trail.'
            : 'Saved as draft in the Review Queue.',
      });
      setTitle('');
      setOrganisation('');
      setPlainSummary('');
      setDescription('');
      setMandatoryText('');
      setPreferredText('');
      setDeadline('');
      setOfficialUrl('');
      setSourceUrl('');
      setInstructions('');
      setMaterialsText('');
      setContactInfo('');
      setVerificationNotes('');
      setShowPreview(false);
    } catch (err) {
      setStatusMsg({ type: 'err', text: (err as Error).message });
    }
  };

  return (
    <section className="rounded-2xl border border-[#E5E8E3] bg-white p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-[#202824]">
            Structured Opportunity Editor
          </h2>
          <p className="text-xs text-[#4A5550]">
            Complete sections A–D, preview the public layout, and save as draft or publish.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3.5 py-2 text-xs font-bold text-[#202824] hover:bg-[#E8EEE8]"
        >
          <Eye className="h-4 w-4" />
          <span>{showPreview ? 'Hide Public Preview' : 'Preview Listing'}</span>
        </button>
      </div>

      {showPreview && (
        <div className="rounded-2xl border border-[#183D32]/30 bg-[#F7F6F0] p-5 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4934D]">
            Public Listing Preview
          </p>
          <h3 className="text-xl font-extrabold text-[#202824]">
            {title || 'Untitled Opportunity'}
          </h3>
          <p className="text-sm font-semibold text-[#4A5550]">
            {organisation || 'Organisation not specified'} • {category} •{' '}
            {isRemote ? 'Remote' : region}
          </p>
          <p className="text-sm text-[#202824]">
            {plainSummary || description || 'No summary entered yet.'}
          </p>
          <p className="text-xs text-[#4A5550]">
            Deadline: {deadline || 'Not set'} • Official URL: {officialUrl || 'Not set'}
          </p>
        </div>
      )}

      {/* Section A: Identity */}
      <div className="space-y-3 border-t border-[#E5E8E3] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#183D32]">
          Section A — Opportunity Identity
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Opportunity title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
          />
          <input
            type="text"
            placeholder="Publishing organisation *"
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as OpportunityCategory)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
          >
            <option value="scholarship">Scholarship</option>
            <option value="internship">Internship</option>
            <option value="training">Training</option>
            <option value="funding">Funding</option>
            <option value="programme">Programme</option>
          </select>
          <select
            aria-label="Education level"
            value={level}
            onChange={(e) => setLevel(e.target.value as EducationLevel)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
          >
            <option value="SHS">SHS / TVET</option>
            <option value="tertiary">Tertiary</option>
            <option value="graduate">Graduate</option>
            <option value="any">Any level</option>
          </select>
          <select
            aria-label="Region"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
          >
            {GHANA_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <input
          type="text"
          placeholder="Plain-language short summary"
          value={plainSummary}
          onChange={(e) => setPlainSummary(e.target.value)}
          className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2.5 text-sm min-h-[44px]"
        />
        <textarea
          rows={3}
          placeholder="Full opportunity description *"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-3 text-sm"
        />
      </div>

      {/* Section B: Eligibility */}
      <div className="space-y-3 border-t border-[#E5E8E3] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#183D32]">
          Section B — Eligibility (Mandatory vs Preferred)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <textarea
            rows={3}
            placeholder="Mandatory criteria (one per line)"
            value={mandatoryText}
            onChange={(e) => setMandatoryText(e.target.value)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-3 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Preferred qualifications (non-mandatory, one per line)"
            value={preferredText}
            onChange={(e) => setPreferredText(e.target.value)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-3 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-semibold">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="accent-[#183D32]"
            />
            <span>Free to apply (no fee)</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={isRemote}
              onChange={(e) => setIsRemote(e.target.checked)}
              className="accent-[#183D32]"
            />
            <span>Remote / Online</span>
          </label>
        </div>
      </div>

      {/* Section C & D: Application & Source */}
      <div className="space-y-3 border-t border-[#E5E8E3] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#183D32]">
          Section C &amp; D — Application, Source &amp; Verification Notes
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#4A5550] mb-1">
              Application deadline *
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#4A5550] mb-1">
              Official application URL *
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={officialUrl}
              onChange={(e) => setOfficialUrl(e.target.value)}
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#4A5550] mb-1">
              Original source URL *
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className="w-full rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3 py-2 text-sm min-h-[44px]"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <textarea
            rows={2}
            placeholder="Required application materials (one per line, e.g. CV, Transcript)"
            value={materialsText}
            onChange={(e) => setMaterialsText(e.target.value)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-3 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Editorial verification notes (internal)"
            value={verificationNotes}
            onChange={(e) => setVerificationNotes(e.target.value)}
            className="rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] p-3 text-sm"
          />
        </div>
      </div>

      {statusMsg && (
        <p
          className={`rounded-xl p-3 text-xs font-bold flex items-center gap-2 ${
            statusMsg.type === 'ok'
              ? 'bg-[#E8EEE8] text-[#183D32]'
              : 'bg-[#FEF2F2] text-[#B91C1C]'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => handleSave('draft')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-4 py-2.5 text-xs font-bold text-[#202824] hover:bg-[#E8EEE8] min-h-[44px]"
        >
          <Save className="h-4 w-4" />
          <span>Save Draft</span>
        </button>
        <button
          type="button"
          onClick={() => handleSave('published')}
          className="op-btn op-btn-lift inline-flex items-center gap-1.5 rounded-xl bg-[#183D32] text-[#F7F6F0] px-5 py-2.5 text-xs font-bold hover:bg-[#122e25] min-h-[44px]"
        >
          <Send className="h-4 w-4" />
          <span>Publish Opportunity</span>
        </button>
      </div>
    </section>
  );
};
