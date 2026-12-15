"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, Eye, Plus, ShieldCheck, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { businessPlanSections, financialPlanSections, ideaRequestLabel, type IdeaRequestType } from "./lib/member-ideas";
import { teamRoleLabels, type VentureTeamRole } from "./lib/venture-team";
import PageHead from "./PageHead";

type IdeaListItem = {
  id: string; owner_auth_user_id: string; owner_name: string; title: string; brief: string; description: string;
  lifecycle_stage: "idea" | "project"; project_name?: string; visibility: string; partnership_status: "closed" | "open";
  investment_readiness: string; investment_path: string; accepts_nonbinding_interest: boolean; can_edit: boolean;
  is_owner: boolean; is_partner: boolean; is_investor: boolean; is_watching: boolean;
  team_members: number; pending_requests: number; updated_at: string;
};
type GovernanceRequest = { id: string; idea_id: string; idea_title?: string; request_type: IdeaRequestType; status: string; requester_name?: string; request_note: string; created_at: string };
type TeamMember = { id: string; authUserId: string; name: string; teamRole: VentureTeamRole; decisionAuthority: string; participationScope: string; proposedIpTreatment: string };
type ParticipationRequest = { id: string; requesterName: string; requestedRole: VentureTeamRole; offer: string; experience: string; availability: string; ownershipExpectation: string; status: string; createdAt: string };
type IdeaDetail = IdeaListItem & { business_plan: Record<string, string>; financial_plan: Record<string, string>; team: TeamMember[]; governance_requests: GovernanceRequest[]; participation_requests: ParticipationRequest[]; interest_count: number; partner_count: number; watching_count: number; waitlist_count: number; user_count: number };
type IdeaSortKey = "name" | "stage" | "owner" | "visibility" | "partners" | "team" | "investment" | "updated";
type IdeaSection = "overview" | "business" | "financial" | "team" | "interest";

const ideaSectionPaths: Record<IdeaSection, string> = { overview: "summary", business: "business-plan", financial: "financial-plan", team: "team-access", interest: "investment-interest" };
const ideaSectionFromPath = (value?: string): IdeaSection => (Object.entries(ideaSectionPaths).find(([, path]) => path === value)?.[0] as IdeaSection | undefined) || "overview";
const ideaRouteFromPath = (pathname: string) => {
  const segments = pathname.split("/").filter(Boolean);
  return segments[0] === "member" && segments[1] === "ideas" ? { ideaId: segments[2] || "", section: ideaSectionFromPath(segments[3]) } : { ideaId: "", section: "overview" as IdeaSection };
};

async function ideasRequest(path: string, init?: RequestInit) {
  const response = await fetch(path, { cache: "no-store", headers: { "Content-Type": "application/json", ...(init?.headers || {}) }, ...init });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}

const statusLabel = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const formatIdeaDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
};

