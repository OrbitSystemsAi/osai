"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowLeft, Check, Eye, Image as ImageIcon, Plus, ShieldCheck, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { businessPlanSections, financialPlanSections, ideaRequestLabel, type IdeaRequestType } from "./lib/member-ideas";
import { ideaClassificationOptions, type IdeaClassificationCatalog } from "./lib/idea-classifications";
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
type IdeaDetail = IdeaListItem & { image_url: string; industry: string; category: string; sub_category: string; industries: string[]; categories: string[]; sub_categories: string[]; business_plan: Record<string, string>; financial_plan: Record<string, string>; team: TeamMember[]; governance_requests: GovernanceRequest[]; participation_requests: ParticipationRequest[]; interest_count: number; partner_count: number; watching_count: number; waitlist_count: number; user_count: number };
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

const ideaUpdatePayload = (idea: IdeaDetail) => ({
  title: idea.title,
  brief: idea.brief,
  description: idea.description,
  imageUrl: idea.image_url,
  industries: idea.industries,
  categories: idea.categories,
  subCategories: idea.sub_categories,
  partnershipStatus: idea.partnership_status,
  investmentPath: idea.investment_path,
  acceptsNonbindingInterest: idea.accepts_nonbinding_interest,
  businessPlan: idea.business_plan,
  financialPlan: idea.financial_plan,
});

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
    <PageHead title="Ideas" bar={<nav className="structured-page-header ideas-page-menu" aria-label="Ideas page menu"><button className={mode !== "review" ? "active" : ""} onClick={() => setMode("all")}>Ideas</button><i>/</i><span>Industry</span><i>/</i><span>Category</span><i>/</i><span>SubCategory</span></nav>} />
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
  const [savedField, setSavedField] = useState("");
  const [classificationCatalog, setClassificationCatalog] = useState<IdeaClassificationCatalog>({ industries: [], classifications: [] });
  const cancelTitleBlur = useRef(false);
  const titleSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fieldSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const load = useCallback(async () => { try { const data = await ideasRequest(`/api/ideas/${ideaId}`); setIdea(data.idea); setPersistedTitle(data.idea.title); setMessage(""); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load the idea."); } }, [ideaId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    let active = true;
    void ideasRequest("/api/ideas/classifications").then((data: IdeaClassificationCatalog) => {
      if (active) setClassificationCatalog(data);
    }).catch(() => { /* Free-text editing remains available if suggestions cannot load. */ });
    return () => { active = false; };
  }, []);
  useEffect(() => { setTab(initialSection); }, [initialSection]);
  useEffect(() => () => { if (titleSaveTimer.current) clearTimeout(titleSaveTimer.current); if (fieldSaveTimer.current) clearTimeout(fieldSaveTimer.current); }, []);
  const update = <K extends keyof IdeaDetail>(key: K, value: IdeaDetail[K]) => setIdea((current) => current ? { ...current, [key]: value } : current);
  const persistIdea = async (nextIdea: IdeaDetail, field: string) => {
    if (!nextIdea.can_edit) return;
    setIdea(nextIdea);
    setSaving(true);
    setMessage("");
    try {
      await ideasRequest(`/api/ideas/${nextIdea.id}`, { method: "PATCH", body: JSON.stringify(ideaUpdatePayload(nextIdea)) });
      setSavedField(field);
      if (fieldSaveTimer.current) clearTimeout(fieldSaveTimer.current);
      fieldSaveTimer.current = setTimeout(() => setSavedField(""), 1000);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this field.");
    } finally {
      setSaving(false);
    }
  };
  const saveTitle = async () => {
    if (!idea?.can_edit || saving) return;
    const title = idea.title.trim() || "Idea Title";
    const nextIdea = { ...idea, title };
    setIdea(nextIdea);
    setSaving(true);
    try {
      await ideasRequest(`/api/ideas/${idea.id}`, { method: "PATCH", body: JSON.stringify(ideaUpdatePayload(nextIdea)) });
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
  const changeVisibility = async (visibility: "private" | "public") => {
    if (!idea) return;
    const currentTarget = idea.visibility === "public" || idea.visibility === "public_requested" ? "public" : "private";
    if (visibility === currentTarget) return;
    await requestChange(visibility === "public" ? "public_visibility" : "private_visibility");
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
  const saveField = async <K extends keyof IdeaDetail>(key: K, value: IdeaDetail[K], field: string) => persistIdea({ ...idea, [key]: value }, field);
  const savePlan = async (key: "business_plan" | "financial_plan", value: Record<string, string>, field: string) => persistIdea({ ...idea, [key]: value }, field);
  const saveImage = (file?: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 2_000_000) { setMessage("Choose an image smaller than 2 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") void saveField("image_url", reader.result, "image"); };
    reader.readAsDataURL(file);
  };
  return <><PageHead title={titleControl} bar={<nav className="idea-detail-tabs idea-detail-page-menu" aria-label="Idea detail sections">{tabs.map(([value, label]) => <button className={tab === value ? "active" : ""} type="button" key={value} onClick={() => { setTab(value); onSectionChange(value); }}>{label}</button>)}</nav>} /><section className="idea-detail">
    <div className="idea-detail-action-row"><button className="idea-back project-action-button" type="button" onClick={onBack}><ArrowLeft /> All Ideas</button>{canWatch && <button className="idea-watch" type="button" aria-pressed={idea.is_watching} onClick={() => void toggleWatching()}><Eye /> {idea.is_watching ? "Watching" : "Watch"}</button>}</div>
    <section className="prospect-summary-grid project-summary-grid idea-summary-grid" aria-label="Idea relationship summary">
      {[["Partners", idea.partner_count], ["Investors", idea.interest_count], ["Watching", idea.watching_count], ["Waitlist", idea.waitlist_count], ["Users", idea.user_count]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
    </section>
    <section className="idea-identity-subheader" aria-label="Idea classification and access">
      <label><span>Visibility</span><select aria-label="Visibility" disabled={!idea.can_edit || saving || idea.visibility.endsWith("_requested")} value={idea.visibility === "public" || idea.visibility === "public_requested" ? "public" : "private"} onChange={(event) => void changeVisibility(event.target.value as "private" | "public")}><option value="private">{idea.visibility === "private_requested" ? "Private — approval pending" : "Private"}</option><option value="public">{idea.visibility === "public_requested" ? "Public — approval pending" : "Public"}</option></select></label>
      <label><span>Participation</span><select disabled={!idea.can_edit || saving} className={savedField === "participation" ? "is-saved" : ""} value={idea.partnership_status} onChange={(event) => void saveField("partnership_status", event.target.value as IdeaDetail["partnership_status"], "participation")}><option value="closed">Private Team</option><option value="open">Open</option></select></label>
      <IdeaClassificationField label="Industry" values={idea.industries} options={ideaClassificationOptions(classificationCatalog, "industry", [])} editable={idea.can_edit} busy={saving} saved={savedField === "industry"} onSave={(values) => saveField("industries", values, "industry")} />
      <IdeaClassificationField label="Category" values={idea.categories} options={ideaClassificationOptions(classificationCatalog, "category", idea.industries)} editable={idea.can_edit} busy={saving} saved={savedField === "category"} onSave={(values) => saveField("categories", values, "category")} />
      <IdeaClassificationField label="SubCategory" values={idea.sub_categories} options={ideaClassificationOptions(classificationCatalog, "subcategory", idea.categories)} editable={idea.can_edit} busy={saving} saved={savedField === "subcategory"} onSave={(values) => saveField("sub_categories", values, "subcategory")} />
    </section>
    {message && <p className="ideas-message" role="status">{message}</p>}
    {tab === "overview" && <Overview idea={idea} savedField={savedField} saveField={saveField} savePlan={savePlan} saveImage={saveImage} requestChange={requestChange} />}
    {tab === "business" && <PlanEditor editable={idea.can_edit} title="Business-plan development" intro="Develop the evidence and operating logic needed to turn this idea into a durable business." sections={businessPlanSections} value={idea.business_plan} savedField={savedField} fieldPrefix="business" onSave={(business_plan, field) => savePlan("business_plan", business_plan, field)} />}
    {tab === "financial" && <PlanEditor editable={idea.can_edit} title="Financial development" intro="Record assumptions, sources, budgets, economics, forecasts, scenarios, and funding needs. Every figure remains an estimate until verified." sections={financialPlanSections} value={idea.financial_plan} savedField={savedField} fieldPrefix="financial" onSave={(financial_plan, field) => savePlan("financial_plan", financial_plan, field)} publicSummary />}
    {tab === "team" && <TeamAccess idea={idea} role={role} reload={load} />}
    {tab === "interest" && <Interest idea={idea} role={role} reload={load} />}
  </section></>;
}

function IdeaClassificationField({ label, values, options, editable, busy, saved, onSave }: { label: string; values: string[]; options: string[]; editable: boolean; busy: boolean; saved: boolean; onSave: (values: string[]) => Promise<void> }) {
  const [draft, setDraft] = useState("");
  const draftRef = useRef("");
  const cancelBlur = useRef(false);
  const listId = `idea-label-${label.toLowerCase()}`;
  const add = (text: string) => {
    const next = text.trim();
    draftRef.current = "";
    setDraft("");
    if (next && values.length < 20 && !values.some((value) => value.toLocaleLowerCase() === next.toLocaleLowerCase())) void onSave([...values, next]);
  };
  const availableOptions = options.filter((option) => !values.some((value) => value.toLocaleLowerCase() === option.toLocaleLowerCase()));
  return <div className={`idea-classification-field${saved ? " is-saved" : ""}`}>
    <label htmlFor={listId}><span>{label}</span></label>
    <div className="idea-classification-control">
      {values.map((value) => <span className="idea-classification-chip" key={value}>{value}{editable && <button type="button" disabled={busy} aria-label={`Remove ${value} from ${label}`} onClick={() => void onSave(values.filter((item) => item !== value))}><X aria-hidden="true" /></button>}</span>)}
      {editable && values.length < 20 && <input id={listId} list={`${listId}-options`} value={draft} placeholder={values.length ? `Add ${label.toLowerCase()}` : label} autoComplete="off" maxLength={80} disabled={busy} aria-label={`Add ${label}`} onChange={(event) => {
        const next = event.target.value;
        const match = availableOptions.find((option) => option.toLocaleLowerCase() === next.trim().toLocaleLowerCase());
        if (match) add(match); else { draftRef.current = next; setDraft(next); }
      }} onBlur={() => { if (cancelBlur.current) { cancelBlur.current = false; return; } add(draftRef.current); }} onKeyDown={(event) => {
        if (event.key === "Enter") { event.preventDefault(); add(draftRef.current); }
        if (event.key === "Escape") { event.preventDefault(); cancelBlur.current = true; draftRef.current = ""; setDraft(""); event.currentTarget.blur(); }
      }} />}
      {editable && <datalist id={`${listId}-options`}>{availableOptions.map((option) => <option key={option} value={option} />)}</datalist>}
      {!editable && !values.length && <span className="idea-classification-readonly">{label}</span>}
    </div>
  </div>;
}

function InlineIdeaField({ label, value, placeholder, editable, multiline = false, saved, onSave }: { label: string; value: string; placeholder: string; editable: boolean; multiline?: boolean; saved: boolean; onSave: (value: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancelBlur = useRef(false);
  useEffect(() => { if (!editing) setDraft(value); }, [editing, value]);
  const commit = async () => { setEditing(false); const next = draft.trim(); if (next !== value) await onSave(next); };
  const cancel = () => { cancelBlur.current = true; setDraft(value); setEditing(false); };
  const keyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.key === "Escape") { event.preventDefault(); cancel(); event.currentTarget.blur(); }
    else if (event.key === "Enter" && (!multiline || !event.shiftKey)) { event.preventDefault(); event.currentTarget.blur(); }
  };
  return <label className={`idea-inline-field${saved ? " is-saved" : ""}`}><span>{label}</span>{editing && editable ? multiline
    ? <textarea aria-label={label} autoFocus rows={4} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={keyDown} onBlur={() => { if (cancelBlur.current) { cancelBlur.current = false; return; } void commit(); }} />
    : <input aria-label={label} autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={keyDown} onBlur={() => { if (cancelBlur.current) { cancelBlur.current = false; return; } void commit(); }} />
    : <button type="button" disabled={!editable} onClick={() => setEditing(true)}>{value || placeholder}</button>}</label>;
}

function Overview({ idea, savedField, saveField, savePlan, saveImage, requestChange }: { idea: IdeaDetail; savedField: string; saveField: <K extends keyof IdeaDetail>(key: K, value: IdeaDetail[K], field: string) => Promise<void>; savePlan: (key: "business_plan" | "financial_plan", value: Record<string, string>, field: string) => Promise<void>; saveImage: (file?: File) => void; requestChange: (type: IdeaRequestType) => Promise<void> }) {
  const saveBusinessField = (key: string, value: string, field: string) => savePlan("business_plan", { ...idea.business_plan, [key]: value }, field);
  return <div className="idea-overview">
    <div className="idea-summary-primary-row"><div className={`idea-image-tile${idea.can_edit ? " is-editable" : ""}${savedField === "image" ? " is-saved" : ""}`}>
      <img src={idea.image_url || "/idea-default.svg"} alt={idea.image_url ? "Idea image" : "OSai default idea image"} />
      {idea.can_edit && <label className="idea-image-upload"><ImageIcon aria-hidden="true" /><span>Update</span><input type="file" accept="image/*" aria-label="Update idea image" onChange={(event) => { saveImage(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>}
    </div><InlineIdeaField label="Basic Brief" value={idea.brief} placeholder="Add a short basic brief." editable={idea.can_edit} multiline saved={savedField === "brief"} onSave={(value) => saveField("brief", value, "brief")} /></div>
    <div className="idea-problem-solution-row"><InlineIdeaField label="Problem" value={idea.business_plan.problem || ""} placeholder="Describe the problem." editable={idea.can_edit} multiline saved={savedField === "problem"} onSave={(value) => saveBusinessField("problem", value, "problem")} /><InlineIdeaField label="Solution" value={idea.business_plan.solution || ""} placeholder="Describe the solution." editable={idea.can_edit} multiline saved={savedField === "solution"} onSave={(value) => saveBusinessField("solution", value, "solution")} /></div>
    <InlineIdeaField label="Working Description" value={idea.description} placeholder="Add the working description." editable={idea.can_edit} multiline saved={savedField === "description"} onSave={(value) => saveField("description", value, "description")} />
    {idea.can_edit && <><section className="idea-governance"><h2>Governed lifecycle changes</h2><p>For members, these changes remain pending until an administrator approves them.</p><div>
      <button disabled={idea.lifecycle_stage === "project"} onClick={() => void requestChange("project_conversion")}>{idea.lifecycle_stage === "project" ? "Converted to project" : "Request project conversion"}</button>
      <button disabled={["ready", "review_requested"].includes(idea.investment_readiness)} onClick={() => void requestChange("investment_readiness")}>{idea.investment_readiness === "ready" ? "Investment ready" : idea.investment_readiness === "review_requested" ? "Readiness review pending" : "Request investment-readiness review"}</button>
    </div></section><section className="idea-settings"><label>Potential investment route<select className={savedField === "investment-path" ? "is-saved" : ""} value={idea.investment_path} onChange={(event) => void saveField("investment_path", event.target.value, "investment-path")}><option value="undecided">Undecided</option><option value="crowdfunding">Regulation Crowdfunding</option><option value="accredited_vc">Accredited / VC</option><option value="both">Both routes</option></select></label>{idea.investment_readiness === "ready" && <label className="idea-interest-toggle"><input type="checkbox" checked={idea.accepts_nonbinding_interest} onChange={(event) => void saveField("accepts_nonbinding_interest", event.target.checked, "investment-interest")} /> Accept non-binding indications of interest</label>}</section></>}
  </div>;
}

function PlanEditor({ editable, title, intro, sections, value, savedField, fieldPrefix, onSave, publicSummary = false }: { editable: boolean; title: string; intro: string; sections: readonly (readonly [string, string])[]; value: Record<string, string>; savedField: string; fieldPrefix: string; onSave: (value: Record<string, string>, field: string) => Promise<void>; publicSummary?: boolean }) {
  const allSections = publicSummary ? [...sections, ["publicSummary", "Member-facing financial potential summary"] as const] : sections;
  return <div className="plan-editor"><header><h2>{title}</h2><p>{intro}</p></header>{allSections.map(([key, label]) => <InlineIdeaField key={key} label={label} value={value[key] || ""} placeholder={editable ? `Develop ${label.toLowerCase()}…` : "Not yet published."} editable={editable} multiline saved={savedField === `${fieldPrefix}-${key}`} onSave={(next) => onSave({ ...value, [key]: next }, `${fieldPrefix}-${key}`)} />)}</div>;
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
