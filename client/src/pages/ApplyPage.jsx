import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import StepIndicator from '../components/StepIndicator.jsx';
import {
  getRoleOverview,
  submitBasicDetails,
  submitResume,
  submitLinks,
  submitAgenticProject,
  submitScreeningAnswer,
  requestPreScreenCall,
} from '../services/mcpClient.js';

// ── Initial form state ────────────────────────────────────────────────────────
const INITIAL_FORM = {
  // Step 1
  name:  '',
  email: '',
  phone: '',

  // Step 2
  resumeMode: 'text',   // 'text' | 'url'
  resumeText: '',
  resumeUrl:  '',
  resumeMimeType: 'application/pdf',

  // Step 3
  githubUrl:   '',
  linkedinUrl: '',

  // Step 4
  projectUrl: '',

  // Step 5
  screeningAnswer: '',
};

// ── Validators ────────────────────────────────────────────────────────────────
function validateStep(step, form) {
  const errs = {};

  if (step === 1) {
    if (!form.name.trim())  errs.name  = 'Full name is required.';
    if (!form.email.trim()) errs.email = 'Email address is required.';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Enter a valid email.';
  }

  if (step === 2) {
    if (form.resumeMode === 'text' && !form.resumeText.trim()) {
      errs.resumeText = 'Please paste your resume.';
    }
    if (form.resumeMode === 'url' && !form.resumeUrl.trim()) {
      errs.resumeUrl = 'Please provide a URL to your resume.';
    }
  }

  if (step === 3) {
    if (!form.githubUrl.trim())   errs.githubUrl   = 'GitHub URL is required.';
    if (!form.linkedinUrl.trim()) errs.linkedinUrl = 'LinkedIn URL is required.';
  }

  if (step === 4) {
    if (!form.projectUrl.trim()) errs.projectUrl = 'Agentic project URL is required.';
  }

  if (step === 5) {
    if (!form.screeningAnswer.trim()) errs.screeningAnswer = 'Please answer the screening question.';
  }

  return errs;
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ApplyPage() {
  const { roleId } = useParams();

  const [role,           setRole]           = useState(null);
  const [roleLoading,    setRoleLoading]    = useState(true);
  const [roleError,      setRoleError]      = useState(null);

  const [currentStep,    setCurrentStep]    = useState(1);
  const [form,           setForm]           = useState(INITIAL_FORM);
  const [errors,         setErrors]         = useState({});
  const [submitting,     setSubmitting]     = useState(false);
  const [stepError,      setStepError]      = useState(null);

  // Persisted across steps
  const [draftId,        setDraftId]        = useState(null);
  const [appResult,      setAppResult]      = useState(null); // final result from step 5

  // Pre-screen call state (step 6)
  const [callRequested,  setCallRequested]  = useState(false);
  const [callLoading,    setCallLoading]    = useState(false);
  const [callResult,     setCallResult]     = useState(null);
  const [callError,      setCallError]      = useState(null);

  // ── Load role details ───────────────────────────────────────────────────────
  useEffect(() => {
    getRoleOverview(roleId)
      .then(setRole)
      .catch((e) => setRoleError(e.message))
      .finally(() => setRoleLoading(false));
  }, [roleId]);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const update = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const clearErrors = () => {
    setErrors({});
    setStepError(null);
  };

  // ── Step submission handlers ─────────────────────────────────────────────────
  async function handleNext() {
    clearErrors();
    const errs = validateStep(currentStep, form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      if (currentStep === 1) {
        const res = await submitBasicDetails({
          name:   form.name.trim(),
          email:  form.email.trim(),
          phone:  form.phone.trim() || undefined,
          roleId: roleId || undefined,
        });
        const id = res?.draft_id ?? res?.id;
        if (!id) throw new Error('Server did not return a draft ID. Please try again.');
        setDraftId(id);

      } else if (currentStep === 2) {
        await submitResume({
          draftId,
          resumeText:     form.resumeMode === 'text' ? form.resumeText.trim()   : undefined,
          resumeUrl:      form.resumeMode === 'url'  ? form.resumeUrl.trim()    : undefined,
          resumeMimeType: form.resumeMode === 'url'  ? form.resumeMimeType       : undefined,
        });

      } else if (currentStep === 3) {
        await submitLinks({
          draftId,
          githubUrl:   form.githubUrl.trim(),
          linkedinUrl: form.linkedinUrl.trim(),
        });

      } else if (currentStep === 4) {
        await submitAgenticProject({
          draftId,
          projectUrl: form.projectUrl.trim(),
        });
      }

      setCurrentStep((s) => s + 1);
    } catch (err) {
      setStepError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitScreening() {
    clearErrors();
    const errs = validateStep(5, form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      const res = await submitScreeningAnswer({
        draftId,
        answer: form.screeningAnswer.trim(),
      });

      // If the answer is wrong the server returns { message: 'Wrong answer. Try again.' }
      if (
        typeof res === 'string' && res.toLowerCase().includes('wrong') ||
        res?.message?.toLowerCase?.()?.includes('wrong')
      ) {
        setStepError('Wrong answer. Please try again.');
        return;
      }

      setAppResult(res);
      setCurrentStep(6);
    } catch (err) {
      setStepError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestCall() {
    if (!appResult?.application_id || !appResult?.pre_screen_invite_token) {
      setCallError('Pre-screen call is not available for this application.');
      return;
    }
    setCallLoading(true);
    setCallError(null);
    try {
      const res = await requestPreScreenCall({
        applicationId:        appResult.application_id,
        preScreenInviteToken: appResult.pre_screen_invite_token,
      });
      setCallResult(res);
      setCallRequested(true);
    } catch (err) {
      setCallError(err.message);
    } finally {
      setCallLoading(false);
    }
  }

  // ── Role loading states ──────────────────────────────────────────────────────
  if (roleLoading) {
    return (
      <div className="container loading-center">
        <div className="spinner" />
        Loading role…
      </div>
    );
  }

  if (roleError) {
    return (
      <div className="container mt-24">
        <div className="alert alert-error">⚠️ {roleError}</div>
        <Link to="/" className="btn btn-ghost">← Back</Link>
      </div>
    );
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="container-sm">
      {/* Back link */}
      <Link to={`/role/${roleId}`} className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>
        ← {role?.title ?? 'Role'}
      </Link>

      <div className="card">
        {/* Step indicator */}
        <StepIndicator current={currentStep} />

        {/* Step header */}
        {currentStep < 6 && (
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
              {stepTitle(currentStep)}
            </h2>
            <p className="text-sm text-muted mt-4">{stepSubtitle(currentStep, role)}</p>
          </div>
        )}

        {/* Global step error */}
        {stepError && (
          <div className="alert alert-error mb-16">⚠️ {stepError}</div>
        )}

        {/* ── Step 1: Basic Details ───────────────────────────────────────── */}
        {currentStep === 1 && (
          <div>
            <div className="form-group">
              <label className="form-label">Full Name <span className="required">*</span></label>
              <input
                className="form-input"
                type="text"
                placeholder="Jane Smith"
                value={form.name}
                onChange={update('name')}
                autoFocus
              />
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Email Address <span className="required">*</span></label>
              <input
                className="form-input"
                type="email"
                placeholder="jane@example.com"
                value={form.email}
                onChange={update('email')}
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>(optional)</span></label>
              <input
                className="form-input"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={form.phone}
                onChange={update('phone')}
              />
            </div>
          </div>
        )}

        {/* ── Step 2: Resume ──────────────────────────────────────────────── */}
        {currentStep === 2 && (
          <div>
            <div className="form-group">
              <label className="form-label">How would you like to submit your resume?</label>
              <div className="radio-group">
                <label className="radio-option">
                  <input
                    type="radio"
                    value="text"
                    checked={form.resumeMode === 'text'}
                    onChange={update('resumeMode')}
                  />
                  Paste as text
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    value="url"
                    checked={form.resumeMode === 'url'}
                    onChange={update('resumeMode')}
                  />
                  Provide a URL
                </label>
              </div>
            </div>

            {form.resumeMode === 'text' && (
              <div className="form-group">
                <label className="form-label">Resume Text <span className="required">*</span></label>
                <textarea
                  className="form-textarea"
                  placeholder="Paste your resume content here in plain text or Markdown…"
                  value={form.resumeText}
                  onChange={update('resumeText')}
                  rows={10}
                />
                {errors.resumeText && <p className="form-error">{errors.resumeText}</p>}
              </div>
            )}

            {form.resumeMode === 'url' && (
              <>
                <div className="form-group">
                  <label className="form-label">Resume URL <span className="required">*</span></label>
                  <input
                    className="form-input"
                    type="url"
                    placeholder="https://example.com/resume.pdf"
                    value={form.resumeUrl}
                    onChange={update('resumeUrl')}
                  />
                  {errors.resumeUrl && <p className="form-error">{errors.resumeUrl}</p>}
                </div>
                <div className="form-group">
                  <label className="form-label">File Type</label>
                  <select
                    className="form-select"
                    value={form.resumeMimeType}
                    onChange={update('resumeMimeType')}
                  >
                    <option value="application/pdf">PDF</option>
                    <option value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">DOCX</option>
                    <option value="text/plain">Plain text</option>
                    <option value="text/markdown">Markdown</option>
                  </select>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Step 3: Links ───────────────────────────────────────────────── */}
        {currentStep === 3 && (
          <div>
            <div className="form-group">
              <label className="form-label">GitHub Profile URL <span className="required">*</span></label>
              <input
                className="form-input"
                type="url"
                placeholder="https://github.com/yourusername"
                value={form.githubUrl}
                onChange={update('githubUrl')}
                autoFocus
              />
              {errors.githubUrl && <p className="form-error">{errors.githubUrl}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">LinkedIn Profile URL <span className="required">*</span></label>
              <input
                className="form-input"
                type="url"
                placeholder="https://linkedin.com/in/yourprofile"
                value={form.linkedinUrl}
                onChange={update('linkedinUrl')}
              />
              {errors.linkedinUrl && <p className="form-error">{errors.linkedinUrl}</p>}
            </div>
          </div>
        )}

        {/* ── Step 4: Agentic Project ──────────────────────────────────────── */}
        {currentStep === 4 && (
          <div>
            <div className="alert alert-info mb-16">
              🤖 Share a link to an agentic project you've built — such as a Claude Desktop
              setup, an agent harness, an MCP server, or any AI-powered tool.
            </div>
            <div className="form-group">
              <label className="form-label">Project URL <span className="required">*</span></label>
              <input
                className="form-input"
                type="url"
                placeholder="https://github.com/you/my-agent or https://myproject.vercel.app"
                value={form.projectUrl}
                onChange={update('projectUrl')}
                autoFocus
              />
              {errors.projectUrl && <p className="form-error">{errors.projectUrl}</p>}
              <p className="form-hint">
                Can be a GitHub repo, hosted demo, video, or any public link that showcases
                your work with AI agents.
              </p>
            </div>
          </div>
        )}

        {/* ── Step 5: Screening Question ───────────────────────────────────── */}
        {currentStep === 5 && (
          <div>
            {role?.screening_question ? (
              <div className="card" style={{ background: 'var(--color-primary-light)', border: '1px solid #c3d9f7', marginBottom: 20 }}>
                <p style={{ fontWeight: 600, marginBottom: 4 }}>Screening Question</p>
                <p className="text-sm">{role.screening_question}</p>
              </div>
            ) : (
              <div className="alert alert-info mb-16">
                Please answer the screening question provided in the role description.
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Your Answer <span className="required">*</span></label>
              <textarea
                className="form-textarea"
                placeholder="Type your answer here…"
                value={form.screeningAnswer}
                onChange={update('screeningAnswer')}
                rows={6}
                autoFocus
              />
              {errors.screeningAnswer && <p className="form-error">{errors.screeningAnswer}</p>}
            </div>
            <p className="text-sm text-muted">
              Tip: Read the job description carefully — the answer is often found there.
            </p>
          </div>
        )}

        {/* ── Step 6: Success ──────────────────────────────────────────────── */}
        {currentStep === 6 && (
          <div className="success-screen">
            <div className="success-icon">🎉</div>
            <h2>Application Submitted!</h2>
            <p>
              Your application for <strong>{role?.title ?? 'this role'}</strong> has been
              received. The MedFinder team will be in touch soon.
            </p>

            {/* Application ID */}
            {appResult?.application_id && (
              <div className="alert alert-success" style={{ textAlign: 'left', maxWidth: 400, margin: '0 auto 24px' }}>
                <strong>Application ID:</strong> {appResult.application_id}
              </div>
            )}

            {/* Optional pre-screen call */}
            {appResult?.pre_screen_invite_token && !callRequested && (
              <div className="card" style={{ maxWidth: 400, margin: '0 auto 24px', textAlign: 'left' }}>
                <p style={{ fontWeight: 700, marginBottom: 6 }}>Want to move faster? 📞</p>
                <p className="text-sm text-muted" style={{ marginBottom: 14 }}>
                  Try MedFinder's AI pre-screen voice call. It's completely optional and
                  won't affect your application if you skip it.
                </p>
                {callError && (
                  <div className="alert alert-error mb-16">{callError}</div>
                )}
                <button
                  className="btn btn-success w-full"
                  onClick={handleRequestCall}
                  disabled={callLoading}
                >
                  {callLoading ? 'Setting up call…' : '📞 Request Pre-Screen Call'}
                </button>
              </div>
            )}

            {callRequested && (
              <div className="alert alert-success" style={{ maxWidth: 400, margin: '0 auto 24px' }}>
                ✅ Pre-screen call requested! Check your phone shortly.
                {callResult?.message && <span> {callResult.message}</span>}
              </div>
            )}

            <Link to="/" className="btn btn-outline">
              ← Back to All Roles
            </Link>
          </div>
        )}

        {/* ── Navigation buttons ───────────────────────────────────────────── */}
        {currentStep < 6 && (
          <div
            className="flex items-center justify-between"
            style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--color-border)' }}
          >
            {currentStep > 1 ? (
              <button
                className="btn btn-ghost"
                onClick={() => { clearErrors(); setCurrentStep((s) => s - 1); }}
                disabled={submitting}
              >
                ← Back
              </button>
            ) : (
              <Link to={`/role/${roleId}`} className="btn btn-ghost">← Cancel</Link>
            )}

            {currentStep < 5 ? (
              <button
                className="btn btn-primary"
                onClick={handleNext}
                disabled={submitting}
              >
                {submitting ? 'Saving…' : 'Continue →'}
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={handleSubmitScreening}
                disabled={submitting}
              >
                {submitting ? 'Submitting…' : 'Submit Application 🚀'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Step copy helpers ─────────────────────────────────────────────────────────
function stepTitle(step) {
  return [
    '',
    'Your Basic Details',
    'Attach Your Resume',
    'Profile Links',
    'Agentic Project',
    'Screening Question',
  ][step] ?? '';
}

function stepSubtitle(step, role) {
  return [
    '',
    `Applying for: ${role?.title ?? 'Open Role'}`,
    'We accept pasted text or a hosted URL (PDF, DOCX, or plain text).',
    'Share your GitHub and LinkedIn profiles.',
    "Show us something agentic you've built.",
    'One last question before we review your application.',
  ][step] ?? '';
}