export default function MemberIdeasPage({ role }: { role: "client" | "member" | "admin" }) {
  const pathname = usePathname();
  const route = useMemo(() => ideaRouteFromPath(pathname), [pathname]);
  const [ideas, setIdeas] = useState<IdeaListItem[]>([]);
  const [requests, setRequests] = useState<GovernanceRequest[]>([]);
  const [selectedId, setSelectedId] = useState(route.ideaId);
  const [mode, setMode] = useState<"all" | "mine" | "partner" | "investor" | "watching" | "public" | "review">("all");
  const [sort, setSort] = useState<{ key: IdeaSortKey; direction: "asc" | "desc" }>({ key: "updated", direction: "desc" });
  const [message, setMessage] = useState("Loading ideas…");
  const [creating, setCreating] = useState(false);
  const [createdIdeaId, setCreatedIdeaId] = useState("");
  useEffect(() => { setSelectedId(route.ideaId); }, [route.ideaId]);
  const load = useCallback(async () => {
    try {
      const data = await ideasRequest("/api/ideas");
      setIdeas(data.ideas || []); setRequests(data.requests || []); setMessage("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load ideas."); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const sortedIdeas = useMemo(() => ideas.filter((idea) => mode === "all" ? true
    : mode === "mine" ? idea.is_owner
    : mode === "partner" ? idea.is_partner
    : mode === "investor" ? idea.is_investor
    : mode === "watching" ? idea.is_watching
    : mode === "public" ? idea.visibility === "public"
    : false).map((idea, index) => ({ idea, index })).sort((left, right) => {
    const value = (item: IdeaListItem) => sort.key === "name" ? (item.project_name || item.title)
      : sort.key === "stage" ? item.lifecycle_stage
      : sort.key === "owner" ? item.owner_name
      : sort.key === "visibility" ? item.visibility
      : sort.key === "partners" ? item.partnership_status
      : sort.key === "team" ? item.team_members
      : sort.key === "investment" ? item.investment_readiness
      : new Date(item.updated_at).getTime();
    const a = value(left.idea); const b = value(right.idea);
    const comparison = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
    return (comparison || left.index - right.index) * (sort.direction === "asc" ? 1 : -1);
  }).map(({ idea }) => idea), [ideas, mode, sort]);
  const openIdea = (ideaId: string, section: IdeaSection = "overview") => {
    window.history.pushState(null, "", `/member/ideas/${ideaId}/${ideaSectionPaths[section]}`);
    setSelectedId(ideaId);
    window.scrollTo(0, 0);
  };
  const closeIdea = () => {
    window.history.pushState(null, "", "/member/ideas");
    setSelectedId("");
    setCreatedIdeaId("");
    void load();
    window.scrollTo(0, 0);
  };
  if (selectedId) return <IdeaWorkspace ideaId={selectedId} role={role} initialSection={route.section} startInTitleEdit={selectedId === createdIdeaId} onSectionChange={(section) => { window.history.pushState(null, "", `/member/ideas/${selectedId}/${ideaSectionPaths[section]}`); window.scrollTo(0, 0); }} onBack={closeIdea} />;
  const summary = { mine: ideas.filter((idea) => idea.is_owner).length, partner: ideas.filter((idea) => idea.is_partner).length, investor: ideas.filter((idea) => idea.is_investor).length, watching: ideas.filter((idea) => idea.is_watching).length, public: ideas.filter((idea) => idea.visibility === "public").length };
  const createIdea = async () => {
    setCreating(true);
    try {
      const data = await ideasRequest("/api/ideas", { method: "POST", body: JSON.stringify({ title: "Idea Title" }) });
      setCreatedIdeaId(data.idea.id);
      openIdea(data.idea.id);
    }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not create the idea."); }
    finally { setCreating(false); }
  };
  const decide = async (requestId: string, decision: "approved" | "declined") => {
    try { await ideasRequest(`/api/ideas/requests/${requestId}`, { method: "PATCH", body: JSON.stringify({ decision }) }); await load(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not record the decision."); }
  };
  const changeSort = (key: IdeaSortKey) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  const columns: Array<{ key: IdeaSortKey; label: string }> = [
    { key: "name", label: "Idea / Project" }, { key: "stage", label: "Stage" }, { key: "owner", label: "Owner" },
    { key: "visibility", label: "Visibility" }, { key: "partners", label: "Partners" }, { key: "team", label: "Team" },
    { key: "investment", label: "Investment" }, { key: "updated", label: "Updated" },
  ];
  const filterLabel = mode === "all" ? "All authorized ideas" : mode === "review" ? "Approval requests" : statusLabel(mode);
  return <>
    <PageHead title="Ideas" bar={<nav className="structured-page-header ideas-page-menu" aria-label="Ideas page menu"><button className={mode !== "review" ? "active" : ""} onClick={() => setMode("all")}>Ideas</button>{role === "admin" && <><i>/</i><button className={mode === "review" ? "active" : ""} onClick={() => setMode("review")}>Approvals ({requests.length})</button></>}<i>/</i><span>Industry</span><i>/</i><span>Category</span><i>/</i><span>SubCategory</span></nav>} />
    <section className="ideas-workspace">
    <div className="ideas-actions">{role === "client" ? <span className="ideas-actions-spacer" aria-hidden="true" /> : <button className="idea-primary-action" type="button" onClick={() => void createIdea()} disabled={creating}><Plus /> {creating ? "Creating…" : "Idea"}</button>}</div>
    <div className="ideas-summary" aria-label="Idea relationship filters">
      <button type="button" className={mode === "mine" ? "active" : ""} aria-pressed={mode === "mine"} onClick={() => setMode(mode === "mine" ? "all" : "mine")}><span>Mine</span><strong>{summary.mine}</strong></button>
      <button type="button" className={mode === "partner" ? "active" : ""} aria-pressed={mode === "partner"} onClick={() => setMode(mode === "partner" ? "all" : "partner")}><span>Partner</span><strong>{summary.partner}</strong></button>
      <button type="button" className={mode === "investor" ? "active" : ""} aria-pressed={mode === "investor"} onClick={() => setMode(mode === "investor" ? "all" : "investor")}><span>Investor</span><strong>{summary.investor}</strong></button>
      <button type="button" className={mode === "watching" ? "active" : ""} aria-pressed={mode === "watching"} onClick={() => setMode(mode === "watching" ? "all" : "watching")}><span>Watching</span><strong>{summary.watching}</strong></button>
      <button type="button" className={mode === "public" ? "active" : ""} aria-pressed={mode === "public"} onClick={() => setMode(mode === "public" ? "all" : "public")}><span>Public</span><strong>{summary.public}</strong></button>
    </div>
    {mode === "review" && <div className="ideas-list-subheader"><span>REQUEST</span><span>{filterLabel}</span></div>}
    {message && <p className="ideas-message" role="status">{message}</p>}
    {mode === "review" ? <div className="idea-review-list">{requests.map((request) => <article key={request.id}>
      <div><span>{ideaRequestLabel(request.request_type)}</span><h2>{request.idea_title}</h2><p>Requested by {request.requester_name}{request.request_note ? ` · ${request.request_note}` : ""}</p></div>
      <div><button onClick={() => void decide(request.id, "approved")}><Check /> Approve</button><button onClick={() => void decide(request.id, "declined")}><X /> Decline</button></div>
    </article>)}{!requests.length && <p className="ideas-empty">No approval requests are waiting.</p>}</div> :
    <div className="idea-directory" role="region" aria-label={`Sortable ideas · ${filterLabel}`} tabIndex={0}>
      <table>
        <thead><tr>{columns.map(({ key, label }) => <th key={key} aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => changeSort(key)} title={`Sort by ${label}`}>{label}<span aria-hidden="true">{sort.key === key ? (sort.direction === "asc" ? "↑" : "↓") : ""}</span></button></th>)}</tr></thead>
        <tbody>{sortedIdeas.map((idea) => <tr key={idea.id} onClick={() => openIdea(idea.id)}>
          <td><button type="button" onClick={(event) => { event.stopPropagation(); openIdea(idea.id); }}><strong>{idea.project_name || idea.title}</strong><span>{idea.brief || "A basic brief has not been added."}</span></button></td>
          <td>{statusLabel(idea.lifecycle_stage)}</td>
          <td>{idea.owner_name}</td>
          <td>{statusLabel(idea.visibility)}</td>
          <td>{idea.partnership_status === "open" ? "Open" : "Closed"}</td>
          <td>{idea.team_members}</td>
          <td>{statusLabel(idea.investment_readiness)}</td>
          <td><time dateTime={idea.updated_at}>{formatIdeaDate(idea.updated_at)}</time></td>
        </tr>)}</tbody>
      </table>
      {!sortedIdeas.length && !message && <p className="ideas-empty">No ideas are available in this view.</p>}
    </div>}
    </section>
  </>;
}

function IdeaWorkspace({ ideaId, role, initialSection, startInTitleEdit, onSectionChange, onBack }: { ideaId: string; role: string; initialSection: IdeaSection; startInTitleEdit: boolean; onSectionChange: (section: IdeaSection) => void; onBack: () => void }) {
  const [idea, setIdea] = useState<IdeaDetail | null>(null);
  const [tab, setTab] = useState<IdeaSection>(initialSection);
  const [message, setMessage] = useState("Loading idea…");
  const [saving, setSaving] = useState(false);
  const [editingTitle, setEditingTitle] = useState(startInTitleEdit);
  const [persistedTitle, setPersistedTitle] = useState("Idea Title");
  const [titleSaved, setTitleSaved] = useState(false);
  const cancelTitleBlur = useRef(false);
  const titleSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const load = useCallback(async () => { try { const data = await ideasRequest(`/api/ideas/${ideaId}`); setIdea(data.idea); setPersistedTitle(data.idea.title); setMessage(""); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load the idea."); } }, [ideaId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setTab(initialSection); }, [initialSection]);
  useEffect(() => () => { if (titleSaveTimer.current) clearTimeout(titleSaveTimer.current); }, []);
  const update = <K extends keyof IdeaDetail>(key: K, value: IdeaDetail[K]) => setIdea((current) => current ? { ...current, [key]: value } : current);
  const save = async () => {
    if (!idea?.can_edit) return;
    setSaving(true); setMessage("Saving…");
    try { await ideasRequest(`/api/ideas/${idea.id}`, { method: "PATCH", body: JSON.stringify({ title: idea.title, brief: idea.brief, description: idea.description, partnershipStatus: idea.partnership_status, investmentPath: idea.investment_path, acceptsNonbindingInterest: idea.accepts_nonbinding_interest, businessPlan: idea.business_plan, financialPlan: idea.financial_plan }) }); setPersistedTitle(idea.title); setMessage("Saved"); setTimeout(() => setMessage(""), 1000); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not save."); }
    finally { setSaving(false); }
  };
  const saveTitle = async () => {
    if (!idea?.can_edit || saving) return;
    const title = idea.title.trim() || "Idea Title";
    const nextIdea = { ...idea, title };
    setIdea(nextIdea);
    setSaving(true);
    try {
      await ideasRequest(`/api/ideas/${idea.id}`, { method: "PATCH", body: JSON.stringify({ title, brief: idea.brief, description: idea.description, partnershipStatus: idea.partnership_status, investmentPath: idea.investment_path, acceptsNonbindingInterest: idea.accepts_nonbinding_interest, businessPlan: idea.business_plan, financialPlan: idea.financial_plan }) });
      setPersistedTitle(title);
      setEditingTitle(false);
      setTitleSaved(true);
      if (titleSaveTimer.current) clearTimeout(titleSaveTimer.current);
      titleSaveTimer.current = setTimeout(() => setTitleSaved(false), 1000);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the title.");
    } finally {
      setSaving(false);
    }
  };
  const cancelTitleEdit = () => {
    cancelTitleBlur.current = true;
    update("title", persistedTitle);
    setEditingTitle(false);
  };
  const requestChange = async (requestType: IdeaRequestType) => {
    if (!idea) return;
    try { await ideasRequest(`/api/ideas/${idea.id}/requests`, { method: "POST", body: JSON.stringify({ requestType }) }); setMessage(role === "admin" ? "Change approved." : "Request sent for administrator approval."); await load(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not send the request."); }
  };
  const toggleWatching = async () => {
    if (!idea) return;
    try { await ideasRequest(`/api/ideas/${idea.id}/watch`, { method: "PATCH", body: JSON.stringify({ watching: !idea.is_watching }) }); setMessage(idea.is_watching ? "Removed from Watching." : "Added to Watching."); await load(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not update Watching."); }
  };
  if (!idea) return <><PageHead title="Ideas" /><section className="idea-detail"><button className="idea-back project-action-button" onClick={onBack}><ArrowLeft /> All Ideas</button><p>{message}</p></section></>;
  const canWatch = role === "member" && !idea.is_owner && !idea.is_partner && idea.visibility === "public" && (idea.partnership_status === "open" || idea.investment_readiness === "ready");
  const tabs = [["overview", "Summary"], ["business", "Business Plan"], ["financial", "Financial Plan"], ["team", "Team & Access"], ["interest", "Investment Interest"]] as const;
  const titleControl = idea.can_edit ? editingTitle ? <input className="idea-page-title-editor" aria-label="Idea title" value={idea.title} autoFocus onFocus={(event) => event.currentTarget.select()} onChange={(event) => update("title", event.target.value)} onBlur={() => { if (cancelTitleBlur.current) { cancelTitleBlur.current = false; return; } void saveTitle(); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } else if (event.key === "Escape") { event.preventDefault(); cancelTitleEdit(); event.currentTarget.blur(); } }} /> : <button className={`idea-page-title${titleSaved ? " is-saved" : ""}`} type="button" onClick={() => setEditingTitle(true)}>{idea.title}</button> : <span className="idea-page-title-readonly">{idea.title}</span>;
  return <><PageHead title={titleControl} bar={<nav className="idea-detail-tabs idea-detail-page-menu" aria-label="Idea detail sections">{tabs.map(([value, label]) => <button className={tab === value ? "active" : ""} type="button" key={value} onClick={() => { setTab(value); onSectionChange(value); }}>{label}</button>)}</nav>} /><section className="idea-detail">
    <button className="idea-back project-action-button" type="button" onClick={onBack}><ArrowLeft /> All Ideas</button>
    <section className="prospect-summary-grid project-summary-grid idea-summary-grid" aria-label="Idea relationship summary">
      {[["Partners", idea.partner_count], ["Investors", idea.interest_count], ["Watching", idea.watching_count], ["Waitlist", idea.waitlist_count], ["Users", idea.user_count]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
    </section>
    <header><div><span>{statusLabel(idea.lifecycle_stage)} · {statusLabel(idea.visibility)}</span><p>{idea.brief || "Add a short basic brief."}</p></div><div className="idea-detail-actions">{canWatch && <button className="idea-watch" type="button" aria-pressed={idea.is_watching} onClick={() => void toggleWatching()}><Eye /> {idea.is_watching ? "Watching" : "Watch"}</button>}{idea.can_edit && <button className="idea-save" type="button" onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Save"}</button>}</div></header>
    {message && <p className="ideas-message" role="status">{message}</p>}
    {tab === "overview" && <Overview idea={idea} update={update} requestChange={requestChange} />}
    {tab === "business" && <PlanEditor editable={idea.can_edit} title="Business-plan development" intro="Develop the evidence and operating logic needed to turn this idea into a durable business." sections={businessPlanSections} value={idea.business_plan} onChange={(business_plan) => update("business_plan", business_plan)} />}
    {tab === "financial" && <PlanEditor editable={idea.can_edit} title="Financial development" intro="Record assumptions, sources, budgets, economics, forecasts, scenarios, and funding needs. Every figure remains an estimate until verified." sections={financialPlanSections} value={idea.financial_plan} onChange={(financial_plan) => update("financial_plan", financial_plan)} publicSummary />}
    {tab === "team" && <TeamAccess idea={idea} role={role} reload={load} />}
    {tab === "interest" && <Interest idea={idea} role={role} reload={load} />}
  </section></>;
}

function Overview({ idea, update, requestChange }: { idea: IdeaDetail; update: <K extends keyof IdeaDetail>(key: K, value: IdeaDetail[K]) => void; requestChange: (type: IdeaRequestType) => Promise<void> }) {
  return <div className="idea-overview">
    <div className="idea-edit-grid"><label>Basic brief<textarea disabled={!idea.can_edit} rows={3} value={idea.brief} onChange={(event) => update("brief", event.target.value)} /></label><label className="idea-wide">Working description<textarea disabled={!idea.can_edit} rows={6} value={idea.description} onChange={(event) => update("description", event.target.value)} /></label></div>
    {idea.can_edit && <><section className="idea-governance"><h2>Governed lifecycle changes</h2><p>For members, these changes remain pending until an administrator approves them.</p><div>
      <button disabled={["public", "public_requested"].includes(idea.visibility)} onClick={() => void requestChange("public_visibility")}>{idea.visibility === "public" ? "Public" : idea.visibility === "public_requested" ? "Public review pending" : "Request public visibility"}</button>
      <button disabled={idea.lifecycle_stage === "project"} onClick={() => void requestChange("project_conversion")}>{idea.lifecycle_stage === "project" ? "Converted to project" : "Request project conversion"}</button>
      <button disabled={["ready", "review_requested"].includes(idea.investment_readiness)} onClick={() => void requestChange("investment_readiness")}>{idea.investment_readiness === "ready" ? "Investment ready" : idea.investment_readiness === "review_requested" ? "Readiness review pending" : "Request investment-readiness review"}</button>
    </div></section><section className="idea-settings"><label>Partner participation<select value={idea.partnership_status} onChange={(event) => update("partnership_status", event.target.value as "open" | "closed")}><option value="closed">Private team</option><option value="open">Open to participation requests</option></select></label><label>Potential investment route<select value={idea.investment_path} onChange={(event) => update("investment_path", event.target.value)}><option value="undecided">Undecided</option><option value="crowdfunding">Regulation Crowdfunding</option><option value="accredited_vc">Accredited / VC</option><option value="both">Both routes</option></select></label>{idea.investment_readiness === "ready" && <label className="idea-interest-toggle"><input type="checkbox" checked={idea.accepts_nonbinding_interest} onChange={(event) => update("accepts_nonbinding_interest", event.target.checked)} /> Accept non-binding indications of interest</label>}</section></>}
  </div>;
}

function PlanEditor({ editable, title, intro, sections, value, onChange, publicSummary = false }: { editable: boolean; title: string; intro: string; sections: readonly (readonly [string, string])[]; value: Record<string, string>; onChange: (value: Record<string, string>) => void; publicSummary?: boolean }) {
  const allSections = publicSummary ? [...sections, ["publicSummary", "Member-facing financial potential summary"] as const] : sections;
  return <div className="plan-editor"><header><h2>{title}</h2><p>{intro}</p></header>{allSections.map(([key, label]) => <label key={key}><span>{label}</span><textarea disabled={!editable} rows={key === "publicSummary" ? 4 : 7} placeholder={editable ? `Develop ${label.toLowerCase()}…` : "Not yet published."} value={value[key] || ""} onChange={(event) => onChange({ ...value, [key]: event.target.value })} /></label>)}</div>;
}

function TeamAccess({ idea, role, reload }: { idea: IdeaDetail; role: string; reload: () => Promise<void> }) {
  const [offer, setOffer] = useState(""); const [experience, setExperience] = useState(""); const [availability, setAvailability] = useState(""); const [ownershipExpectation, setOwnershipExpectation] = useState(""); const [requestedRole, setRequestedRole] = useState<VentureTeamRole>("venture_partner"); const [message, setMessage] = useState("");
  const canRequest = role !== "client" && !idea.can_edit && idea.visibility === "public" && idea.partnership_status === "open";
  const submit = async (event: FormEvent) => { event.preventDefault(); try { await ideasRequest(`/api/ideas/${idea.id}/participation`, { method: "POST", body: JSON.stringify({ requestedRole, offer, experience, availability, ownershipExpectation }) }); setMessage("Participation request sent to the owner. Administrator approval is required before team access is granted."); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not send the request."); } };
  const decide = async (requestId: string, decision: "advance" | "approve" | "decline") => { try { await ideasRequest(`/api/ideas/${idea.id}/participation`, { method: "PATCH", body: JSON.stringify({ requestId, decision }) }); await reload(); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not record the decision."); } };
  return <div className="team-access"><h2>Idea / Project Team</h2><p>Roles, decision authority, participation, and proposed IP treatment are planning inputs. Executed legal documents remain the legal system of record.</p><div className="team-roster">{idea.team.map((member) => <article key={member.id}><strong>{member.name}</strong><span>{teamRoleLabels[member.teamRole]}</span><p>{member.participationScope}</p><small>{statusLabel(member.proposedIpTreatment)}</small></article>)}</div>
    {idea.can_edit && idea.participation_requests?.length > 0 && <section className="participation-review"><h3>Participation requests</h3>{idea.participation_requests.map((request) => <article key={request.id}><div><strong>{request.requesterName}</strong><span>{teamRoleLabels[request.requestedRole]} · {statusLabel(request.status)}</span><p>{request.offer}</p>{request.experience && <small>{request.experience}</small>}</div><div>{role === "admin" ? <><button onClick={() => void decide(request.id, "approve")}>Approve</button><button onClick={() => void decide(request.id, "decline")}>Decline</button></> : request.status === "pending_owner" ? <><button onClick={() => void decide(request.id, "advance")}>Send to admin</button><button onClick={() => void decide(request.id, "decline")}>Decline</button></> : null}</div></article>)}</section>}
    {canRequest && <form className="participation-form" onSubmit={submit}><h3>Request participation</h3><label>Requested role<select value={requestedRole} onChange={(event) => setRequestedRole(event.target.value as VentureTeamRole)}>{Object.entries(teamRoleLabels).filter(([key]) => key !== "primary_owner").map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label>What you offer<textarea required rows={4} value={offer} onChange={(event) => setOffer(event.target.value)} /></label><label>Relevant experience<textarea rows={3} value={experience} onChange={(event) => setExperience(event.target.value)} /></label><label>Availability<input value={availability} onChange={(event) => setAvailability(event.target.value)} placeholder="Time, schedule, or capacity" /></label><label>Ownership expectation<textarea rows={3} value={ownershipExpectation} onChange={(event) => setOwnershipExpectation(event.target.value)} placeholder="Optional; planning input only" /></label><button type="submit">Send participation request</button></form>}{message && <p role="status">{message}</p>}
  </div>;
}

function Interest({ idea, role, reload }: { idea: IdeaDetail; role: string; reload: () => Promise<void> }) {
  const [investorType, setInvestorType] = useState("unsure"); const [amountRange, setAmountRange] = useState(""); const [timeframe, setTimeframe] = useState(""); const [questions, setQuestions] = useState(""); const [acknowledged, setAcknowledged] = useState(false); const [message, setMessage] = useState("");
  const open = idea.visibility === "public" && idea.investment_readiness === "ready" && idea.accepts_nonbinding_interest;
  const submit = async (event: FormEvent) => { event.preventDefault(); try { await ideasRequest(`/api/ideas/${idea.id}/interest`, { method: "POST", body: JSON.stringify({ investorType, amountRange, timeframe, questions, acknowledged }) }); setMessage("Your non-binding indication of interest has been recorded. This is not an investment, reservation, allocation, or commitment."); await reload(); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not record interest."); } };
  const summary = idea.financial_plan?.publicSummary;
  return <div className="interest-panel"><div className="nonbinding-notice"><ShieldCheck /><div><h2>Non-binding investment interest</h2><p>OSai is collecting indications of interest only. No securities are being offered or sold here, and this page does not accept funds or create an allocation, reservation, or commitment.</p></div></div>{summary && <section><h3>Financial potential</h3><p>{summary}</p></section>}<dl><div><dt>Potential route</dt><dd>{statusLabel(idea.investment_path)}</dd></div><div><dt>Indications received</dt><dd>{idea.interest_count}</dd></div><div><dt>Readiness</dt><dd>{statusLabel(idea.investment_readiness)}</dd></div></dl>{open && !idea.can_edit && role !== "client" ? <form onSubmit={submit}><label>Participant type<select value={investorType} onChange={(event) => setInvestorType(event.target.value)}><option value="unsure">Unsure</option><option value="crowdfunding">Crowdfunding participant</option><option value="accredited">Accredited investor</option><option value="vc">VC / institutional</option></select></label><label>Possible amount range<input value={amountRange} onChange={(event) => setAmountRange(event.target.value)} placeholder="Optional" /></label><label>Possible timeframe<input value={timeframe} onChange={(event) => setTimeframe(event.target.value)} placeholder="Optional" /></label><label>Questions<textarea rows={3} value={questions} onChange={(event) => setQuestions(event.target.value)} /></label><label className="interest-ack"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /> I understand this is a non-binding indication of interest and not an investment.</label><button disabled={!acknowledged}>Record non-binding interest</button></form> : !open && <p>Investment interest is not open for this idea.</p>}{message && <p role="status">{message}</p>}</div>;
}
