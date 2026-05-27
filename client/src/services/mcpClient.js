/**
 * mcpClient.js
 *
 * Thin wrapper around the MedFinder MCP server (JSON-RPC 2.0 over HTTP).
 * All requests are routed through our Express proxy at /api/mcp so the
 * browser never talks to the upstream server directly (avoids CORS).
 *
 * Each exported function corresponds to one MCP tool.
 */

const ENDPOINT = '/api/mcp';
let _id = 0;

/**
 * Low-level JSON-RPC call. Returns the parsed tool result.
 * Throws on network errors or RPC-level errors.
 */
async function rpc(toolName, args = {}) {
  const body = {
    jsonrpc: '2.0',
    id: ++_id,
    method: 'tools/call',
    params: { name: toolName, arguments: args },
  };

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json = await res.json();

  if (json.error) {
    throw new Error(json.error.message ?? 'Unknown RPC error');
  }

  // MCP wraps the tool output inside result.content[0].text as a JSON string
  const content = json.result?.content;
  if (Array.isArray(content) && content[0]?.type === 'text') {
    try {
      return JSON.parse(content[0].text);
    } catch {
      return content[0].text; // return raw text if not valid JSON
    }
  }

  return json.result;
}

// ── Public API ────────────────────────────────────────────────────────────────

/** Returns all currently open roles as an array. */
export const listOpenRoles = async () => {
  const data = await rpc('list_open_roles');
  return Array.isArray(data) ? data : (data?.roles ?? []);
};

/**
 * Returns the role object for a specific role (role_id optional when only one).
 * The MCP response wraps the role inside `{ role: {...}, submission_flow: {...} }`;
 * we unwrap it here so consumers get a flat role object.
 */
export const getRoleOverview = async (roleId) => {
  const data = await rpc('get_role_overview', roleId ? { role_id: roleId } : {});
  const role = data?.role ?? data ?? {};
  return { ...role, submission_flow: data?.submission_flow };
};

/**
 * Step 1 — Create draft application.
 * Returns { draft_id, ... }
 */
export const submitBasicDetails = ({ name, email, phone, roleId }) =>
  rpc('submit_basic_details', {
    name,
    email,
    ...(phone  ? { phone }   : {}),
    ...(roleId ? { role_id: roleId } : {}),
  });

/**
 * Step 2 — Attach resume.
 * Either resumeText, resumeUrl (+ resumeMimeType), or both must be provided.
 */
export const submitResume = ({ draftId, resumeText, resumeUrl, resumeMimeType }) =>
  rpc('submit_resume', {
    draft_id: draftId,
    ...(resumeText     ? { resume_text: resumeText }         : {}),
    ...(resumeUrl      ? { resume_url: resumeUrl }           : {}),
    ...(resumeMimeType ? { resume_mime_type: resumeMimeType } : {}),
  });

/**
 * Step 3 — Submit GitHub + LinkedIn profile URLs.
 */
export const submitLinks = ({ draftId, githubUrl, linkedinUrl }) =>
  rpc('submit_links', {
    draft_id:     draftId,
    github_url:   githubUrl,
    linkedin_url: linkedinUrl,
  });

/**
 * Step 4 — Submit agentic project URL.
 */
export const submitAgenticProject = ({ draftId, projectUrl }) =>
  rpc('submit_agentic_project', {
    draft_id:    draftId,
    project_url: projectUrl,
  });

/**
 * Step 5 — Submit screening answer and finalize the application.
 * Returns { application_id, pre_screen_invite_token, ... } on success,
 * or { message: 'Wrong answer. Try again.' } on incorrect answer.
 */
export const submitScreeningAnswer = ({ draftId, answer }) =>
  rpc('submit_screening_answer', {
    draft_id:     draftId,
    answer,
    agent_name:   'MedFinder Portal',
    agent_vendor: 'Anthropic',
    agent_model:  'claude-sonnet-4-6',
  });

/**
 * Optional — Request a pre-screen voice AI call.
 * Requires explicit user consent before calling.
 */
export const requestPreScreenCall = ({ applicationId, preScreenInviteToken }) =>
  rpc('request_pre_screen_call', {
    application_id:         applicationId,
    pre_screen_invite_token: preScreenInviteToken,
  });
