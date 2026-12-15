"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { ArrowLeft, ArrowRight, Bell, BellRing, BookOpen, CalendarDays, Check, ChevronRight, CircleHelp, Clock3, Cable, Eye, FileCheck2, FileText, FlaskConical, FolderKanban, Hourglass, KeyRound, Layers3, LayoutDashboard, Lightbulb, LockKeyhole, Mail, Menu, DollarSign, ImageIcon, ListTodo, MessageSquareText, Orbit, Pencil, Plus, Search, Send, LogOut, ShieldCheck, Tags, Target, Trash2, TrendingUp, Upload, User, UserCog, Users, Wrench, X } from "lucide-react";
import AuthPage from "./AuthPage";
import legalPoliciesData from "./legalPolicies.json";
import { formatUsPhoneInput, normalizeUsPhone, normalizeWebsiteUrl } from "./lib/prospect-contact";
import type { ProspectScoreEntry } from "./lib/prospect-score-entries";
import { opportunityToneAverage, opportunityWeight, pipelineOpportunityLabel, type ProspectOpportunityEntry, type ProspectPipelineStage } from "./lib/prospect-opportunities";
import { formatProspectTaskDate, prospectTaskDateValue } from "./lib/prospect-task-date";
import { calendarEventStages, calendarEventStatuses, calendarEventTypes, type CalendarEventStage, type CalendarEventStatus, type CalendarEventType } from "./lib/calendar-events";
import { prospectTeamFunctionLabels, type ProspectTeamFunction } from "./lib/prospect-team";
import { teamDecisionAuthorityLabels, teamIpTreatmentLabels, teamRoleLabels, type TeamDecisionAuthority, type TeamIpTreatment, type VentureTeamRole } from "./lib/venture-team";
import MemberIdeasPage from "./MemberIdeasPage";
import PageHead from "./PageHead";

const PROJECT_TITLE_MAX = 40;
const PROJECT_DESCRIPTION_MAX = 300;
type AccountRole = "client" | "member" | "admin";
const accountRoleLabels: Record<AccountRole, string> = {
  client: "Client",
  member: "Member",
  admin: "Administrator",
};
type MemberNavItem = {
  slug: string;
  label: string;
  icon: typeof LayoutDashboard;
  count?: number;
};
const memberNav: MemberNavItem[] = [
  { slug: "ideas", label: "Ideas", icon: Lightbulb },
  { slug: "projects", label: "Projects", icon: FolderKanban },
  { slug: "teams", label: "Teams", icon: Users },
  { slug: "legal", label: "Legal", icon: FileCheck2 },
  { slug: "beta-programs", label: "Beta Programs", icon: FlaskConical },
  { slug: "updates", label: "Updates", icon: BookOpen },
];
const adminAudienceNav: MemberNavItem[] = [
  { slug: "admin-prospects", label: "Directory", icon: Target },
  { slug: "admin-clients", label: "Clients", icon: Users },
];
const adminToolsNavItem: MemberNavItem = { slug: "admin-tools", label: "Tools", icon: Wrench };
const sidebarUtilityNav: MemberNavItem[] = [
  { slug: "profile", label: "Profile", icon: User },
  { slug: "notifications", label: "Notifications", icon: Bell },
];
const adminNav: MemberNavItem[] = [
  { slug: "admin-profile", label: "Profile", icon: User },
  { slug: "admin-labels", label: "Labels", icon: Tags },
  { slug: "admin-users", label: "Users", icon: UserCog },
  { slug: "admin-roles", label: "Roles", icon: ShieldCheck },
  { slug: "admin-legal", label: "Legal", icon: FileCheck2 },
  { slug: "admin-beta", label: "Beta", icon: FlaskConical },
  { slug: "admin-communication", label: "Communication", icon: MessageSquareText },
  { slug: "admin-view-as", label: "View As", icon: Eye },
];
type ViewAsTarget = { authUserId: string; displayName: string; role: AccountRole };

type Milestone = {
  id: string;
  name: string;
  date: string;
  status: "planned" | "in_progress" | "completed";
};
type CatalogProject = {
  id?: string;
  slug: string;
  name: string;
  description: string;
  status: string;
  tone: string;
  initials: string;
  imageUrl?: string;
  accessLevel?: string;
  membershipStatus?: string;
  industry?: string;
  category?: string;
  subCategory?: string;
  industryImageUrl?: string;
  industryBriefDescription?: string;
  industryLongDescription?: string;
  categoryImageUrl?: string;
  categoryBriefDescription?: string;
  categoryLongDescription?: string;
  subCategoryImageUrl?: string;
  subCategoryBriefDescription?: string;
  subCategoryLongDescription?: string;
  milestones: Milestone[];
  partnerCount: number;
  investorCount: number;
  watchingCount: number;
  waitlistCount: number;
  userCount: number;
};
type MemberProjectContent = {
  milestones: Milestone[];
  problem_content: StoryBlock[];
  solution_content: StoryBlock[];
  competition_content: StoryBlock[];
  market_content: StoryBlock[];
  business_model_content: StoryBlock[];
};
const projects: CatalogProject[] = [];
const projectPitchSections = ["Timeline", "Problem", "Solution", "Competition", "Market", "Traction", "Team", "Business Model", "Invest"] as const;
const adminProjectPitchSections = [...projectPitchSections, "Access"] as const;
function ProjectPitchLinks({ active, onSelect, sections = projectPitchSections }: { active?: string; onSelect?: (section: string) => void; sections?: readonly string[] }) {
  return (
    <nav className="project-pitch-links structured-page-header" aria-label="Project presentation sections">
      {sections.map((label) => (
        <a
          className={active === label ? "active" : undefined}
          key={label}
          href={`#${label.toLowerCase().replaceAll(" ", "-")}`}
          onClick={
            onSelect
              ? (event) => {
                  event.preventDefault();
                  onSelect(label);
                }
              : undefined
          }
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
type ProjectRelationshipCounts = { partnerCount: number; investorCount: number; watchingCount: number; waitlistCount: number; userCount: number };
function ProjectSummaryTiles({ counts }: { counts: ProjectRelationshipCounts }) {
  return (
    <section className="prospect-summary-grid project-summary-grid" aria-label="Project relationship summary">
      {[
        ["Partners", counts.partnerCount],
        ["Investors", counts.investorCount],
        ["Watching", counts.watchingCount],
        ["Waitlist", counts.waitlistCount],
        ["Users", counts.userCount],
      ].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
    </section>
  );
}
const activeProjectAccess = new Set(["project_agreement_signed", "project_access_approved"]);
const pendingProjectAccess = new Set(["project_access_requested", "project_review_pending", "project_information_required", "project_agreement_pending"]);
const catalogProjectFromApi = (
  project: {
    id?: string;
    slug: string;
    name: string;
    description: string;
    image_url: string;
    access_level: string;
    membership_status?: string;
    industry?: string;
    category?: string;
    sub_category?: string;
    industry_image_url?: string;
    industry_brief_description?: string;
    industry_long_description?: string;
    category_image_url?: string;
    category_brief_description?: string;
    category_long_description?: string;
    subcategory_image_url?: string;
    subcategory_brief_description?: string;
    subcategory_long_description?: string;
    milestones?: Milestone[];
    partner_count?: number;
    investor_count?: number;
    watching_count?: number;
    waitlist_count?: number;
    user_count?: number;
  },
  index: number,
  isAdmin: boolean,
): CatalogProject => ({
  id: project.id,
  slug: project.slug,
  name: project.name,
  description: project.description,
  imageUrl: project.image_url,
  accessLevel: project.access_level,
  membershipStatus: project.membership_status,
  industry: project.industry?.trim() || "Uncategorized",
  category: project.category?.trim() || "",
  subCategory: project.sub_category?.trim() || "",
  industryImageUrl: project.industry_image_url?.trim() || "",
  industryBriefDescription: project.industry_brief_description?.trim() || "",
  industryLongDescription: project.industry_long_description?.trim() || "",
  categoryImageUrl: project.category_image_url?.trim() || "",
  categoryBriefDescription: project.category_brief_description?.trim() || "",
  categoryLongDescription: project.category_long_description?.trim() || "",
  subCategoryImageUrl: project.subcategory_image_url?.trim() || "",
  subCategoryBriefDescription: project.subcategory_brief_description?.trim() || "",
  subCategoryLongDescription: project.subcategory_long_description?.trim() || "",
  partnerCount: Number(project.partner_count || 0),
  investorCount: Number(project.investor_count || 0),
  watchingCount: Number(project.watching_count || 0),
  waitlistCount: Number(project.waitlist_count || 0),
  userCount: Number(project.user_count || 0),
  milestones: Array.isArray(project.milestones) ? project.milestones : [],
  status: isAdmin || activeProjectAccess.has(project.membership_status || "") ? "Full access" : pendingProjectAccess.has(project.membership_status || "") ? "Access requested" : "Preview",
  tone: ["teal", "blue", "slate"][index % 3],
  initials:
    project.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "OS",
});

function Brand({ light = true }: { light?: boolean }) {
  return (
    <a className={`brand ${light ? "brand-light" : ""}`} href="/" aria-label="Orbit Systems home">
      <span className="brand-logo-image" aria-hidden="true">
        <img className="brand-logo-base" src="/OSAI_Main-Logo.png?v=20260731" alt="" />
        <img className="brand-logo-accent" src="/OSAI_Main-Logo.png?v=20260731" alt="" />
      </span>
    </a>
  );
}

const publicNav = [
  { label: "Home", href: "/" },
  { label: "Venture", href: "/venture" },
  { label: "Innovation", href: "/innovation" },
  { label: "Consulting", href: "/consulting" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
];

function PublicHeader({ current }: { current: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    document.body.classList.toggle("public-menu-open", menuOpen);
    return () => document.body.classList.remove("public-menu-open");
  }, [menuOpen]);
  return (
    <>
      <header className="public-header">
        <div className="page-wrap site-header">
          <Brand />
          <nav id="public-navigation" className={menuOpen ? "open" : ""} aria-label="Primary navigation">
            {publicNav.map((item) => (
              <a key={item.href} className={current === item.href ? "active" : undefined} href={item.href} onClick={() => setMenuOpen(false)}>
                {item.label}
              </a>
            ))}
            <a className="nav-sign-in" href="/auth/sign-in" onClick={() => setMenuOpen(false)}>
              <LockKeyhole aria-hidden="true" />
              Client Portal
            </a>
          </nav>
          <button className="menu-button" type="button" aria-expanded={menuOpen} aria-controls="public-navigation" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close menu" : "Open menu"}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>
    </>
  );
}

function HomePage() {
  return (
    <section className="hero public-page-hero">
      <div className="hero-art" aria-hidden="true" />
      <div className="hero-content page-wrap">
        <div className="hero-copy">
          <h1>We turn ideas into market-ready businesses and products.</h1>
          <p>OSai brings strategy, product development, technology, and commercialization together—so promising ideas can move from possibility to progress.</p>
          <div className="hero-actions">
            <a className="button button-orange" href="/contact">
              Start a conversation
            </a>
            <a className="button button-outline" href="/venture">
              Explore what we do
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

const pageContent: Record<
  string,
  {
    title: string;
    titleClassName?: string;
    intro: string;
    heading: string;
    headingClassName?: string;
    body: string;
    points: string[];
    action: string;
    actionHref: string;
  }
> = {
  "/venture": {
    title: "Build the right Venture\n- with Passion",
    titleClassName: "venture-title",
    intro: "OSai Ventures works alongside founders to move promising ideas from first conviction toward a durable, market-ready business.",
    heading: "A hands-on partner for the venture journey.",
    body: "We connect strategy, product decisions, technology, and commercialization so the venture stays focused on evidence, momentum, and the next meaningful milestone.",
    points: ["Opportunity framing", "Product and market validation", "Build and launch planning", "Growth and commercialization"],
    action: "Start a venture conversation",
    actionHref: "/contact",
  },
  "/innovation": {
    title: "Turn bold ideas into practical innovation.",
    intro: "OSai Innovation helps organizations explore opportunities, test assumptions, and create solutions grounded in real customer and business needs.",
    heading: "Innovation designed to become\nreal products.",
    headingClassName: "innovation-heading",
    body: "Our programs bring strategy, design, and emerging technology into one disciplined process—from discovery through tested concepts and implementation direction.",
    points: ["Opportunity discovery", "Rapid concept development", "Customer-centered validation", "Implementation roadmaps"],
    action: "Explore an innovation program",
    actionHref: "/contact",
  },
  "/consulting": {
    title: "Provide clarity for complex business\nand technology decisions",
    titleClassName: "consulting-title",
    intro: "OSai Consulting helps leaders connect strategy, operations, product, and technology around outcomes that matter.",
    heading: "Focused expertise, connected execution.",
    body: "We work across the decisions that frequently become disconnected—market direction, operating models, product priorities, and technology roadmaps.",
    points: ["Business and market strategy", "Product and portfolio direction", "Operating-model design", "Technology planning"],
    action: "Discuss a consulting need",
    actionHref: "/contact",
  },
  "/insights": {
    title: "Live insights.\nBetter decisions.",
    titleClassName: "insights-title",
    intro: "Custom dashboards give you a current view of the information driving your business, without relying on disconnected reports or outdated spreadsheets.",
    heading: "Turn your data into direction.",
    body: "OSai creates focused, easy-to-use dashboards around the questions your business needs to answer. We connect the right information, organize it clearly, and make important changes easier to recognize.",
    points: ["Business health", "Financial performance", "Operational efficiency", "Customer and market trends"],
    action: "Build your dashboard",
    actionHref: "/contact",
  },
};

function DetailPage({ content }: { content: (typeof pageContent)[string] }) {
  return (
    <main className="public-detail">
      <section className="detail-hero">
        <div className="page-wrap">
          <h1 className={content.titleClassName}>{content.title}</h1>
          <p>{content.intro}</p>
        </div>
      </section>
      <section className="detail-body page-wrap">
        <div>
          <h2 className={content.headingClassName}>{content.heading}</h2>
          <p>{content.body}</p>
          <a className="button button-orange" href={content.actionHref}>
            {content.action}
          </a>
        </div>
        <ul>
          {content.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function ContactPage() {
  const tawkPropertyId = process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID;
  const tawkWidgetId = process.env.NEXT_PUBLIC_TAWK_WIDGET_ID;

  return (
    <main className="public-detail contact-page">
      <section className="detail-hero">
        <div className="page-wrap">
          <h1 className="contact-title">Let&apos;s move your idea<br />from Concept to market</h1>
          <p>Tell us what you’re building, where you’re stuck, or what opportunity you want to explore.</p>
        </div>
      </section>
      <section className="contact-body page-wrap">
        <div className="contact-copy">
          <h2>Start a conversation.</h2>
          <p>Share a short description of the opportunity and the kind of help you are looking for. We’ll respond with the most useful next step.</p>
        </div>
        <nav className="contact-policy-links" aria-label="Policies and terms">
          <a className="contact-policy-link" href="/terms">
            <FileText aria-hidden="true" />
            Terms of Service
          </a>
          <a className="contact-policy-link" href="/privacy">
            <FileText aria-hidden="true" />
            Privacy Policy
          </a>
          <a className="contact-policy-link" href="/customer-support-policy">
            <FileText aria-hidden="true" />
            Customer Support Policy
          </a>
        </nav>
      </section>
      {tawkPropertyId && tawkWidgetId ? (
        <>
          <Script id="tawk-to-contact-position" strategy="afterInteractive">
            {`window.Tawk_API = window.Tawk_API || {};
var contactText = document.querySelector('.contact-body p');
var contactTextBottomOffset = contactText
  ? Math.max(16, Math.round(window.innerHeight - contactText.getBoundingClientRect().bottom))
  : Math.round(window.innerHeight * 0.03);
window.Tawk_API.onLoad = function () {
  window.Tawk_API.maximize();
};
window.Tawk_API.customStyle = {
  visibility: {
    desktop: {
      position: 'br',
      xOffset: Math.round(window.innerWidth * 0.27),
      yOffset: contactTextBottomOffset
    },
    mobile: {
      position: 'br',
      xOffset: 16,
      yOffset: 16
    }
  }
};`}
          </Script>
          <Script
            id="tawk-to-contact-widget"
            src={`https://embed.tawk.to/${encodeURIComponent(tawkPropertyId)}/${encodeURIComponent(tawkWidgetId)}`}
            strategy="lazyOnload"
          />
        </>
      ) : null}
    </main>
  );
}

type LegalPolicyBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "listItem"; text: string }
  | { type: "subtitle"; text: string }
  | { type: "notice"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "table"; rows: string[][] };

type LegalPolicy = {
  slug: string;
  title: string;
  downloadHref: string;
  blocks: LegalPolicyBlock[];
};

const legalPolicies = legalPoliciesData as LegalPolicy[];
const legalPolicyBySlug = Object.fromEntries(legalPolicies.map((policy) => [policy.slug, policy])) as Record<string, LegalPolicy>;

function PolicyBlocks({ blocks }: { blocks: LegalPolicyBlock[] }) {
  const rendered: ReactNode[] = [];
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type === "listItem") {
      const items: string[] = [];
      while (index < blocks.length && blocks[index].type === "listItem") {
        const listItem = blocks[index];
        if (listItem.type !== "listItem") break;
        items.push(listItem.text);
        index += 1;
      }
      index -= 1;
      rendered.push(<ul key={`list-${index}`}>{items.map((item) => <li key={item}>{item}</li>)}</ul>);
    } else if (block.type === "heading") {
      const Heading = block.level <= 1 ? "h2" : block.level === 2 ? "h3" : "h4";
      rendered.push(<Heading key={`heading-${index}`}>{block.text}</Heading>);
    } else if (block.type === "table") {
      rendered.push(
        <div className="policy-fields" key={`table-${index}`}>
          {block.rows.map((row, rowIndex) => (
            <p key={rowIndex}>
              {row.map((cell, cellIndex) => <span key={cellIndex}>{cell}</span>)}
            </p>
          ))}
        </div>,
      );
    } else {
      rendered.push(<p className={`policy-${block.type}`} key={`${block.type}-${index}`}>{block.text}</p>);
    }
  }
  return rendered;
}

function PolicyDownloadPage({ policy }: { policy: LegalPolicy }) {
  const firstTableIndex = policy.blocks.findIndex((block) => block.type === "table");
  const visibleBlocks = policy.blocks.filter((block, index) => {
    if (policy.slug === "/terms") return index !== firstTableIndex;
    if (policy.slug === "/privacy") return index !== firstTableIndex;
    if (policy.slug === "/customer-support-policy") {
      return block.type !== "subtitle"
        && index !== firstTableIndex
        && !(block.type === "paragraph" && block.text.startsWith("PUBLISHING NOTE"));
    }
    return true;
  });
  return (
    <main className="public-detail terms-page">
      <section className="policy-content page-wrap">
        <article className="policy-document" aria-label={policy.title}>
          <h1>{policy.title}</h1>
          <a className="button button-orange terms-download" href={policy.downloadHref} download>
            <FileText aria-hidden="true" />
            Download {policy.title}
          </a>
          <PolicyBlocks blocks={visibleBlocks} />
        </article>
      </section>
    </main>
  );
}

function PublicSite() {
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  const content = pageContent[path];
  const legalPolicy = legalPolicyBySlug[path];
  return (
    <div className={`public-site${legalPolicy ? " policy-site" : ""}`}>
      <PublicHeader current={path} />
      {path === "/" ? (
        <HomePage />
      ) : path === "/contact" ? (
        <ContactPage />
      ) : legalPolicy ? (
        <PolicyDownloadPage policy={legalPolicy} />
      ) : content ? (
        <DetailPage content={content} />
      ) : (
        <HomePage />
      )}
    </div>
  );
}

function Status({ children, tone = "teal" }: { children: ReactNode; tone?: string }) {
  return <span className={`status status-${tone}`}>{children}</span>;
}
function SectionHead({ title, action, to }: { title: string; action?: string; to?: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {action && (
        <a href={to}>
          {action}
          <ChevronRight size={18} />
        </a>
      )}
    </div>
  );
}

type DashboardProject = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  user_goal: number;
  user_actual: number;
  cost_budget: number;
  cost_actual: number;
  adoption_rate: number;
  forecast_penetration: number;
  billable_hours: number;
  milestones: Milestone[];
  tasks: Array<{ name: string; dueDate: string; status: "to_do" | "in_progress" | "completed" }>;
  membership_status?: string;
};
type DashboardProjectPreview = Pick<DashboardProject, "id" | "slug" | "name" | "description" | "image_url" | "membership_status">;
type DashboardData = {
  currentProjects: DashboardProject[];
  availableProjects: DashboardProjectPreview[];
  pendingProjects: DashboardProjectPreview[];
  generatedAt: string;
};
const emptyDashboardData: DashboardData = { currentProjects: [], availableProjects: [], pendingProjects: [], generatedAt: "" };
type DashboardSection = "sales" | "portfolio" | "timeline" | "marketing" | "potential" | "discovery";
const dashboardSections: Array<{ id: DashboardSection; label: string }> = [
  { id: "sales", label: "Sales" },
  { id: "portfolio", label: "Portfolio" },
  { id: "timeline", label: "Timeline" },
  { id: "marketing", label: "Marketing" },
  { id: "potential", label: "Potential" },
  { id: "discovery", label: "Discovery" },
];
const dashboardSectionsByRole: Record<AccountRole, DashboardSection[]> = {
  admin: dashboardSections.map(({ id }) => id),
  client: ["portfolio", "timeline", "potential", "discovery"],
  member: ["portfolio", "timeline", "discovery"],
};
const dashboardSectionCopy: Record<DashboardSection, { title: string }> = {
  sales: { title: "Sales" },
  portfolio: { title: "Portfolio" },
  timeline: { title: "Timeline" },
  marketing: { title: "Marketing" },
  potential: { title: "Potential" },
  discovery: { title: "Discovery" },
};

type DashboardVisualSpec = {
  label: string;
  value: number;
  display: string;
  values: number[];
  max: number;
};
type DashboardVisualKind = "ring" | "columns" | "line" | "meter" | "dots" | "stack" | "funnel" | "timeline" | "heatmap" | "scatter" | "bars" | "steps";

function DashboardVisualGrid({ section, data }: { section: DashboardSection; data: DashboardData }) {
  const projects = data.currentProjects;
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const average = (values: number[]) => values.length ? sum(values) / values.length : 0;
  const milestones = projects.flatMap((project) => project.milestones || []);
  const tasks = projects.flatMap((project) => project.tasks || []);
  const generatedAt = data.generatedAt ? new Date(data.generatedAt).getTime() : 0;
  const overdue = tasks.filter((task) => task.status !== "completed" && task.dueDate && generatedAt > 0 && new Date(`${task.dueDate}T23:59:59`).getTime() < generatedAt).length;
  const budget = sum(projects.map((project) => project.cost_budget));
  const actual = sum(projects.map((project) => project.cost_actual));
  const hours = sum(projects.map((project) => project.billable_hours));
  const goals = sum(projects.map((project) => project.user_goal));
  const users = sum(projects.map((project) => project.user_actual));
  const adoption = projects.map((project) => project.adoption_rate).filter((value) => value > 0);
  const forecast = projects.map((project) => project.forecast_penetration).filter((value) => value > 0);
  const milestoneStatus = (status: Milestone["status"]) => milestones.filter((milestone) => milestone.status === status).length;
  const taskStatus = (status: DashboardProject["tasks"][number]["status"]) => tasks.filter((task) => task.status === status).length;
  const currency = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: value >= 1000000 ? "compact" : "standard", maximumFractionDigits: 0 }).format(value);
  const count = (label: string, value: number, values: number[] = [value], max = Math.max(1, value)): DashboardVisualSpec => ({ label, value, display: value.toLocaleString(), values, max });
  const percent = (label: string, value: number, values: number[] = [value]): DashboardVisualSpec => ({ label, value, display: `${Math.round(value)}%`, values, max: 100 });
  const money = (label: string, value: number, values: number[] = [value], max = Math.max(1, budget)): DashboardVisualSpec => ({ label, value, display: currency(value), values, max });
  const specs: Record<DashboardSection, DashboardVisualSpec[]> = {
    sales: [
      percent("Forecast penetration", average(forecast), forecast),
      percent("Highest forecast", forecast.length ? Math.max(...forecast) : 0, forecast),
      count("Forecast-ready projects", forecast.length, forecast),
      percent("Adoption signal", average(adoption), adoption),
      count("Approved users", users, projects.map((project) => project.user_actual)),
      count("User goal", goals, projects.map((project) => project.user_goal)),
      money("Portfolio budget", budget, projects.map((project) => project.cost_budget)),
      count("Active projects", projects.length, projects.map(() => 1)),
    ],
    portfolio: [
      count("Active projects", projects.length, projects.map(() => 1)),
      money("Budget", budget, projects.map((project) => project.cost_budget)),
      money("Actual cost", actual, projects.map((project) => project.cost_actual)),
      count("Billable hours", hours, projects.map((project) => project.billable_hours)),
      count("Approved users", users, projects.map((project) => project.user_actual)),
      count("User goal", goals, projects.map((project) => project.user_goal)),
      percent("Average adoption", average(adoption), adoption),
      percent("Average forecast", average(forecast), forecast),
    ],
    timeline: [
      count("Milestones", milestones.length, projects.map((project) => (project.milestones || []).length)),
      count("Completed milestones", milestoneStatus("completed"), [milestoneStatus("completed"), milestoneStatus("in_progress"), milestoneStatus("planned")], Math.max(1, milestones.length)),
      count("Milestones in progress", milestoneStatus("in_progress"), [milestoneStatus("completed"), milestoneStatus("in_progress"), milestoneStatus("planned")], Math.max(1, milestones.length)),
      count("Planned milestones", milestoneStatus("planned"), [milestoneStatus("completed"), milestoneStatus("in_progress"), milestoneStatus("planned")], Math.max(1, milestones.length)),
      count("Tasks", tasks.length, projects.map((project) => (project.tasks || []).length)),
      count("Completed tasks", taskStatus("completed"), [taskStatus("completed"), taskStatus("in_progress"), taskStatus("to_do")], Math.max(1, tasks.length)),
      count("Tasks in progress", taskStatus("in_progress"), [taskStatus("completed"), taskStatus("in_progress"), taskStatus("to_do")], Math.max(1, tasks.length)),
      count("Overdue", overdue, [overdue, Math.max(0, tasks.length - overdue)], Math.max(1, tasks.length)),
    ],
    marketing: [
      percent("Average adoption", average(adoption), adoption),
      percent("Highest adoption", adoption.length ? Math.max(...adoption) : 0, adoption),
      count("Measured projects", adoption.length, adoption),
      percent("Forecast penetration", average(forecast), forecast),
      count("Approved users", users, projects.map((project) => project.user_actual)),
      count("User goal", goals, projects.map((project) => project.user_goal)),
      percent("Goal attainment", goals ? (users / goals) * 100 : 0, projects.map((project) => project.user_goal ? (project.user_actual / project.user_goal) * 100 : 0)),
      count("Active projects", projects.length, projects.map(() => 1)),
    ],
    potential: [
      count("User goal", goals, projects.map((project) => project.user_goal)),
      count("Approved users", users, projects.map((project) => project.user_actual)),
      count("User opportunity", Math.max(0, goals - users), projects.map((project) => Math.max(0, project.user_goal - project.user_actual))),
      percent("Average forecast", average(forecast), forecast),
      percent("Highest forecast", forecast.length ? Math.max(...forecast) : 0, forecast),
      money("Budget remaining", Math.max(0, budget - actual), projects.map((project) => Math.max(0, project.cost_budget - project.cost_actual))),
      count("Available projects", data.availableProjects.length, data.availableProjects.map(() => 1)),
      count("Pending projects", data.pendingProjects.length, data.pendingProjects.map(() => 1)),
    ],
    discovery: [
      count("Current projects", projects.length, projects.map(() => 1)),
      count("Available projects", data.availableProjects.length, data.availableProjects.map(() => 1)),
      count("Pending access", data.pendingProjects.length, data.pendingProjects.map(() => 1)),
      count("Project profiles", projects.filter((project) => project.description.trim()).length, projects.map((project) => project.description.trim() ? 1 : 0)),
      count("Milestones", milestones.length, projects.map((project) => (project.milestones || []).length)),
      count("Tasks", tasks.length, projects.map((project) => (project.tasks || []).length)),
      percent("Task completion", tasks.length ? (taskStatus("completed") / tasks.length) * 100 : 0, projects.map((project) => project.tasks?.length ? (project.tasks.filter((task) => task.status === "completed").length / project.tasks.length) * 100 : 0)),
      percent("Access coverage", projects.length + data.availableProjects.length + data.pendingProjects.length ? (projects.length / (projects.length + data.availableProjects.length + data.pendingProjects.length)) * 100 : 0, [projects.length, data.availableProjects.length, data.pendingProjects.length]),
    ],
  };
  const kinds: Record<DashboardSection, DashboardVisualKind[]> = {
    sales: ["funnel", "steps", "bars", "line", "ring", "meter", "columns", "dots"],
    portfolio: ["stack", "columns", "bars", "line", "dots", "meter", "ring", "scatter"],
    timeline: ["timeline", "steps", "bars", "columns", "dots", "line", "meter", "heatmap"],
    marketing: ["ring", "columns", "scatter", "line", "dots", "stack", "meter", "heatmap"],
    potential: ["meter", "dots", "steps", "scatter", "ring", "bars", "columns", "funnel"],
    discovery: ["heatmap", "dots", "funnel", "scatter", "timeline", "bars", "ring", "stack"],
  };
  const visualValues = (spec: DashboardVisualSpec) => spec.values.length ? spec.values.slice(0, 8) : [0];
  return (
    <section className={`dashboard-visual-grid dashboard-visual-grid-${section}`} aria-label={`${dashboardSectionCopy[section].title} visuals`}>
      {specs[section].map((spec, index) => {
        const values = visualValues(spec);
        const peak = Math.max(1, spec.max, ...values);
        const ratio = Math.max(0, Math.min(100, (spec.value / Math.max(1, spec.max)) * 100));
        const points = values.map((value, pointIndex) => `${values.length === 1 ? 50 : (pointIndex / (values.length - 1)) * 100},${94 - (Math.max(0, value) / peak) * 82}`).join(" ");
        const kind = kinds[section][index];
        return (
          <figure className={`dashboard-visual dashboard-visual-${kind}`} key={spec.label} aria-label={`${spec.label}: ${spec.display}`}>
            <figcaption><span>{spec.label}</span><strong>{spec.display}</strong></figcaption>
            {kind === "ring" && <div className="visual-ring" style={{ "--visual-progress": `${ratio}%` } as CSSProperties}><i /></div>}
            {kind === "columns" && <div className="visual-columns">{values.map((value, valueIndex) => <i key={`${value}-${valueIndex}`} style={{ height: `${Math.max(4, (Math.max(0, value) / peak) * 100)}%` }} />)}</div>}
            {kind === "line" && <svg className="visual-line" viewBox="0 0 100 100" role="img" aria-label={`${spec.label} trend`}><path d="M0 94H100" /><polyline points={points || "0,94 100,94"} /></svg>}
            {kind === "meter" && <div className="visual-meter"><i><em style={{ width: `${ratio}%` }} /></i><b>{Math.round(ratio)}%</b></div>}
            {kind === "dots" && <div className="visual-dots">{Array.from({ length: 20 }, (_, dot) => <i className={dot < Math.round(ratio / 5) ? "active" : ""} key={dot} />)}</div>}
            {kind === "stack" && <div className="visual-stack">{values.map((value, valueIndex) => <i key={`${value}-${valueIndex}`} style={{ flexGrow: Math.max(1, value) }} />)}</div>}
            {kind === "funnel" && <div className="visual-funnel">{[100, 78, 56, 36].map((width, stage) => <i key={width} style={{ width: `${Math.max(12, width * (ratio ? Math.max(.28, ratio / 100) : .28))}%` }}><em>{stage + 1}</em></i>)}</div>}
            {kind === "timeline" && <div className="visual-timeline"><span>{Array.from({ length: Math.max(4, Math.min(7, values.length || 4)) }, (_, step) => <i className={step < Math.max(1, Math.round(ratio / 20)) ? "active" : ""} key={step} />)}</span></div>}
            {kind === "heatmap" && <div className="visual-heatmap">{Array.from({ length: 28 }, (_, cell) => { const value = values[cell % values.length] || 0; return <i key={cell} style={{ opacity: .18 + (Math.max(0, value) / peak) * .82 }} />; })}</div>}
            {kind === "scatter" && <svg className="visual-scatter" viewBox="0 0 100 100" role="img" aria-label={`${spec.label} distribution`}>{values.map((value, valueIndex) => <circle key={`${value}-${valueIndex}`} cx={12 + ((valueIndex * 23) % 76)} cy={88 - (Math.max(0, value) / peak) * 72} r={4 + (valueIndex % 3)} />)}</svg>}
            {kind === "bars" && <div className="visual-horizontal-bars">{values.slice(0, 6).map((value, valueIndex) => <i key={`${value}-${valueIndex}`}><em style={{ width: `${Math.max(3, (Math.max(0, value) / peak) * 100)}%` }} /></i>)}</div>}
            {kind === "steps" && <div className="visual-steps">{[20, 40, 60, 80, 100].map((step) => <i className={step <= ratio ? "active" : ""} key={step} style={{ width: `${step}%` }} />)}</div>}
          </figure>
        );
      })}
    </section>
  );
}

function ProjectSnapshot({ project, available = false }: { project: DashboardProjectPreview; available?: boolean }) {
  const initials = project.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "OS";
  return (
    <a className="snapshot-tile" href={`/member/projects/${project.slug}`}>
      <span className="snapshot-mark teal">{initials}</span>
      <span className="snapshot-copy">
        <small>{available ? "Available to you" : "Current project"}</small>
        <strong>{project.name}</strong>
        <span>{project.description}</span>
      </span>
      <span className="snapshot-foot">
        <Status tone="teal">{available ? "Preview" : "Full access"}</Status>
        <ChevronRight />
      </span>
    </a>
  );
}

function Dashboard({ role }: { role: AccountRole }) {
  const [data, setData] = useState<DashboardData>(emptyDashboardData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const visibleSections = dashboardSections.filter(({ id }) => dashboardSectionsByRole[role].includes(id));
  const [activeSection, setActiveSection] = useState<DashboardSection>(visibleSections[0]?.id || "portfolio");
  useEffect(() => {
    setActiveSection(dashboardSectionsByRole[role][0] || "portfolio");
  }, [role]);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/dashboard", { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Could not load dashboard data.");
        return result as DashboardData;
      })
      .then(setData)
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught instanceof Error ? caught.message : "Could not load dashboard data.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  const currentProjects = data.currentProjects;
  const availableProjects = data.availableProjects;
  const totalBudget = currentProjects.reduce((total, project) => total + project.cost_budget, 0);
  const totalActual = currentProjects.reduce((total, project) => total + project.cost_actual, 0);
  const totalBillableHours = currentProjects.reduce((total, project) => total + project.billable_hours, 0);
  const budgetProgress = totalBudget > 0 ? Math.min(100, (totalActual / totalBudget) * 100) : 0;
  const milestoneCounts = currentProjects.flatMap((project) => project.milestones || []).reduce(
    (counts, milestone) => ({ ...counts, [milestone.status]: counts[milestone.status] + 1 }),
    { planned: 0, in_progress: 0, completed: 0 },
  );
  const milestoneTotal = milestoneCounts.planned + milestoneCounts.in_progress + milestoneCounts.completed;
  const completedShare = milestoneTotal ? (milestoneCounts.completed / milestoneTotal) * 100 : 0;
  const inProgressShare = milestoneTotal ? (milestoneCounts.in_progress / milestoneTotal) * 100 : 0;
  const milestoneGradient = milestoneTotal ? `conic-gradient(#159da5 0 ${completedShare}%, #3979a5 ${completedShare}% ${completedShare + inProgressShare}%, #dce4e8 ${completedShare + inProgressShare}% 100%)` : "#eef2f4";
  const adoptionProjects = currentProjects.filter((project) => project.adoption_rate > 0);
  const goalProjects = currentProjects.filter((project) => project.user_goal > 0);
  const urgentItems = currentProjects.flatMap((project) => (project.tasks || [])
    .filter((task) => task.status !== "completed" && task.dueDate && new Date(`${task.dueDate}T23:59:59`).getTime() < Date.now())
    .map((task) => ({ title: task.name, detail: `${project.name} · Due ${new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(`${task.dueDate}T12:00:00`))}`, href: `/member/projects/${project.slug}` })));
  const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
  return (
    <>
      <PageHead
        title="Dashboard"
        intro=""
        bar={(
          <nav className="dashboard-page-header" aria-label="Dashboard visual groups">
            {visibleSections.map((section, index) => (
              <span key={section.id}>
                {index > 0 ? <i aria-hidden="true">/</i> : null}
                <button
                  className={activeSection === section.id ? "active" : undefined}
                  type="button"
                  aria-pressed={activeSection === section.id}
                  onClick={() => setActiveSection(section.id)}
                >
                  {section.label}
                </button>
              </span>
            ))}
          </nav>
        )}
      />
      <DashboardVisualGrid section={activeSection} data={data} />
      {error ? <p className="dashboard-data-message error" role="alert">{error}</p> : null}
      {loading ? <p className="dashboard-data-message" role="status">Loading your project data…</p> : null}
      <div className="modular-dashboard">
        {(["portfolio", "timeline", "marketing", "potential"] as DashboardSection[]).includes(activeSection) ? <section className="dashboard-module analytics-module" aria-label={`${dashboardSectionCopy[activeSection].title} analytics`}>
          <div className="analytics-grid">
            {activeSection === "portfolio" ? <article className="analytic analytic-line dashboard-analytic-wide">
              <header>
                <h2>Cost vs budget</h2>
                <strong>{totalBudget > 0 ? money(totalActual) : "Not entered"}</strong>
                <span>{totalBudget > 0 ? `${money(totalBudget)} budget` : "Add in project Analytics"}</span>
              </header>
              <div className="dashboard-progress-visual" role="img" aria-label={totalBudget > 0 ? `${money(totalActual)} spent of ${money(totalBudget)} budget` : "Cost and budget have not been entered"}>
                <i><em style={{ width: `${budgetProgress}%` }} /></i>
                <div><span>Actual</span><b>{totalBudget > 0 ? `${Math.round(budgetProgress)}%` : "—"}</b></div>
              </div>
              <p className="dashboard-billable-hours"><span>Billable hours</span><strong>{totalBillableHours > 0 ? totalBillableHours.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "Not entered"}</strong></p>
            </article> : null}

            {activeSection === "marketing" ? <article className="analytic analytic-bars dashboard-analytic-wide">
              <header>
                <h2>Adoption by project</h2>
                <strong>{adoptionProjects.length ? `${Math.round(adoptionProjects.reduce((sum, project) => sum + project.adoption_rate, 0) / adoptionProjects.length)}%` : "Not entered"}</strong>
                <span>{adoptionProjects.length ? "Average entered rate" : "Add in project Analytics"}</span>
              </header>
              <div className={`vertical-bars${adoptionProjects.length ? "" : " dashboard-chart-empty"}`} role="img" aria-label={adoptionProjects.length ? adoptionProjects.map((project) => `${project.name}: ${project.adoption_rate}%`).join(", ") : "No adoption rates entered"}>
                {adoptionProjects.slice(0, 5).map((project) => <span key={project.id}><i style={{ height: `${Math.max(4, project.adoption_rate)}%` }} /><small>{project.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 3).toUpperCase()}</small><b>{project.adoption_rate}%</b></span>)}
                {!adoptionProjects.length ? <p>No adoption data</p> : null}
              </div>
            </article> : null}

            {activeSection === "timeline" ? <article className="analytic analytic-donut dashboard-analytic-wide">
              <header>
                <h2>Milestone status</h2>
                <strong>{milestoneTotal || "Not entered"}</strong>
                <span>{milestoneTotal ? "Across current projects" : "Add project milestones"}</span>
              </header>
              <div className="donut-wrap">
                <div className="donut-chart" style={{ background: milestoneGradient }} role="img" aria-label={milestoneTotal ? `${milestoneCounts.completed} completed, ${milestoneCounts.in_progress} in progress, ${milestoneCounts.planned} planned milestones` : "No milestones entered"}>
                  <span>
                    <strong>{milestoneTotal}</strong>
                    <small>Milestones</small>
                  </span>
                </div>
                <ul>
                  <li><i className="teal" />Completed <b>{milestoneCounts.completed}</b></li>
                  <li><i className="blue" />In progress <b>{milestoneCounts.in_progress}</b></li>
                  <li><i className="slate" />Planned <b>{milestoneCounts.planned}</b></li>
                </ul>
              </div>
            </article> : null}

            {activeSection === "potential" ? <article className="analytic analytic-allocation">
              <header>
                <h2>User-goal progress</h2>
                <strong>{goalProjects.length ? `${goalProjects.reduce((sum, project) => sum + project.user_actual, 0)} / ${goalProjects.reduce((sum, project) => sum + project.user_goal, 0)}` : "Not entered"}</strong>
                <span>{goalProjects.length ? "Approved users vs goals" : "Add a user goal"}</span>
              </header>
              <div className={`allocation-list${goalProjects.length ? "" : " dashboard-chart-empty"}`}>
                {goalProjects.slice(0, 6).map((project) => <span key={project.id}><small>{project.name}</small><b>{project.user_actual} / {project.user_goal}</b><i><em style={{ width: `${Math.min(100, (project.user_actual / project.user_goal) * 100)}%` }} /></i></span>)}
                {!goalProjects.length ? <p>No user goals entered</p> : null}
              </div>
            </article> : null}
          </div>
          <p className="forecast-note">Values are limited to projects you can access and reflect the latest administrator-entered or membership-derived data.</p>
        </section> : null}

        {activeSection === "timeline" && urgentItems.length > 0 && (
          <section className="dashboard-module action-module urgent-module">
            <SectionHead title="Urgent" />
            {urgentItems.map((item) => (
              <a href={item.href} key={item.title}>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </span>
                <ChevronRight />
              </a>
            ))}
          </section>
        )}

        {activeSection === "portfolio" ? <section className="dashboard-module invitation-module" aria-labelledby="invitations-title">
          <div className="module-heading compact">
            <span className="module-icon orange">
              <Mail />
            </span>
            <div>
              <h2 id="invitations-title">Invitations</h2>
              <p>Opportunities waiting for your response.</p>
            </div>
          </div>
          <p className="dashboard-empty-row">No active invitations.</p>
        </section> : null}

        {activeSection === "portfolio" && data.pendingProjects.length > 0 && (
          <section className="dashboard-module action-module pending-module">
            <div className="module-heading compact">
              <span className="module-icon blue">
                <Hourglass />
              </span>
              <div>
                <h2>Pending</h2>
                <p>Items currently awaiting completion or approval.</p>
              </div>
            </div>
            {data.pendingProjects.map((project) => (
              <a href={`/member/projects/${project.slug}`} key={project.id}>
                <span>
                  <strong>{project.name}</strong>
                  <small>Project access is awaiting completion or approval.</small>
                </span>
                <ChevronRight />
              </a>
            ))}
          </section>
        )}

        {activeSection === "portfolio" ? <section className="dashboard-module projects-module">
          <SectionHead title="Current Projects" action="View all projects" to="/member/projects" />
          <div className="snapshot-grid">
            {currentProjects.map((project) => (
              <ProjectSnapshot project={project} key={project.id} />
            ))}
            {!currentProjects.length && !loading ? <p className="dashboard-empty-row">No current projects.</p> : null}
          </div>
        </section> : null}
        {activeSection === "portfolio" ? <section className="dashboard-module projects-module">
          <SectionHead title="Available Projects" action="Explore projects" to="/member/projects" />
          <div className="snapshot-grid">
            {availableProjects.map((project) => (
              <ProjectSnapshot project={project} available key={project.id} />
            ))}
            {!availableProjects.length && !loading ? <p className="dashboard-empty-row">No additional projects are currently available.</p> : null}
          </div>
        </section> : null}
      </div>
    </>
  );
}

function UserPostingEditor({ onBack, contributorName }: { onBack: () => void; contributorName: string }) {
  type PostingRecord = {
    id: string; section: string; title: string; summary: string; body: string; contributorName: string;
    topics: string[]; citations: { label: string; url: string }[]; distribution: { channels: string[]; audience: string };
    submissionStatus: "local_draft" | "submitting" | "submitted" | "failed"; submissionAttempts: number;
    lastSubmissionError?: string | null; nextRetryAt?: string | null; updatedAt: string;
  };
  const [postId, setPostId] = useState("");
  const [section, setSection] = useState("OSai Briefing");
  const [headline, setHeadline] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [contributor, setContributor] = useState(contributorName);
  const [tags, setTags] = useState("");
  const [citations, setCitations] = useState("");
  const [audience, setAudience] = useState("public");
  const [submissionStatus, setSubmissionStatus] = useState<PostingRecord["submissionStatus"]>("local_draft");
  const [status, setStatus] = useState("Loading your latest local draft…");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const postingPayload = () => ({
    section, title: headline, summary, body, contributorName: contributor,
    topics: tags.split(",").map(tag => tag.trim()).filter(Boolean),
    citations: citations.split("\n").map(line => line.trim()).filter(Boolean).map(line => {
      const [label, ...urlParts] = line.split("|");
      return { label: label.trim(), url: urlParts.join("|").trim() };
    }),
    distribution: { channels: ["onn"], audience },
  });
  const applyPost = useCallback((post: PostingRecord) => {
    setPostId(post.id); setSection(post.section); setHeadline(post.title); setSummary(post.summary); setBody(post.body);
    setContributor(post.contributorName); setTags(post.topics.join(", "));
    setCitations(post.citations.map(citation => `${citation.label} | ${citation.url}`).join("\n"));
    setAudience(post.distribution.audience); setSubmissionStatus(post.submissionStatus);
    if (post.submissionStatus === "submitted") setStatus("Submitted to ONN");
    else if (post.submissionStatus === "failed") setStatus(`Saved locally · ONN submission failed${post.submissionAttempts ? ` (attempt ${post.submissionAttempts})` : ""}`);
    else setStatus(`Saved locally · ${new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(post.updatedAt))}`);
  }, []);
  useEffect(() => { if (!contributor.trim() && contributorName.trim()) setContributor(contributorName); }, [contributor, contributorName]);
  useEffect(() => {
    let active = true;
    memberRequest("/api/posts").then(data => {
      if (!active) return;
      const latest = (data.posts as PostingRecord[])[0];
      if (latest && latest.submissionStatus !== "submitted") applyPost(latest);
      else setStatus("Not yet saved · local OSai draft");
    }).catch(loadError => active && setStatus(loadError instanceof Error ? loadError.message : "Could not load drafts."));
    return () => { active = false; };
  }, [applyPost]);
  const saveDraft = async () => {
    setBusy(true); setError("");
    try {
      const data = await memberRequest(postId ? `/api/posts/${postId}` : "/api/posts", { method: postId ? "PATCH" : "POST", body: JSON.stringify(postingPayload()) });
      applyPost(data.post as PostingRecord);
      return data.post as PostingRecord;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this draft.");
      return null;
    } finally { setBusy(false); }
  };
  const submitPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const saved = await saveDraft();
      if (!saved) return;
      const id = saved.id;
      setStatus("Saved locally · submitting to ONN…");
      const data = await memberRequest(`/api/posts/${id}/submit`, { method: "POST" });
      applyPost(data.post as PostingRecord);
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "ONN submission failed.";
      setSubmissionStatus("failed"); setStatus("Saved locally · not submitted to ONN"); setError(`${message} Your OSai draft is safe; you can retry.`);
    } finally { setBusy(false); }
  };
  return (
    <section className="posting-editor" aria-label="User Posting Editor">
      <div className="member-page-freeze posting-editor-freeze">
        <div className="posting-editor-title">
          <h1>User Posting Editor</h1>
        </div>
        <header className="posting-editor-header">
          <button type="button" onClick={onBack}><ArrowLeft /> Back to The Pulse</button>
          <div>
            <span>{status}</span>
            <button type="button" onClick={() => void saveDraft()} disabled={busy || submissionStatus === "submitted"}>Save Draft</button>
            <button type="submit" form="pulse-post-form" disabled={busy || submissionStatus === "submitted"}>{submissionStatus === "failed" ? "Retry ONN" : submissionStatus === "submitted" ? "Submitted" : "Submit to ONN"}</button>
          </div>
        </header>
      </div>
      {error ? <p className="posting-editor-error" role="alert">{error}</p> : null}
      <div className="posting-editor-layout">
        <form id="pulse-post-form" className="posting-editor-form" onSubmit={submitPost}>
          <label>
            Section
            <select value={section} onChange={(event) => setSection(event.target.value)}>
              <option>OSai Briefing</option>
              <option>Portfolio Notes</option>
              <option>Inside OSai</option>
              <option>From the Lab</option>
            </select>
          </label>
          <label>
            Contributor
            <input value={contributor} onChange={(event) => setContributor(event.target.value)} placeholder="Contributor or editorial desk" maxLength={100} required />
          </label>
          <label>
            Headline
            <input value={headline} onChange={(event) => setHeadline(event.target.value)} placeholder="Write a clear, specific headline" maxLength={100} required />
            <span>{headline.length}/100</span>
          </label>
          <label>
            Summary
            <textarea className="posting-summary" value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Summarize the story in one or two sentences" maxLength={220} required />
            <span>{summary.length}/220</span>
          </label>
          <label>
            Story
            <textarea className="posting-body" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write the story here…" required />
          </label>
          <label>
            Topics
            <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Separate tags with commas" />
          </label>
          <label>
            Citations
            <textarea className="posting-citations" value={citations} onChange={(event) => setCitations(event.target.value)} placeholder={"Source name | https://example.com/source\nOne citation per line"} />
          </label>
          <fieldset className="posting-distribution">
            <legend>Distribution settings</legend>
            <label><input type="checkbox" checked readOnly /> OSai News Network</label>
            <label>Audience<select value={audience} onChange={(event) => setAudience(event.target.value)}><option value="public">Public</option><option value="members">OSai members</option></select></label>
          </fieldset>
        </form>
        <aside className="posting-preview" aria-label="Post preview">
          <header><span>Live preview</span><strong>OSai News Network</strong></header>
          <div className="posting-preview-art" aria-hidden="true"><span>OS</span><i /></div>
          <div className="posting-preview-copy">
            <span>{section}</span>
            <h2>{headline.trim() || "Your headline will appear here"}</h2>
            <p>{summary.trim() || "Your story summary will appear here as you write."}</p>
            <small>{contributor.trim() || "Contributor"} · OSai local preview</small>
            {body.trim() ? <div>{body}</div> : null}
            {tags.trim() ? <ul>{tags.split(",").map((tag) => tag.trim()).filter(Boolean).map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
          </div>
        </aside>
      </div>
    </section>
  );
}

function PulsePage({ onCreatePost }: { onCreatePost: () => void }) {
  const pulsePosts = [
    {
      id: "pulse-welcome",
      category: "OSai Briefing",
      title: "Welcome to Today’s Pulse",
      summary: "A sample front page for sharing portfolio notes, project updates, and useful signals from across the OSai network.",
      author: "OSai Editorial",
      published: "8:30 AM",
      readTime: "3 min read",
      tone: "teal",
    },
    {
      id: "portfolio-notes",
      category: "Portfolio Notes",
      title: "What we are learning across the portfolio",
      summary: "A mock roundup showing how The Pulse can connect observations from projects without exposing protected details.",
      author: "Portfolio Desk",
      published: "7:45 AM",
      readTime: "4 min read",
      tone: "navy",
    },
    {
      id: "work-hub",
      category: "Inside OSai",
      title: "A clearer path through project access",
      summary: "Sample coverage of the member experience, from discovering a project to understanding its access requirements.",
      author: "Member Experience",
      published: "Yesterday",
      readTime: "2 min read",
      tone: "orange",
    },
    {
      id: "feedback-loop",
      category: "From the Lab",
      title: "Keeping every insight connected to its source",
      summary: "A demonstration story about traceable feedback, human review, and learning across independently deployed products.",
      author: "Research Desk",
      published: "Yesterday",
      readTime: "5 min read",
      tone: "blue",
    },
  ];
  const today = new Date();
  const editionYear = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    timeZone: "America/New_York",
  }).format(today);
  const editionMonth = new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "America/New_York",
  })
    .format(today)
    .toUpperCase();
  const editionMonthNumber = new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    timeZone: "America/New_York",
  }).format(today);
  const editionDay = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    timeZone: "America/New_York",
  }).format(today);
  const [leadPost, ...latestPosts] = pulsePosts;
  return (
    <>
      <PageHead
        title="Today’s Pulse"
        intro=""
        bar={(
          <div className="pulse-edition-bar">
            <time dateTime={`${editionYear}-${editionMonthNumber}-${editionDay}`}>
              {editionYear} Edition: {editionMonth} {editionDay}
            </time>
            <span>OSai News Network</span>
          </div>
        )}
      />
      <div className="pulse-toolbar">
        <p>Sample content for layout review</p>
        <button className="pulse-create-post" type="button" onClick={onCreatePost}>Create Post</button>
      </div>
      <section className="pulse-feed" aria-label="Mock news feed">
        <article className={`pulse-lead pulse-tone-${leadPost.tone}`}>
          <div className="pulse-story-art" aria-hidden="true">
            <span>OS</span>
            <i />
          </div>
          <div className="pulse-lead-copy">
            <span className="pulse-category">{leadPost.category}</span>
            <h2>{leadPost.title}</h2>
            <p>{leadPost.summary}</p>
            <div className="pulse-byline">
              <strong>{leadPost.author}</strong>
              <span>{leadPost.published}</span>
              <span>{leadPost.readTime}</span>
            </div>
            <button type="button" aria-label={`Read ${leadPost.title}`}>Read story <ArrowRight /></button>
          </div>
        </article>
        <aside className="pulse-latest" aria-label="Latest sample stories">
          <header>
            <h2>Latest</h2>
            <span>{latestPosts.length} stories</span>
          </header>
          <div>
            {latestPosts.map((post, index) => (
              <article key={post.id}>
                <span className={`pulse-story-number pulse-tone-${post.tone}`}>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <span className="pulse-category">{post.category}</span>
                  <h3>{post.title}</h3>
                  <p>{post.summary}</p>
                  <div className="pulse-byline"><span>{post.published}</span><span>{post.readTime}</span></div>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </section>
    </>
  );
}

const memberPitchSubtitles: Record<string, string> = {
  Problem: "The problem this project is working to solve.",
  Solution: "How the project addresses the identified problem.",
  Competition: "The competitive landscape and the project’s differentiation.",
  Market: "The audience, market, and opportunity for this project.",
  Traction: "Signals of project progress and adoption.",
  Team: "The people building and supporting this project.",
  "Business Model": "How the project creates, delivers, and captures value.",
  Invest: "Investment information for approved participants.",
};

function MemberLimitedProjectDetail({ project, onBack, onProjectChange }: { project: CatalogProject; onBack: () => void; onProjectChange: (project: CatalogProject) => void }) {
  const [activeSection, setActiveSection] = useState("Timeline");
  const [requesting, setRequesting] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [projectContent, setProjectContent] = useState<MemberProjectContent | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentMessage, setContentMessage] = useState("");
  const membershipStatus = project.membershipStatus || "";
  const hasAccess = activeProjectAccess.has(membershipStatus);
  const requestPending = pendingProjectAccess.has(membershipStatus);
  useEffect(() => {
    if (!hasAccess || !project.id) {
      setProjectContent(null);
      setContentMessage("");
      return;
    }
    const controller = new AbortController();
    setContentLoading(true);
    setContentMessage("");
    void fetch(`/api/projects/${project.id}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Could not load this project.");
        return data.project as MemberProjectContent;
      })
      .then((content) => setProjectContent(content))
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setContentMessage(error instanceof Error ? error.message : "Could not load this project.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setContentLoading(false);
      });
    return () => controller.abort();
  }, [hasAccess, project.id]);
  const requestAccess = async () => {
    if (!project.id || requesting || hasAccess || requestPending) return;
    try {
      setRequesting(true);
      setRequestMessage("");
      const data = await projectAccessRequest(project.id);
      onProjectChange({
        ...project,
        membershipStatus: data.status,
        status: "Access requested",
      });
      setRequestMessage(data.emailDelivery === "sent" ? "Your request has been sent to the OSai administrators." : "Your access request has been recorded for administrator review.");
    } catch (error) {
      setRequestMessage(error instanceof Error ? error.message : "Could not send the access request.");
    } finally {
      setRequesting(false);
    }
  };
  const milestones = [...(projectContent?.milestones || project.milestones)].sort((a, b) => a.date.localeCompare(b.date));
  const storyContent: Partial<Record<(typeof projectPitchSections)[number], StoryBlock[]>> = {
    Problem: projectContent?.problem_content,
    Solution: projectContent?.solution_content,
    Competition: projectContent?.competition_content,
    Market: projectContent?.market_content,
    "Business Model": projectContent?.business_model_content,
  };
  const activeStory = storyContent[activeSection as (typeof projectPitchSections)[number]];
  const cover = (
    <div className={`project-cover project-cover-${project.tone}`}>
      {project.imageUrl ? (
        <div className="project-cover-image" role="img" aria-label={`${project.name} project`} style={{ backgroundImage: `url(${project.imageUrl})` }} />
      ) : (
        <span>
          <ImageIcon />
          <b>{project.initials}</b>
        </span>
      )}
    </div>
  );
  return (
    <>
      <PageHead title={project.name} intro="" bar={<ProjectPitchLinks active={activeSection} onSelect={setActiveSection} />} />
      <div className="project-detail member-project-detail member-limited-project">
      <button className="project-back project-action-button" type="button" onClick={onBack}>
        <ArrowLeft /> All projects
      </button>
      <ProjectSummaryTiles counts={project} />
      <section className="project-identity">
        {cover}
        <div className="project-copy-panel">
          <p className="project-description-copy">{project.description || "No project brief has been added."}</p>
          {requestMessage && (
            <small className="member-access-message" role="status">
              {requestMessage}
            </small>
          )}
          <div className="project-copy-footer">
            <div className="project-classification" aria-label="Project classification">
              {[project.industry, project.category, project.subCategory].filter(Boolean).map((value, index) => <span className="project-classification-segment" key={value}>{index > 0 && <span className="project-classification-divider" aria-hidden="true">/</span>}<strong>{value}</strong></span>)}
            </div>
            <button className="request-access-pill" type="button" disabled={requesting || hasAccess || requestPending} onClick={() => void requestAccess()}>
              {requesting ? "Sending…" : hasAccess ? "Access Granted" : requestPending ? "Access Requested" : "Request Access"}
            </button>
          </div>
        </div>
      </section>
      <section className="member-project-preview-body" aria-live="polite">
        {contentLoading && hasAccess ? (
          <p className="member-pitch-subtitle">Loading project content…</p>
        ) : contentMessage ? (
          <p className="member-pitch-subtitle member-project-content-error">{contentMessage}</p>
        ) : activeSection === "Timeline" ? (
          <div className="member-readonly-timeline">
            {milestones.length ? (
              <div className="control-panel-timeline-scroll">
                <div className="control-panel-timeline">
                  {milestones.map((milestone) => (
                    <article key={milestone.id}>
                      <span className={`timeline-point timeline-point-${milestone.status}`} aria-hidden="true">
                        {milestone.status === "completed" ? <Check /> : <span />}
                      </span>
                      <strong>{milestone.name}</strong>
                      <time dateTime={milestone.date}>
                        {new Intl.DateTimeFormat("en-US", {
                          dateStyle: "medium",
                        }).format(new Date(`${milestone.date}T12:00:00`))}
                      </time>
                      <span className={`timeline-status timeline-status-${milestone.status}`}>{milestone.status.replace("_", " ")}</span>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <div className="member-project-preview-empty">No timeline has been published for this project.</div>
            )}
          </div>
        ) : hasAccess && activeStory ? (
          <ProjectStoryReadOnly section={activeSection} blocks={activeStory} />
        ) : (
          <p className="member-pitch-subtitle">{memberPitchSubtitles[activeSection]}</p>
        )}
      </section>
      </div>
    </>
  );
}

function MemberProjectDetailPage({ project, onBack, isAdmin, onProjectChange }: { project: CatalogProject; onBack: () => void; isAdmin: boolean; onProjectChange: (project: CatalogProject) => void }) {
  const [adminProject, setAdminProject] = useState<AdminProjectDetail | null>(null);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [imageUrl, setImageUrl] = useState(project.imageUrl || "");
  const [editingPart, setEditingPart] = useState<"title" | "description" | null>(null);
  const [savedDescription, setSavedDescription] = useState(false);
  const [adminMessage, setAdminMessage] = useState("");
  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    void adminRequest("/api/admin/projects")
      .then(async (data) => {
        const match = (data.projects as AdminProject[]).find((item) => item.slug === project.slug);
        if (!match) return;
        const detail = projectDetailFromApi((await adminRequest(`/api/admin/projects/${match.id}`)).project);
        if (active) {
          setAdminProject(detail);
          setName(detail.name);
          setDescription(detail.description);
          setImageUrl(detail.image_url);
        }
      })
      .catch((error) => {
        if (active) setAdminMessage(error instanceof Error ? error.message : "Could not load project editing.");
      });
    return () => {
      active = false;
    };
  }, [isAdmin, project.slug]);
  const ensureAdminProject = async () => {
    if (adminProject) return adminProject;
    const current = await adminRequest("/api/admin/projects");
    const existing = (current.projects as AdminProject[]).find((item) => item.slug === project.slug);
    if (existing) {
      const detail = projectDetailFromApi((await adminRequest(`/api/admin/projects/${existing.id}`)).project);
      setAdminProject(detail);
      setImageUrl(detail.image_url);
      return detail;
    }
    const created = await adminRequest("/api/admin/projects", {
      method: "POST",
      body: JSON.stringify({
        name,
        slug: project.slug,
        description,
        status: "published",
        accessLevel: "member",
      }),
    });
    const detail = projectDetailFromApi((await adminRequest(`/api/admin/projects/${created.project.id}`)).project);
    setAdminProject(detail);
    return detail;
  };
  const saveText = async () => {
    try {
      setAdminMessage("Saving…");
      const record = await ensureAdminProject();
      const nextName = name.trim();
      const nextDescription = description.trim();
      await adminRequest(`/api/admin/projects/${record.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: nextName,
          slug: record.slug,
          description: nextDescription,
          status: record.status,
          accessLevel: record.access_level,
        }),
      });
      setAdminProject({
        ...record,
        name: nextName,
        description: nextDescription,
      });
      onProjectChange({
        ...project,
        name: nextName,
        description: nextDescription,
        imageUrl,
      });
      setEditingPart(null);
      setSavedDescription(true);
      window.setTimeout(() => setSavedDescription(false), 1000);
      setAdminMessage("");
    } catch (error) {
      setAdminMessage(error instanceof Error ? error.message : "Could not save this project.");
    }
  };
  const saveImage = async (nextImageUrl: string) => {
    const record = await ensureAdminProject();
    await adminRequest(`/api/admin/projects/${record.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        dashboard: {
          imageUrl: nextImageUrl,
          userGoal: record.user_goal,
          costBudget: record.cost_budget,
          costActual: record.cost_actual,
          adoptionRate: record.adoption_rate,
          forecastPenetration: record.forecast_penetration,
          milestones: record.milestones,
          tasks: record.tasks,
          ...storyContentPayload(record),
        },
      }),
    });
    setImageUrl(nextImageUrl);
    setAdminProject({ ...record, image_url: nextImageUrl });
    onProjectChange({ ...project, name, description, imageUrl: nextImageUrl });
  };
  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAdminMessage("Use a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAdminMessage("Choose an image smaller than 2 MB.");
      return;
    }
    try {
      setAdminMessage("Uploading…");
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read the image."));
        reader.readAsDataURL(file);
      });
      await saveImage(dataUrl);
      setAdminMessage("");
    } catch (error) {
      setAdminMessage(error instanceof Error ? error.message : "Could not upload the image.");
    }
  };
  const openAdminSection = async (section: "milestones" | "tasks") => {
    try {
      const record = await ensureAdminProject();
      window.location.href = `/member/projects?adminEdit=${record.id}&edit=${section}#${section === "milestones" ? "reports" : "tasks"}`;
    } catch (error) {
      setAdminMessage(error instanceof Error ? error.message : "Could not open project editing.");
    }
  };
  if (!isAdmin) return <MemberLimitedProjectDetail project={project} onBack={onBack} onProjectChange={onProjectChange} />;
  const cover = (
    <div className={`project-cover project-cover-${project.tone}${isAdmin ? " admin-hover-edit" : ""}`}>
      {imageUrl ? (
        <div className="project-cover-image admin-hover-content" role="img" aria-label={`${name} project`} style={{ backgroundImage: `url(${imageUrl})` }} />
      ) : (
        <span className={isAdmin ? "admin-hover-content" : undefined}>
          <ImageIcon />
          <b>{project.initials}</b>
        </span>
      )}
      {isAdmin && (
        <div className="admin-hover-actions">
          {imageUrl && (
            <button type="button" onClick={() => void saveImage("")}>
              <Trash2 /> Delete
            </button>
          )}
          <label className="admin-hover-label">
            <ImageIcon /> {imageUrl ? "Edit" : "Upload"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadImage(event)} />
          </label>
        </div>
      )}
    </div>
  );
  const projectDescription = description || "No project brief has been added.";
  const descriptionContent = isAdmin ? (
    editingPart === "description" ? (
      <div className="admin-inline-editor admin-description-inline-editor project-description-editor">
        <textarea autoFocus aria-label="Project description" maxLength={PROJECT_DESCRIPTION_MAX} value={description} onChange={(event) => setDescription(event.target.value)} onBlur={() => void saveText()} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.blur(); } if (event.key === "Escape") { setDescription(adminProject?.description || project.description); setEditingPart(null); } }} />
      </div>
    ) : (
      <button className={`project-description-trigger${savedDescription ? " project-field-saved" : ""}`} type="button" onClick={() => setEditingPart("description")}>{projectDescription}</button>
    )
  ) : (
    <p className="project-description-copy">{projectDescription}</p>
  );
  return (
    <>
      <PageHead title={name || project.name} intro="" bar={<ProjectPitchLinks />} />
      <div className="project-detail member-project-detail">
      <button className="project-back project-action-button" type="button" onClick={onBack}>
        <ArrowLeft /> All projects
      </button>
      <ProjectSummaryTiles counts={project} />
      <section className={`project-identity${isAdmin ? " admin-project-identity" : ""}`} id="overview">
        {cover}
        <div className="project-copy-panel">
          {descriptionContent}
          <div className="project-classification" aria-label="Project classification">
            {[project.industry, project.category, project.subCategory].filter(Boolean).map((value, index) => <span className="project-classification-segment" key={value}>{index > 0 && <span className="project-classification-divider" aria-hidden="true">/</span>}<strong>{value}</strong></span>)}
          </div>
          {adminMessage && (
            <small className="admin-edit-message" role="status">
              {adminMessage}
            </small>
          )}
        </div>
      </section>
      <section className={`project-milestones${isAdmin ? " admin-hover-edit admin-pane-edit" : ""}`} id="milestones">
        <div className={isAdmin ? "admin-hover-content" : undefined}>
          <header>
            <div>
              <h2>Milestones</h2>
              <p>Published project stages will appear here.</p>
            </div>
          </header>
          <div className="project-empty">No milestones have been published for members.</div>
        </div>
        {isAdmin && (
          <div className="admin-hover-actions">
            <button type="button" onClick={() => void openAdminSection("milestones")}>
              <Pencil /> Edit
            </button>
          </div>
        )}
      </section>
      <section className="project-performance" id="analytics">
        <h2>Performance</h2>
        <div className="performance-rail">
          {[
            {
              label: "Users",
              icon: Users,
              detail: "Goal and actual not published",
            },
            {
              label: "Cost vs Budget",
              icon: DollarSign,
              detail: "Not published",
            },
            {
              label: "Adoption Rate",
              icon: TrendingUp,
              detail: "Not published",
            },
            {
              label: "Forecasted Penetration",
              icon: Target,
              detail: "Not published",
            },
          ].map(({ label, icon: Icon, detail }) => (
            <article key={label}>
              <header>
                <Icon />
                <span>{label}</span>
              </header>
              <strong>—</strong>
              <small>{detail}</small>
              <i>
                <em style={{ width: "0%" }} />
              </i>
            </article>
          ))}
        </div>
      </section>
      <section className={`project-tasks${isAdmin ? " admin-hover-edit admin-pane-edit" : ""}`} id="tasks">
        <div className={isAdmin ? "admin-hover-content" : undefined}>
          <header>
            <div>
              <h2>Tasks</h2>
              <p>Shared project work will appear here.</p>
            </div>
          </header>
          <div className="project-empty">
            <ListTodo /> No tasks have been shared with members.
          </div>
        </div>
        {isAdmin && (
          <div className="admin-hover-actions">
            <button type="button" onClick={() => void openAdminSection("tasks")}>
              <Pencil /> Edit
            </button>
          </div>
        )}
      </section>
      </div>
    </>
  );
}

function IndustryHoverField({ value, fallback, kind, canEdit, onSave }: { value: string; fallback: string; kind: "title" | "brief" | "long"; canEdit: boolean; onSave: (value: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const save = async () => {
    await onSave(draft.trim());
    setEditing(false);
  };
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };
  if (editing) {
    return (
      <div className={`industry-field industry-field-${kind} industry-field-editor`}>
        {kind === "long" ? (
          <textarea
            autoFocus
            aria-label="Long description"
            maxLength={10000}
            value={draft}
            onBlur={cancel}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancel();
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void save();
              }
            }}
          />
        ) : (
          <input
            autoFocus
            aria-label={kind === "title" ? "Industry title" : "Brief description"}
            maxLength={kind === "title" ? 80 : 300}
            value={draft}
            onBlur={cancel}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancel();
              if (event.key === "Enter") {
                event.preventDefault();
                void save();
              }
            }}
          />
        )}
      </div>
    );
  }
  return (
    <div className={`industry-field industry-field-${kind}${canEdit ? " admin-hover-edit" : ""}`}>
      <div className={canEdit ? "admin-hover-content" : undefined}>{value || fallback}</div>
      {canEdit && <div className="admin-hover-actions"><button type="button" onClick={() => setEditing(true)}><Pencil /> Edit</button></div>}
    </div>
  );
}

const industryDescriptionFallbacks: Record<string, { brief: string; long: string }> = {
  "Business Intelligence": {
    brief: "Organizations have more data than ever, but turning it into timely, confident decisions remains difficult. The opportunity is to make insight easier to find, understand, and act on.",
    long: "Modern business intelligence can connect fragmented information, reveal emerging patterns, and give teams a clearer view of performance, risk, and opportunity. Areas suited for improvement or automation include data preparation, recurring reporting, anomaly detection, forecasting, natural-language analysis, and the delivery of timely insights with appropriate human oversight.",
  },
  Finance: {
    brief: "Changing customer expectations, complex operations, and growing volumes of financial data create opportunities for simpler, more transparent, and more responsive services.",
    long: "Innovation can improve planning, reporting, forecasting, risk awareness, customer support, and routine financial workflows without removing the judgment and controls these activities require. Potential areas for responsible improvement include document intake, reconciliation, scenario modeling, exception review, customer guidance, and decision-support experiences that make financial information easier to understand and use.",
  },
  Government: {
    brief: "Public organizations and the businesses that work with them face complex processes, fragmented information, and rising expectations for accessible, efficient service.",
    long: "Opportunities exist to simplify applications, procurement, permitting, communications, records, and other administrative journeys while preserving transparency, security, and human accountability. Processes that may benefit from redesign or automation include intake, eligibility screening, requirement tracking, status updates, document review, scheduling, and the routing of requests to the right people.",
  },
  "Life Style": {
    brief: "Everyday routines are becoming more connected, personalized, and experience-driven, creating room for services that help people live, learn, travel, and spend time more intentionally.",
    long: "The strongest opportunities often connect practical needs with thoughtful design, useful guidance, and experiences that adapt to individual preferences. Useful areas to explore include personalized planning, discovery, recommendations, routine coordination, progress tracking, and services that reduce the effort required to turn an intention into action.",
  },
  Marketing: {
    brief: "Brands need to create relevant experiences across more channels while maintaining a clear voice, consistent standards, and a trustworthy understanding of their audiences.",
    long: "Opportunity spans research, positioning, content operations, campaign planning, personalization, measurement, and the systems that connect them. Workflows with strong potential for improvement include audience research, content briefing, asset adaptation, brand review, campaign coordination, performance analysis, and the responsible use of ai to reduce repetitive production work.",
  },
  "Meetings-Conferences and Exhibitions": {
    brief: "Live and hybrid events are evolving into connected experiences that can create value before, during, and long after people gather.",
    long: "Organizers have opportunities to improve discovery, registration, planning, networking, accessibility, audience participation, exhibitor value, and post-event learning. Improvements could focus on attendee matching, agenda planning, speaker and exhibitor coordination, real-time assistance, lead follow-up, content reuse, and automated workflows that reduce administrative effort before and after an event.",
  },
  "Real Estate": {
    brief: "Property decisions bring together location, cost, regulation, market conditions, and personal priorities, creating opportunities for clearer guidance and better-informed action.",
    long: "Useful innovation can support discovery, evaluation, planning, documentation, property operations, and communication among buyers, owners, tenants, agents, and service providers. Promising areas for improvement include property comparison, document organization, maintenance coordination, market monitoring, client updates, and decision-support tools that increase transparency without replacing licensed professional judgment.",
  },
  Social: {
    brief: "People want digital spaces that create genuine connection, shared purpose, and safer participation rather than simply more attention and activity.",
    long: "Opportunities exist in community formation, local discovery, group coordination, trust, moderation, accessibility, and experiences that bring online interaction into the real world. Areas worth rethinking include interest matching, event coordination, community onboarding, safety prompts, moderation support, accessibility assistance, and tools that encourage meaningful participation instead of passive engagement.",
  },
  Uncategorized: {
    brief: "Some ideas cross established industry boundaries or are still early enough that the best market context has not yet been determined.",
    long: "These concepts benefit from structured discovery before they are forced into a category. Early work can focus on clarifying the problem, audience, evidence, operating constraints, and adjacent markets, then identifying which research, validation, or repetitive workflows could be improved before continued development.",
  },
};

const defaultIndustryDescriptionFallback = {
  brief: "New technologies, changing expectations, and persistent operational challenges continue to create opportunities for useful products and services.",
  long: "Potential areas for improvement or automation include repetitive information work, fragmented handoffs, decision support, service coordination, and other processes where clearer data and thoughtfully applied ai could reduce effort or improve outcomes.",
};

function ClassificationDetail({ name, type, projects, isAdmin, onSave, onOpenProject }: { name: string; type: "industry" | "category" | "subcategory"; projects: CatalogProject[]; isAdmin: boolean; onSave: (currentName: string, update: { name?: string; briefDescription?: string; longDescription?: string }) => Promise<void>; onOpenProject?: (project: CatalogProject) => void }) {
  const record = projects[0];
  const brief = type === "industry" ? record?.industryBriefDescription || "" : type === "category" ? record?.categoryBriefDescription || "" : record?.subCategoryBriefDescription || "";
  const long = type === "industry" ? record?.industryLongDescription || "" : type === "category" ? record?.categoryLongDescription || "" : record?.subCategoryLongDescription || "";
  const label = type === "subcategory" ? "SubCategory" : `${type[0].toUpperCase()}${type.slice(1)}`;
  const industryFallback = industryDescriptionFallbacks[name] || defaultIndustryDescriptionFallback;
  return (
    <section className="industry-page" aria-label={`${name} ${label}`}>
      <header>
        <IndustryHoverField value={name} fallback={`${label} Title`} kind="title" canEdit={isAdmin} onSave={(nextName) => onSave(name, { name: nextName })} />
        <IndustryHoverField value={brief} fallback={type === "industry" ? industryFallback.brief : "Brief Description"} kind="brief" canEdit={isAdmin} onSave={(briefDescription) => onSave(name, { briefDescription })} />
        <IndustryHoverField value={long} fallback={type === "industry" ? industryFallback.long : "Long Description"} kind="long" canEdit={isAdmin} onSave={(longDescription) => onSave(name, { longDescription })} />
      </header>
      <div className="industry-project-grid" aria-label={`${name} projects`}>
        {projects.map((project) => (
          <article key={project.slug}>
            {isAdmin ? (
              <button className="industry-project-title" type="button" onClick={() => onOpenProject?.(project)}>{project.name}</button>
            ) : (
              <strong>{project.name}</strong>
            )}
            <small>{project.category || "Category not assigned"}{project.subCategory ? ` / ${project.subCategory}` : ""}</small>
            <p>{project.description || "Pitch brief has not been added."}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const IndustryDetail = (props: Omit<Parameters<typeof ClassificationDetail>[0], "name" | "type"> & { industry: string }) => (
  <ClassificationDetail {...props} name={props.industry} type="industry" />
);

function ProjectsPage({ isAdmin }: { isAdmin: boolean }) {
  const initialSlug = window.location.pathname.split("/").filter(Boolean)[2];
  const [catalogProjects, setCatalogProjects] = useState<CatalogProject[]>(projects);
  const [selected, setSelected] = useState<CatalogProject | null>(() => projects.find((project) => project.slug === initialSlug) || null);
  const [filter, setFilter] = useState(isAdmin ? "All projects" : "Industry");
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(() => new URLSearchParams(window.location.search).get("industry"));
  const [selectedCategory, setSelectedCategory] = useState<string | null>(() => new URLSearchParams(window.location.search).get("category"));
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(() => new URLSearchParams(window.location.search).get("subcategory"));
  const [searchQuery, setSearchQuery] = useState("");
  const [addingProject, setAddingProject] = useState(false);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [adminEditingProjectId, setAdminEditingProjectId] = useState<string | null>(() => (isAdmin ? new URLSearchParams(window.location.search).get("adminEdit") : null));
  const [adminDirectoryMode, setAdminDirectoryMode] = useState<"projects" | "industries" | "categories" | "subcategories">("projects");
  useEffect(() => {
    let active = true;
    void projectCatalogRequest()
      .then((data) => {
        if (!active) return;
        const managed = (
          data.projects as Array<{
            id: string;
            slug: string;
            name: string;
            description: string;
            image_url: string;
            access_level: string;
            membership_status?: string;
            industry?: string;
            category?: string;
            sub_category?: string;
            industry_image_url?: string;
            industry_brief_description?: string;
            industry_long_description?: string;
            category_image_url?: string;
            category_brief_description?: string;
            category_long_description?: string;
            subcategory_image_url?: string;
            subcategory_brief_description?: string;
            subcategory_long_description?: string;
            milestones?: Milestone[];
          }>
        ).map((project, index) => catalogProjectFromApi(project, index, isAdmin));
        setCatalogProjects(managed);
        if (initialSlug) setSelected(managed.find((project) => project.slug === initialSlug) || null);
      })
      .catch(() => {
        setCatalogProjects([]);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, initialSlug]);
  const updateProject = (nextProject: CatalogProject) => {
    setCatalogProjects((current) => current.map((item) => (item.slug === nextProject.slug ? nextProject : item)));
    setSelected((current) => (current?.slug === nextProject.slug ? nextProject : current));
  };
  const openProject = (project: CatalogProject) => {
    window.history.pushState({}, "", `/member/projects/${project.slug}`);
    setSelected(project);
    window.scrollTo(0, 0);
  };
  const openIndustry = (industry: string) => {
    const query = new URLSearchParams({ industry });
    window.history.pushState({}, "", `/member/projects?${query.toString()}`);
    setSelectedIndustry(industry);
    window.scrollTo(0, 0);
  };
  const openClassification = (type: "category" | "subcategory", name: string) => {
    const query = new URLSearchParams({ [type]: name });
    window.history.pushState({}, "", `/member/projects?${query.toString()}`);
    if (type === "category") setSelectedCategory(name);
    else setSelectedSubCategory(name);
    window.scrollTo(0, 0);
  };
  const openAdminDirectory = (mode: "projects" | "industries" | "categories" | "subcategories") => {
    window.history.pushState({}, "", "/member/projects");
    setSelectedIndustry(null);
    setSelectedCategory(null);
    setSelectedSubCategory(null);
    setAdminDirectoryMode(mode);
    window.scrollTo(0, 0);
  };
  const openAdminProject = (project: CatalogProject) => {
    if (!project.id) return;
    window.history.pushState({}, "", `/member/projects?adminEdit=${project.id}&edit=overview#overview`);
    setAdminEditingProjectId(project.id);
    window.scrollTo(0, 0);
  };
  const closeProject = () => {
    window.history.pushState({}, "", "/member/projects");
    setSelected(null);
    setAdminEditingProjectId(null);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const onPop = () => {
      const slug = window.location.pathname.split("/").filter(Boolean)[2];
      setSelected(catalogProjects.find((project) => project.slug === slug) || null);
      setSelectedIndustry(new URLSearchParams(window.location.search).get("industry"));
      setSelectedCategory(new URLSearchParams(window.location.search).get("category"));
      setSelectedSubCategory(new URLSearchParams(window.location.search).get("subcategory"));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [catalogProjects]);
  const addBlankProject = async () => {
    if (addingProject) return;
    try {
      setAddingProject(true);
      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const data = await adminRequest("/api/admin/projects", {
        method: "POST",
        body: JSON.stringify({
          name: "Project Title",
          slug: `project-${stamp}`,
          description: "",
          status: "draft",
          accessLevel: "member",
        }),
      });
      const project = catalogProjectFromApi({ ...data.project, image_url: "" }, 0, true);
      setCatalogProjects((current) => [project, ...current]);
    } finally {
      setAddingProject(false);
    }
  };
  const deleteProject = async (project: CatalogProject) => {
    if (!project.id) return;
    try {
      await adminRequest(`/api/admin/projects/${project.id}`, {
        method: "DELETE",
      });
      setCatalogProjects((current) => current.filter((item) => item.id !== project.id));
      setDeletingProjectId(null);
    } catch {
      setDeletingProjectId(null);
    }
  };
  const syncAdminProject = (project: AdminProjectDetail) =>
    setCatalogProjects((current) =>
      current.map((item) =>
        item.id === project.id
          ? {
              ...item,
              slug: project.slug,
              name: project.name,
              description: project.description,
              imageUrl: project.image_url,
              initials: project.name
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase(),
            }
          : item,
      ),
    );
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const searchedProjects = catalogProjects.filter((project) =>
    `${project.name} ${project.description} ${project.industry || ""} ${project.category || ""} ${project.subCategory || ""}`.toLowerCase().includes(normalizedSearch),
  );
  const visibleProjects = searchedProjects.filter((project) =>
    filter === "Requested"
      ? pendingProjectAccess.has(project.membershipStatus || "")
      : filter === "Available"
        ? activeProjectAccess.has(project.membershipStatus || "")
        : true,
  );
  const industryGroups = Array.from(
    searchedProjects.reduce((groups, project) => {
      const industry = project.industry || "Uncategorized";
      groups.set(industry, [...(groups.get(industry) || []), project]);
      return groups;
    }, new Map<string, CatalogProject[]>()),
  ).sort(([left], [right]) => left.localeCompare(right));
  const categoryGroups = Array.from(
    searchedProjects.reduce((groups, project) => {
      const category = project.category || "Uncategorized";
      groups.set(category, [...(groups.get(category) || []), project]);
      return groups;
    }, new Map<string, CatalogProject[]>()),
  ).sort(([left], [right]) => left.localeCompare(right));
  const subCategoryGroups = Array.from(
    searchedProjects.reduce((groups, project) => {
      const subCategory = project.subCategory || "Uncategorized";
      groups.set(subCategory, [...(groups.get(subCategory) || []), project]);
      return groups;
    }, new Map<string, CatalogProject[]>()),
  ).sort(([left], [right]) => left.localeCompare(right));
  const selectedIndustryProjects = selectedIndustry ? industryGroups.find(([industry]) => industry === selectedIndustry)?.[1] || [] : [];
  const selectedCategoryProjects = selectedCategory ? categoryGroups.find(([category]) => category === selectedCategory)?.[1] || [] : [];
  const selectedSubCategoryProjects = selectedSubCategory ? subCategoryGroups.find(([subCategory]) => subCategory === selectedSubCategory)?.[1] || [] : [];
  const saveIndustryImage = async (industry: string, file: File) => {
    if (!isAdmin) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return;
    if (file.size > 2 * 1024 * 1024) return;
    const imageUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the image."));
      reader.readAsDataURL(file);
    });
    await adminRequest("/api/admin/industries", {
      method: "PATCH",
      body: JSON.stringify({ name: industry, imageUrl }),
    });
    setCatalogProjects((current) => current.map((project) => (project.industry === industry ? { ...project, industryImageUrl: imageUrl } : project)));
  };
  const saveIndustryDetails = async (currentName: string, update: { name?: string; briefDescription?: string; longDescription?: string }) => {
    if (!isAdmin) return;
    const nextName = update.name?.trim() || currentName;
    const data = await adminRequest("/api/admin/industries", {
      method: "PATCH",
      body: JSON.stringify({ currentName, ...update, name: nextName }),
    });
    setCatalogProjects((current) =>
      current.map((project) =>
        project.industry === currentName
          ? {
              ...project,
              industry: data.industry.name,
              industryBriefDescription: data.industry.brief_description,
              industryLongDescription: data.industry.long_description,
            }
          : project,
      ),
    );
    if (nextName !== currentName) {
      setSelectedIndustry(nextName);
      window.history.replaceState({}, "", `/member/projects?${new URLSearchParams({ industry: nextName }).toString()}`);
    }
  };
  const saveClassificationImage = async (type: "category" | "subcategory", name: string, file: File) => {
    if (!isAdmin || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) return;
    const imageUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the image."));
      reader.readAsDataURL(file);
    });
    await adminRequest("/api/admin/classifications", { method: "PATCH", body: JSON.stringify({ type, name, imageUrl }) });
    setCatalogProjects((current) => current.map((project) => {
      const matches = type === "category" ? project.category === name : project.subCategory === name;
      return matches ? { ...project, ...(type === "category" ? { categoryImageUrl: imageUrl } : { subCategoryImageUrl: imageUrl }) } : project;
    }));
  };
  const saveClassificationDetails = async (type: "category" | "subcategory", currentName: string, update: { name?: string; briefDescription?: string; longDescription?: string }) => {
    if (!isAdmin) return;
    const nextName = update.name?.trim() || currentName;
    const data = await adminRequest("/api/admin/classifications", { method: "PATCH", body: JSON.stringify({ type, currentName, ...update, name: nextName }) });
    setCatalogProjects((current) => current.map((project) => {
      const matches = type === "category" ? project.category === currentName : project.subCategory === currentName;
      if (!matches) return project;
      return type === "category"
        ? { ...project, category: data.classification.name, categoryBriefDescription: data.classification.brief_description, categoryLongDescription: data.classification.long_description }
        : { ...project, subCategory: data.classification.name, subCategoryBriefDescription: data.classification.brief_description, subCategoryLongDescription: data.classification.long_description };
    }));
    if (nextName !== currentName) {
      if (type === "category") setSelectedCategory(nextName);
      else setSelectedSubCategory(nextName);
      window.history.replaceState({}, "", `/member/projects?${new URLSearchParams({ [type]: nextName }).toString()}`);
    }
  };
  if (isAdmin && adminEditingProjectId) return <AdminProjectDetailPage key={adminEditingProjectId} projectId={adminEditingProjectId} onBack={closeProject} onProjectSaved={syncAdminProject} />;
  if (isAdmin && selectedIndustry)
    return (
      <>
        <PageHead title="Project Directory" intro="" bar={(
          <div className="toolbar admin-project-toolbar industry-toolbar">
            <div className="admin-directory-tabs" aria-label="Project directory views">
              <button type="button" onClick={() => openAdminDirectory("projects")}>Projects</button>
              <span aria-hidden="true">/</span>
              <button className="active" type="button" onClick={() => openAdminDirectory("industries")}>Industry</button>
              <span aria-hidden="true">/</span>
              <button type="button" onClick={() => openAdminDirectory("categories")}>Category</button>
              <span aria-hidden="true">/</span>
              <button type="button" onClick={() => openAdminDirectory("subcategories")}>SubCategory</button>
            </div>
            <div className="admin-project-toolbar-actions">
              <button className="admin-add-project" type="button" disabled={addingProject} onClick={() => void addBlankProject()}><Plus /> Add Project</button>
            </div>
          </div>
        )} />
        <IndustryDetail industry={selectedIndustry} projects={selectedIndustryProjects} isAdmin onSave={saveIndustryDetails} onOpenProject={openAdminProject} />
      </>
    );
  const selectedClassification = selectedCategory
    ? { type: "category" as const, name: selectedCategory, projects: selectedCategoryProjects, mode: "categories" as const }
    : selectedSubCategory
      ? { type: "subcategory" as const, name: selectedSubCategory, projects: selectedSubCategoryProjects, mode: "subcategories" as const }
      : null;
  if (isAdmin && selectedClassification)
    return (
      <>
        <PageHead title="Project Directory" intro="" bar={(
          <div className="toolbar admin-project-toolbar industry-toolbar">
            <div className="admin-directory-tabs" aria-label="Project directory views">
              <button type="button" onClick={() => openAdminDirectory("projects")}>Projects</button><span aria-hidden="true">/</span>
              <button type="button" onClick={() => openAdminDirectory("industries")}>Industry</button><span aria-hidden="true">/</span>
              <button className={selectedClassification.type === "category" ? "active" : ""} type="button" onClick={() => openAdminDirectory("categories")}>Category</button><span aria-hidden="true">/</span>
              <button className={selectedClassification.type === "subcategory" ? "active" : ""} type="button" onClick={() => openAdminDirectory("subcategories")}>SubCategory</button>
            </div>
            <div className="admin-project-toolbar-actions"><button className="admin-add-project" type="button" disabled={addingProject} onClick={() => void addBlankProject()}><Plus /> Add Project</button></div>
          </div>
        )} />
        <ClassificationDetail name={selectedClassification.name} type={selectedClassification.type} projects={selectedClassification.projects} isAdmin onSave={(currentName, update) => saveClassificationDetails(selectedClassification.type, currentName, update)} onOpenProject={openAdminProject} />
      </>
    );
  if (selected) return <MemberProjectDetailPage project={selected} onBack={closeProject} isAdmin={isAdmin} onProjectChange={updateProject} />;
  if (isAdmin)
    return (
      <>
        <PageHead title="Project Directory" intro="" bar={<div className="toolbar admin-project-toolbar">
          <div className="admin-directory-tabs" aria-label="Project directory views">
            <button className={adminDirectoryMode === "projects" ? "active" : ""} type="button" onClick={() => setAdminDirectoryMode("projects")}>Projects</button>
            <span aria-hidden="true">/</span>
            <button className={adminDirectoryMode === "industries" ? "active" : ""} type="button" onClick={() => setAdminDirectoryMode("industries")}>Industry</button>
            <span aria-hidden="true">/</span>
            <button className={adminDirectoryMode === "categories" ? "active" : ""} type="button" onClick={() => setAdminDirectoryMode("categories")}>Category</button>
            <span aria-hidden="true">/</span>
            <button className={adminDirectoryMode === "subcategories" ? "active" : ""} type="button" onClick={() => setAdminDirectoryMode("subcategories")}>SubCategory</button>
          </div>
          <div className="admin-project-toolbar-actions">
            <button className="admin-add-project" type="button" disabled={addingProject} onClick={() => void addBlankProject()}>
              <Plus /> Add Project
            </button>
            <label className="search">
              <Search size={18} />
              <input aria-label="Search projects" placeholder="Search projects" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
            </label>
          </div>
        </div>} />
        {adminDirectoryMode === "industries" ? (
          <div className="industry-directory" aria-label="Industries">
            {industryGroups.map(([industry, industryProjects], index) => {
              const imageUrl = industryProjects.find((project) => project.industryImageUrl)?.industryImageUrl;
              return (
                <article className="industry-directory-item industry-admin-tile admin-hover-edit" key={industry}>
                  <button type="button" className={`industry-tile ${["teal", "blue", "slate"][index % 3]}${imageUrl ? " has-image" : ""} admin-hover-content`} onClick={() => openIndustry(industry)} aria-label={`Open ${industry} industry`}>
                    {imageUrl && <img className="industry-tile-image" src={imageUrl} alt="" />}
                  </button>
                  <strong className="industry-tile-title">{industry}</strong>
                  <div className="admin-hover-actions">
                    <label className="admin-hover-label">
                      <ImageIcon /> {imageUrl ? "Edit" : "Upload"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) void saveIndustryImage(industry, file);
                        }}
                      />
                    </label>
                  </div>
                </article>
              );
            })}
          </div>
        ) : adminDirectoryMode === "categories" || adminDirectoryMode === "subcategories" ? (
          <div className="industry-directory classification-directory" aria-label={adminDirectoryMode === "categories" ? "Categories" : "Subcategories"}>
            {(adminDirectoryMode === "categories" ? categoryGroups : subCategoryGroups).map(([label, classificationProjects], index) => {
              const type = adminDirectoryMode === "categories" ? "category" as const : "subcategory" as const;
              const imageUrl = type === "category"
                ? classificationProjects.find((project) => project.categoryImageUrl)?.categoryImageUrl
                : classificationProjects.find((project) => project.subCategoryImageUrl)?.subCategoryImageUrl;
              return (
              <article className="industry-directory-item industry-admin-tile admin-hover-edit" key={label}>
                <button className={`industry-tile classification-tile ${["teal", "blue", "slate"][index % 3]}${imageUrl ? " has-image" : ""} admin-hover-content`} type="button" onClick={() => openClassification(type, label)} aria-label={`Open ${label} ${type}`}>
                  {imageUrl && <img className="industry-tile-image" src={imageUrl} alt="" />}
                </button>
                <strong className="industry-tile-title">{label}</strong>
                <div className="admin-hover-actions">
                  <label className="admin-hover-label"><ImageIcon /> {imageUrl ? "Edit" : "Upload"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void saveClassificationImage(type, label, file);
                    }} />
                  </label>
                </div>
              </article>
              );
            })}
          </div>
        ) : (
        <div className="admin-project-tiles">
          {visibleProjects.map((project) => (
            <article className="admin-project-tile admin-hover-edit" key={project.slug} onMouseLeave={() => setDeletingProjectId((current) => (current === project.id ? null : current))}>
              <button className="admin-project-tile-open admin-hover-content" type="button" disabled={!project.id} aria-label={`Open ${project.name} editor`} onClick={() => openAdminProject(project)}>
                <div className={`admin-project-tile-image ${project.tone}`}>
                  {project.imageUrl ? (
                    <div className="catalog-visual-image" role="img" aria-label={`${project.name} project`} style={{ backgroundImage: `url(${project.imageUrl})` }} />
                  ) : (
                    <span>
                      <ImageIcon />
                    </span>
                  )}
                </div>
                <strong>{project.name}</strong>
              </button>
              <div className="admin-hover-actions">
                {project.id && (
                  <>
                    <a
                      href={`/member/projects?adminEdit=${project.id}&edit=overview#overview`}
                      onClick={(event) => {
                        event.preventDefault();
                        openAdminProject(project);
                      }}
                    >
                      <Pencil /> Edit
                    </a>
                    {deletingProjectId === project.id ? (
                      <button className="confirm-delete-project" type="button" onClick={() => void deleteProject(project)}>
                        <Trash2 /> Confirm Delete
                      </button>
                    ) : (
                      <button type="button" onClick={() => setDeletingProjectId(project.id || null)}>
                        <Trash2 /> Delete
                      </button>
                    )}
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
        )}
      </>
    );
  return (
    <>
      <PageHead title="Project Directory" intro="" bar={<div className={`toolbar${selectedIndustry ? " industry-toolbar" : ""}`}>
        <div className="filter-tabs">
          {["Industry", "Available", "Requested"].map((x) => (
            <button
              className={filter === x ? "active" : ""}
              onClick={() => {
                setFilter(x);
                setSelectedIndustry(null);
              }}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        {!selectedIndustry && (
          <div className="admin-project-toolbar-actions">
            <label className="search">
              <Search size={18} />
              <input aria-label="Search projects" placeholder="Search projects" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
            </label>
          </div>
        )}
      </div>} />
      {filter === "Industry" && !selectedIndustry ? (
        <div className="industry-directory" aria-label="Industries">
          {industryGroups.map(([industry, industryProjects], index) => {
            const imageUrl = industryProjects.find((project) => project.industryImageUrl)?.industryImageUrl;
            return (
              <article className="industry-directory-item" key={industry}>
                <button
                  className={`industry-tile ${["teal", "blue", "slate"][index % 3]}${imageUrl ? " has-image" : ""}`}
                  type="button"
                  onClick={() => openIndustry(industry)}
                  aria-label={`Open ${industry} industry`}
                >
                  {imageUrl && <img className="industry-tile-image" src={imageUrl} alt="" />}
                </button>
                <strong className="industry-tile-title">{industry}</strong>
              </article>
            );
          })}
          {industryGroups.length === 0 && <p className="project-directory-empty">No industries match your search.</p>}
        </div>
      ) : filter === "Industry" && selectedIndustry ? (
        <IndustryDetail industry={selectedIndustry} projects={selectedIndustryProjects} isAdmin={false} onSave={saveIndustryDetails} />
      ) : (
      <div className="project-catalog">
        {visibleProjects.map((p, i) => (
          <article className="catalog-row" key={p.slug}>
            <div className={`catalog-visual ${p.tone}`}>{p.imageUrl ? <div className="catalog-visual-image" role="img" aria-label={`${p.name} project`} style={{ backgroundImage: `url(${p.imageUrl})` }} /> : <span>{p.initials}</span>}</div>
            <div>
              <Status tone={p.tone}>{p.status}</Status>
              <h2>{p.name}</h2>
              <p>{p.description}</p>
              <div className="meta-line">
                <span>
                  <Clock3 /> {i === 0 ? "Updated 2 days ago" : "Updated this month"}
                </span>
                <span>
                  <ShieldCheck /> {activeProjectAccess.has(p.membershipStatus || "") ? "Member access" : pendingProjectAccess.has(p.membershipStatus || "") ? "Access requested" : "Preview access"}
                </span>
              </div>
            </div>
            <button className="text-button" onClick={() => openProject(p)}>
              Open project <ArrowRight size={17} />
            </button>
          </article>
        ))}
        {visibleProjects.length === 0 && (
          <p className="project-directory-empty">{filter === "Available" ? "You do not have access to any projects yet." : "You have not requested access to any projects."}</p>
        )}
      </div>
      )}
    </>
  );
}

type AgreementState = {
  configured: boolean;
  environment?: "demo" | "production";
  status: string;
  completedAt?: string | null;
  error?: string;
};
type LegalDocument = {
  id: string;
  fileName: string;
  documentType: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
};
type LegalProjectGroup = {
  id: string;
  project_id: string;
  title: string;
  documents: LegalDocument[];
};

async function memberAuthHeaders() {
  return {};
}

async function projectCatalogRequest() {
  const headers = await memberAuthHeaders();
  const response = await fetch("/api/projects", { cache: "no-store", headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not load projects.");
  return data;
}

async function projectAccessRequest(projectId: string) {
  const headers = await memberAuthHeaders();
  const response = await fetch(`/api/projects/${projectId}/access-request`, {
    method: "POST",
    headers,
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not request project access.");
  return data as { status: string; emailDelivery: string };
}

function AgreementsPage({ isAdmin }: { isAdmin: boolean }) {
  const [agreement, setAgreement] = useState<AgreementState | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadedDocument, setUploadedDocument] = useState<File | null>(null);
  const [isDraggingDocument, setIsDraggingDocument] = useState(false);
  const [legalGroups, setLegalGroups] = useState<LegalProjectGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [groupConfirmed, setGroupConfirmed] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const selectDocument = (file?: File) => {
    if (!file) return;
    setUploadedDocument(file);
    setGroupConfirmed(false);
    setUploadMessage("");
  };
  const loadLegalGroups = async () => {
    const headers = await memberAuthHeaders();
    const response = await fetch("/api/legal", { cache: "no-store", headers });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load project legal groups.");
    setLegalGroups(data.groups || []);
  };
  const loadAgreement = async () => {
    try {
      const headers = await memberAuthHeaders();
      const response = await fetch("/api/agreements", {
        cache: "no-store",
        headers,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error === "UNAUTHENTICATED" ? "Your OSai session could not be verified. Please sign in again." : data.error || "We could not verify your agreement status.");
      setAgreement(data);
    } catch (error) {
      setAgreement({
        configured: true,
        status: "error",
        error: error instanceof Error ? error.message : "We could not verify your agreement status.",
      });
    }
  };
  useEffect(() => {
    void loadAgreement();
    void loadLegalGroups().catch((error) => setUploadMessage(error instanceof Error ? error.message : "Could not load project legal groups."));
  }, []);
  const signAgreement = async () => {
    setBusy(true);
    try {
      const headers = await memberAuthHeaders();
      const response = await fetch("/api/agreements/sign", {
        method: "POST",
        headers,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error === "DOCUSIGN_CONSENT_REQUIRED" ? "DocuSign administrator consent is required before signing can begin." : data.error || "We could not open DocuSign.");
      window.location.assign(data.url);
    } catch (error) {
      setAgreement((current) => ({
        configured: current?.configured ?? true,
        status: "error",
        error: error instanceof Error ? error.message : "We could not open DocuSign.",
      }));
      setBusy(false);
    }
  };
  const signed = agreement?.status === "general_nda_signed";
  const waiting = agreement?.status === "general_nda_sent";
  const isDemo = agreement?.environment === "demo";
  const completed = agreement?.completedAt ? new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(agreement.completedAt)) : "—";
  const bannerTitle = isDemo ? (signed ? "General MNDA test completed" : "Complete the General MNDA test first") : signed ? "Your General MNDA is current" : agreement?.configured === false ? "DocuSign setup is required" : waiting ? "Your General MNDA signature is being verified" : "Complete your General MNDA first";
  const canUseProjectLegalDocuments = isAdmin || signed;
  const selectedGroup = legalGroups.find((group) => group.id === selectedGroupId);
  const uploadLegalDocument = async () => {
    if (!uploadedDocument || !selectedGroup || !groupConfirmed) return;
    setBusy(true);
    setUploadMessage("Uploading document…");
    try {
      const headers = await memberAuthHeaders();
      const form = new FormData();
      form.append("document", uploadedDocument);
      form.append("projectGroupId", selectedGroup.id);
      form.append("confirmedProjectGroupId", selectedGroup.id);
      const response = await fetch("/api/admin/legal/documents", {
        method: "POST",
        headers,
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not upload the legal document.");
      await loadLegalGroups();
      setUploadedDocument(null);
      setSelectedGroupId("");
      setGroupConfirmed(false);
      setUploadMessage("Document uploaded.");
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "Could not upload the legal document.");
    } finally {
      setBusy(false);
    }
  };
  const downloadLegalDocument = async (document: LegalDocument) => {
    if (!canUseProjectLegalDocuments) {
      setUploadMessage("Complete the General MNDA before opening project legal documents.");
      return;
    }
    try {
      const headers = await memberAuthHeaders();
      const response = await fetch(`/api/legal/documents/${document.id}`, {
        headers,
        cache: "no-store",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error === "GENERAL_MNDA_REQUIRED" ? "Complete the General MNDA before opening project legal documents." : "Could not download this document.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = window.document.createElement("a");
      link.href = url;
      link.download = document.fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "Could not download this document.");
    }
  };
  return (
    <>
      <PageHead title="Legal Documents & Agreements" intro="" bar={(
        <div className="data-head legal-document-head">
          <span>Document</span>
          <span>Type</span>
          <span>Effective Date</span>
          <span>Status</span>
          <span />
        </div>
      )} />
      <div className={`info-banner ${signed && !isDemo ? "" : "agreement-action-needed"}`}>
        <ShieldCheck />
        <span>
          <strong>{bannerTitle}</strong>
        </span>
      </div>
      {isAdmin && (
        <>
          <label
            className={`legal-document-upload${isDraggingDocument ? " is-dragging" : ""}`}
            onDragEnter={(event) => {
              event.preventDefault();
              setIsDraggingDocument(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDraggingDocument(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDraggingDocument(false);
              selectDocument(event.dataTransfer.files[0]);
            }}
          >
            <Upload aria-hidden="true" />
            <span>
              <strong>{uploadedDocument ? uploadedDocument.name : "Drag and drop a document here"}</strong>
              <small>{uploadedDocument ? "Document selected" : "or click to upload"}</small>
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => {
                selectDocument(event.target.files?.[0]);
                event.target.value = "";
              }}
              aria-label="Upload a legal document"
            />
          </label>
          {uploadedDocument && (
            <section className="legal-upload-confirmation" aria-labelledby="legal-assignment-title">
              <h2 id="legal-assignment-title">Confirm Project Group Assignment</h2>
              <p>
                <strong>{uploadedDocument.name}</strong> will be stored in the selected project’s Legal group.
              </p>
              <label>
                Project Group
                <select
                  value={selectedGroupId}
                  onChange={(event) => {
                    setSelectedGroupId(event.target.value);
                    setGroupConfirmed(false);
                  }}
                >
                  <option value="">Select a project group</option>
                  {legalGroups.map((group) => (
                    <option value={group.id} key={group.id}>
                      {group.title}
                    </option>
                  ))}
                </select>
              </label>
              {selectedGroup && (
                <label className="legal-assignment-check">
                  <input type="checkbox" checked={groupConfirmed} onChange={(event) => setGroupConfirmed(event.target.checked)} />
                  <span>
                    I confirm this document belongs to <strong>{selectedGroup.title}</strong>.
                  </span>
                </label>
              )}
              <div>
                <button className="agreement-sign-button" type="button" disabled={!selectedGroup || !groupConfirmed || busy} onClick={() => void uploadLegalDocument()}>
                  {busy ? "Uploading…" : "Upload document"}
                </button>
                <button
                  className="plain-button"
                  type="button"
                  onClick={() => {
                    setUploadedDocument(null);
                    setSelectedGroupId("");
                    setGroupConfirmed(false);
                    setUploadMessage("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </section>
          )}
        </>
      )}
      {uploadMessage && (
        <p className="legal-upload-message" role="status">
          {uploadMessage}
        </p>
      )}
      {agreement?.error && (
        <p className="agreement-error" role="alert">
          {agreement.error}
        </p>
      )}
      <div className="data-list legal-document-list">
        <h2 className="legal-document-group-title">Orbit Systems</h2>
        <div className="data-row legal-document-row">
          <span className="title-cell">
            <FileCheck2 />
            <span>
              <strong>{isDemo ? "General MNDA test" : "General MNDA"}</strong>
              <small>Version 1.0 · DocuSign{isDemo ? " sandbox · TEST ONLY" : ""}</small>
            </span>
          </span>
          <span className="legal-document-type">Non-Disclosure Agreement</span>
          <span className="legal-effective-date">{signed ? completed : "—"}</span>
          {agreement === null ? <Status tone="slate">Checking…</Status> : signed ? <Status>{isDemo ? "Test completed" : "Signed"}</Status> : waiting ? <Status tone="blue">{isDemo ? "Test sent" : "Sent"}</Status> : <Status tone="orange">{isDemo ? "Test required" : "Required"}</Status>}
          {signed ? (
            <button className="text-button" onClick={loadAgreement}>
              Refresh status <ChevronRight />
            </button>
          ) : (
            <button className="agreement-sign-button" onClick={signAgreement} disabled={busy || agreement === null || agreement?.configured === false}>
              {busy ? "Opening DocuSign…" : waiting ? "Continue signing" : isDemo ? "Run signing test" : "Review and sign"} <ChevronRight />
            </button>
          )}
        </div>
        {legalGroups.map((group) => (
          <div className="legal-project-group" key={group.id}>
            <h2 className="legal-document-group-title">{group.title}</h2>
            {group.documents.length ? (
              group.documents.map((document) => (
                <div className="data-row legal-document-row" key={document.id}>
                  <span className="title-cell">
                    <FileText />
                    <span>
                      <strong>{document.fileName}</strong>
                      <small>{Math.max(1, Math.round(document.fileSize / 1024))} KB</small>
                    </span>
                  </span>
                  <span className="legal-document-type">{document.documentType}</span>
                  <span className="legal-effective-date">
                    {new Intl.DateTimeFormat("en-US", {
                      dateStyle: "medium",
                    }).format(new Date(document.createdAt))}
                  </span>
                  <Status tone={canUseProjectLegalDocuments ? "teal" : "slate"}>{canUseProjectLegalDocuments ? "Available" : "Locked"}</Status>
                  <button
                    className={`text-button${canUseProjectLegalDocuments ? "" : " legal-document-locked"}`}
                    type="button"
                    disabled={!canUseProjectLegalDocuments}
                    title={canUseProjectLegalDocuments ? `Download ${document.fileName}` : "Complete the General MNDA first"}
                    onClick={() => void downloadLegalDocument(document)}
                  >
                    {canUseProjectLegalDocuments ? "Download" : "Complete General MNDA first"} {canUseProjectLegalDocuments ? <ChevronRight /> : <LockKeyhole />}
                  </button>
                </div>
              ))
            ) : (
              <div className="legal-group-empty">No legal documents have been uploaded for this project.</div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function BetaPage() {
  return (
    <>
      <PageHead title="Beta Programs" intro="Join invited previews and keep track of feedback you’ve shared." />
      <div className="split-feature">
        <div className="feature-copy">
          <Status tone="orange">Invitation</Status>
          <h2>Career Pivot research preview</h2>
          <p>Try an early guided experience and share what helps, what feels unclear, and what you would change.</p>
          <ul>
            <li>
              <CalendarDays /> Invitation expires August 11, 2026
            </li>
            <li>
              <LockKeyhole /> Access is limited to invited participants
            </li>
          </ul>
          <div>
            <button className="primary-button">Review invitation</button>
            <button className="plain-button">Not now</button>
          </div>
        </div>
        <div className="feature-panel">
          <FlaskConical />
          <strong>Your feedback stays connected</strong>
          <p>Submissions remain linked to their original context and are reviewed by the project team.</p>
        </div>
      </div>
      <section className="lower-section">
        <SectionHead title="Your participation" />
        <div className="empty-state">
          <MessageSquareText />
          <h3>No feedback submitted yet</h3>
          <p>Your submissions and their review status will appear here.</p>
        </div>
      </section>
    </>
  );
}

type MemberUpdate = {
  title: string;
  detail: string;
  date: string;
  icon: typeof FileText;
  href: string;
};

function UpdateList({ updates }: { updates: MemberUpdate[] }) {
  return (
    <div className="update-list">
      {updates.map(({ title, detail, date, icon: Icon, href }) => (
        <a href={href} key={title}>
          <span className="mini-icon">
            <Icon />
          </span>
          <span>
            <strong>{title}</strong>
            <small>{detail}</small>
          </span>
          <time>{date}</time>
          <ChevronRight />
        </a>
      ))}
    </div>
  );
}
function UpdatesPage() {
  const [updates, setUpdates] = useState<MemberUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const loadUpdates = async () => {
      try {
        const headers = await memberAuthHeaders();
        const [projectResponse, agreementResponse] = await Promise.all([
          fetch("/api/projects", { cache: "no-store", headers }),
          fetch("/api/agreements", { cache: "no-store", headers }),
        ]);
        const projectData = await projectResponse.json();
        const agreementData = (await agreementResponse.json()) as AgreementState;
        if (!projectResponse.ok) throw new Error(projectData.error || "Could not load your project updates.");
        if (!agreementResponse.ok) throw new Error(agreementData.error || "Could not verify your agreement status.");

        const memberUpdates: MemberUpdate[] = [];
        if (agreementData.status === "general_nda_signed" && agreementData.completedAt) {
          memberUpdates.push({
            title: "General MNDA completed",
            detail: "Your completed agreement is available in Legal.",
            date: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(agreementData.completedAt)),
            icon: FileCheck2,
            href: "/member/legal",
          });
        } else if (agreementData.configured !== false && ["general_nda_pending", "general_nda_sent", "general_nda_expired"].includes(agreementData.status)) {
          memberUpdates.push({
            title: agreementData.status === "general_nda_sent" ? "General MNDA awaiting completion" : "General MNDA requires your signature",
            detail: "Review the current agreement in Legal.",
            date: "Action needed",
            icon: FileCheck2,
            href: "/member/legal",
          });
        }

        for (const project of (projectData.projects || []) as Array<{ slug: string; name: string; membership_status?: string }>) {
          const status = project.membership_status || "";
          if (activeProjectAccess.has(status)) {
            memberUpdates.push({
              title: "Project access available",
              detail: project.name,
              date: "Current",
              icon: FileText,
              href: `/member/projects/${project.slug}`,
            });
          } else if (pendingProjectAccess.has(status)) {
            memberUpdates.push({
              title: "Project access request pending",
              detail: project.name,
              date: "Pending",
              icon: Hourglass,
              href: `/member/projects/${project.slug}`,
            });
          }
        }
        setUpdates(memberUpdates);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Could not load your updates.");
      } finally {
        setLoading(false);
      }
    };
    void loadUpdates();
  }, []);
  return (
    <>
      <PageHead title="Updates" intro="News and changes from the projects and programs you can access." />
      <div className="update-layout">
        <section aria-live="polite">
          {loading ? (
            <div className="empty-state"><Hourglass /><h3>Loading your updates…</h3></div>
          ) : error ? (
            <div className="empty-state"><BookOpen /><h3>Updates are unavailable</h3><p>{error}</p></div>
          ) : updates.length ? (
            <UpdateList updates={updates} />
          ) : (
            <div className="empty-state"><BookOpen /><h3>No updates available</h3><p>Updates for your agreements and authorized projects will appear here.</p></div>
          )}
        </section>
        <aside>
          <h3>Notification settings</h3>
          <p>Choose how OSai sends updates that are available to your account.</p>
          <a className="secondary-button preference-link" href="/member/profile?panel=notifications">
            Manage preferences
          </a>
        </aside>
      </div>
    </>
  );
}
function NotificationsPage() {
  const [read, setRead] = useState<number[]>([]);
  const notes = ["Your beta invitation is ready to review", "Advanced Predictive Data published an update", "Your General NDA was completed"];
  return (
    <>
      <PageHead title="Notifications" intro="Access, agreement, and project activity that needs your attention." />
      <div className="notification-actions">
        <button className="text-button" onClick={() => setRead([0, 1, 2])}>
          <Check /> Mark all as read
        </button>
      </div>
      <div className="notification-list">
        {notes.map((n, i) => (
          <button onClick={() => setRead([...read, i])} className={read.includes(i) ? "read" : ""} key={n}>
            <span className="notice-dot" />
            <span className="mini-icon">{i === 0 ? <FlaskConical /> : i === 1 ? <BookOpen /> : <FileCheck2 />}</span>
            <span>
              <strong>{n}</strong>
              <small>{i === 0 ? "Invitation expires August 11" : i === 1 ? "2 days ago" : "July 18"}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
    </>
  );
}
type ProjectTask = {
  id: string;
  name: string;
  description: string;
  status: "to_do" | "in_progress" | "completed";
  dueDate: string;
};
type StoryBlock = {
  id: string;
  rowId?: string;
  type: "heading" | "paragraph" | "image" | "quote" | "list" | "statistic";
  text?: string;
  imageUrl?: string;
  caption?: string;
  alt?: string;
};

function ProjectStoryReadOnly({ section, blocks }: { section: string; blocks: StoryBlock[] }) {
  const visibleBlocks = blocks.filter((block) => block.type === "image" ? Boolean(block.imageUrl) : Boolean(block.text?.trim()));
  const rows = visibleBlocks.reduce<StoryBlock[][]>((result, block) => {
    const rowKey = block.rowId || block.id;
    const current = result[result.length - 1];
    if (current && (current[0].rowId || current[0].id) === rowKey) current.push(block);
    else result.push([block]);
    return result;
  }, []);
  if (!rows.length) return <p className="member-pitch-subtitle">No {section.toLowerCase()} content has been published for this project.</p>;
  return (
    <div className="member-project-story">
      {rows.map((row) => (
        <div className={`member-project-story-row${row.length === 1 ? " member-project-story-row-single" : ""}`} key={row[0].rowId || row[0].id}>
          {row.map((block) => (
            <article className={`member-project-story-block member-project-story-block-${block.type}`} key={block.id}>
              {block.type === "heading" ? (
                <h2>{block.text}</h2>
              ) : block.type === "paragraph" ? (
                <p>{block.text}</p>
              ) : block.type === "quote" ? (
                <blockquote>{block.text}</blockquote>
              ) : block.type === "list" ? (
                <ul>{(block.text || "").split("\n").filter(Boolean).map((item, index) => <li key={`${block.id}-${index}`}>{item}</li>)}</ul>
              ) : block.type === "statistic" ? (
                <strong>{block.text}</strong>
              ) : (
                <figure>
                  <img src={block.imageUrl} alt={block.alt || ""} />
                  {block.caption ? <figcaption>{block.caption}</figcaption> : null}
                </figure>
              )}
            </article>
          ))}
        </div>
      ))}
    </div>
  );
}
type AdminProject = {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: string;
  access_level: string;
};
type AdminProjectDetail = AdminProject & {
  image_url: string;
  industry: string;
  team_function: ProspectTeamFunction;
  category: string;
  sub_category: string;
  user_goal: number;
  user_actual: number;
  partner_count: number;
  investor_count: number;
  watching_count: number;
  waitlist_count: number;
  cost_budget: number;
  cost_actual: number;
  adoption_rate: number;
  forecast_penetration: number;
  ai_assisted_estimate_hours: number;
  billable_hours: number;
  milestones: Milestone[];
  tasks: ProjectTask[];
  problem_content: StoryBlock[];
  solution_content: StoryBlock[];
  competition_content: StoryBlock[];
  market_content: StoryBlock[];
  business_model_content: StoryBlock[];
  created_at?: string;
};
type UserLegalDocument = { id: string; fileName: string; documentType: string };
type UserProject = {
  id: string;
  name: string;
  role: string;
  status: string;
  legalDocuments: UserLegalDocument[];
};
type AdminProjectOption = { id: string; name: string };
type AdminProfile = {
  auth_user_id: string;
  email: string;
  display_name: string;
  role: AccountRole;
  status: "pending_approval" | "approved" | "declined" | "revoked";
  membership_role: "Administrator" | "Client" | "Site Member" | "Pending Approval" | "Pending Membership" | "Member";
  membership_status: string;
  project_count: number;
  projects: UserProject[];
};
type ProspectToolAssignment = {
  id?: string;
  name: string;
  active: boolean;
  notes: string;
};
type AdminTool = ProspectToolAssignment & {
  id: string;
  canonical_name: string;
  summary: string;
  website_url: string;
  vendor_name: string;
  category: string;
  api_status: "unknown" | "available" | "limited" | "unavailable";
  api_docs_url: string;
  api_auth_method: string;
  api_notes: string;
  pricing_url: string;
  support_url: string;
  security_notes: string;
  is_osai_stack: boolean;
  is_integratable: boolean;
  prospect_count: number;
  active_prospect_count: number;
};
type ToolFormData = {
  name: string; vendorName: string; category: string; websiteUrl: string; summary: string;
  apiStatus: AdminTool["api_status"]; apiDocsUrl: string; apiAuthMethod: string; apiNotes: string;
  pricingUrl: string; supportUrl: string; securityNotes: string; isOsaiStack: boolean; isIntegratable: boolean;
};
const emptyToolForm = (): ToolFormData => ({ name: "", vendorName: "", category: "", websiteUrl: "", summary: "", apiStatus: "unknown", apiDocsUrl: "", apiAuthMethod: "", apiNotes: "", pricingUrl: "", supportUrl: "", securityNotes: "", isOsaiStack: false, isIntegratable: false });
const toolFormFromApi = (tool: AdminTool): ToolFormData => ({ name: tool.name, vendorName: tool.vendor_name || "", category: tool.category || "", websiteUrl: tool.website_url || "", summary: tool.summary || "", apiStatus: tool.api_status || "unknown", apiDocsUrl: tool.api_docs_url || "", apiAuthMethod: tool.api_auth_method || "", apiNotes: tool.api_notes || "", pricingUrl: tool.pricing_url || "", supportUrl: tool.support_url || "", securityNotes: tool.security_notes || "", isOsaiStack: tool.is_osai_stack, isIntegratable: tool.is_integratable });
type AdminProspect = {
  id: string;
  display_name: string;
  contact_title: string;
  company_name: string;
  email: string;
  business_email: string;
  phone: string;
  business_phone: string;
  website_url: string;
  industry: string;
  team_function: ProspectTeamFunction;
  facebook_url: string;
  instagram_url: string;
  linkedin_url: string;
  x_url: string;
  youtube_url: string;
  tiktok_url: string;
  tools: ProspectToolAssignment[];
  status: "new" | "contacted" | "qualified" | "closed" | "discovery" | "qualification" | "solution" | "proposal" | "negotiation" | "won" | "lost";
  engagement_entries: ProspectScoreEntry[];
  idea_entries: ProspectScoreEntry[];
  project_entries: ProspectScoreEntry[];
  opportunity_entries: ProspectOpportunityEntry[];
  problem_statement: string;
  desired_outcomes: string;
  proposed_solution: string;
  ideas: string;
  decision_process: string;
  budget_range: string;
  target_timeline: string;
  next_step: string;
  notes: string;
  created_at: string;
  updated_at: string;
};
const prospectPipelineStageFromLegacyStatus = (status: AdminProspect["status"]): ProspectPipelineStage => {
  if (["qualified", "qualification"].includes(status)) return "qualification";
  if (status === "solution") return "solution";
  if (status === "proposal") return "proposal";
  if (status === "negotiation") return "negotiation";
  if (["won", "lost", "closed"].includes(status)) return "closed";
  return "discovery";
};
type ProspectTaskStatus = "not_started" | "in_progress" | "on_hold" | "cancelled" | "completed";
type ProspectTaskPriority = "high" | "medium" | "low";
type ProspectTaskStage = "discovery" | "qualification" | "solution" | "proposal" | "negotiation" | "closed";
type ProspectTask = {
  id: string;
  due_date: string | null;
  owner_auth_user_id: string | null;
  owner_name: string;
  task_name: string;
  description: string;
  status: ProspectTaskStatus;
  priority: ProspectTaskPriority;
  stage: ProspectTaskStage;
  project_id: string | null;
  project_name: string;
  created_at: string;
  updated_at: string;
};
type ProspectTaskOwner = { auth_user_id: string; display_name: string; email: string };
type ProspectTaskProject = { id: string; name: string };
type ProspectTaskForm = {
  dueDate: string; ownerAuthUserId: string; taskName: string; description: string;
  status: ProspectTaskStatus; priority: ProspectTaskPriority; stage: ProspectTaskStage; projectId: string;
};
const emptyProspectTaskForm = (): ProspectTaskForm => ({ dueDate: "", ownerAuthUserId: "", taskName: "", description: "", status: "not_started", priority: "medium", stage: "discovery", projectId: "" });
type ProspectFormData = {
  displayName: string;
  contactTitle: string;
  companyName: string;
  email: string;
  businessEmail: string;
  phone: string;
  businessPhone: string;
  websiteUrl: string;
  industry: string;
  teamFunction: ProspectTeamFunction;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  xUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  tools: ProspectToolAssignment[];
  status: AdminProspect["status"];
  engagementEntries: ProspectScoreEntry[];
  ideaEntries: ProspectScoreEntry[];
  projectEntries: ProspectScoreEntry[];
  opportunityEntries: ProspectOpportunityEntry[];
  problemStatement: string;
  desiredOutcomes: string;
  proposedSolution: string;
  ideas: string;
  decisionProcess: string;
  budgetRange: string;
  targetTimeline: string;
  nextStep: string;
  notes: string;
};
const emptyProspectForm = (): ProspectFormData => ({
  displayName: "", contactTitle: "", companyName: "", email: "", businessEmail: "", phone: "", businessPhone: "",
  industry: "", teamFunction: "", websiteUrl: "", facebookUrl: "", instagramUrl: "", linkedinUrl: "", xUrl: "", youtubeUrl: "", tiktokUrl: "", tools: [],
  status: "discovery", engagementEntries: [], ideaEntries: [], projectEntries: [], opportunityEntries: [],
  problemStatement: "", desiredOutcomes: "", proposedSolution: "", ideas: "",
  decisionProcess: "", budgetRange: "", targetTimeline: "", nextStep: "", notes: "",
});
const prospectFormFromApi = (prospect: AdminProspect): ProspectFormData => ({
  displayName: prospect.display_name, contactTitle: prospect.contact_title, companyName: prospect.company_name,
  email: prospect.email, businessEmail: prospect.business_email, phone: normalizeUsPhone(prospect.phone) ?? prospect.phone, businessPhone: normalizeUsPhone(prospect.business_phone) ?? prospect.business_phone,
  industry: prospect.industry || "", teamFunction: prospect.team_function || "", websiteUrl: prospect.website_url, facebookUrl: prospect.facebook_url || "", instagramUrl: prospect.instagram_url || "",
  linkedinUrl: prospect.linkedin_url || "", xUrl: prospect.x_url || "", youtubeUrl: prospect.youtube_url || "", tiktokUrl: prospect.tiktok_url || "",
  tools: prospect.tools || [], status: prospect.status,
  engagementEntries: (prospect.engagement_entries || []).map((entry) => ({ ...entry, initiated: entry.initiated || "osai" })),
  ideaEntries: (prospect.idea_entries || []).map((entry) => ({ ...entry, initiated: entry.initiated || "osai" })),
  projectEntries: prospect.project_entries || [],
  opportunityEntries: (prospect.opportunity_entries || []).map((entry) => ({
    ...entry,
    pipelineStage: entry.pipelineStage || prospectPipelineStageFromLegacyStatus(prospect.status),
    ideaDate: entry.ideaDate || "",
    ideaDescription: entry.ideaDescription || "",
    projectDate: entry.projectDate || "",
    completedDate: entry.completedDate || "",
    teamFunction: entry.teamFunction || prospect.team_function || "",
    investmentVisibility: entry.investmentVisibility || "private",
    investorWatching: entry.investorWatching || 0,
    investorCommitted: entry.investorCommitted || 0,
    investmentCommittedDollars: entry.investmentCommittedDollars || 0,
    investmentCommittedPercent: entry.investmentCommittedPercent || 0,
  })),
  problemStatement: prospect.problem_statement,
  desiredOutcomes: prospect.desired_outcomes, proposedSolution: prospect.proposed_solution, ideas: prospect.ideas,
  decisionProcess: prospect.decision_process, budgetRange: prospect.budget_range, targetTimeline: prospect.target_timeline,
  nextStep: prospect.next_step, notes: prospect.notes,
});
const phoneInputProps = {
  type: "tel",
  inputMode: "tel" as const,
  maxLength: 14,
  placeholder: "(386) 555-1212",
  pattern: "\\(\\d{3}\\) \\d{3}-\\d{4}",
  title: "Enter a 10-digit US phone number.",
};
const isActiveUserProject = (project: UserProject) => activeProjectAccess.has(project.status);
const isPendingUserProject = (project: UserProject) => pendingProjectAccess.has(project.status);
async function adminRequest(path: string, init?: RequestInit) {
  const headers = await memberAuthHeaders();
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: {
      ...headers,
      ...(init?.body ? { "content-type": "application/json" } : {}),
    },
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error || "The administrator action failed.");
  return data;
}

async function memberRequest(path: string, init?: RequestInit) {
  const headers = await memberAuthHeaders();
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: { ...headers, ...(init?.body ? { "content-type": "application/json" } : {}) },
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error || "The posting action failed.");
  return data;
}

const socialFields = [
  ["websiteUrl", "Website URL", "example.com or www.example.com"],
  ["facebookUrl", "Facebook", "facebook.com/company"],
  ["instagramUrl", "Instagram", "instagram.com/company"],
  ["linkedinUrl", "LinkedIn", "linkedin.com/company/company"],
  ["xUrl", "X / Twitter", "x.com/company"],
  ["youtubeUrl", "YouTube", "youtube.com/@company"],
  ["tiktokUrl", "TikTok", "tiktok.com/@company"],
] as const;

function SocialFields({ form, setForm }: { form: ProspectFormData; setForm: (next: ProspectFormData | ((current: ProspectFormData) => ProspectFormData)) => void }) {
  return (
    <fieldset>
      <legend>Social</legend>
      <div className="prospect-form-grid prospect-social-grid">
        {socialFields.map(([key, label, placeholder]) => (
          <label className="prospect-social-field" key={key}><span>{label}</span><input aria-label={label} type="text" inputMode="url" maxLength={2048} placeholder={placeholder} autoComplete={key === "websiteUrl" ? "url" : "off"} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} onBlur={() => { const normalized = normalizeWebsiteUrl(form[key]); if (normalized !== null) setForm((current) => ({ ...current, [key]: normalized })); }} /></label>
        ))}
      </div>
    </fieldset>
  );
}

function ProspectToolsEditor({ value, onChange, dictionary }: { value: ProspectToolAssignment[]; onChange: (tools: ProspectToolAssignment[]) => void; dictionary: AdminTool[] }) {
  const update = (index: number, next: Partial<ProspectToolAssignment>) => onChange(value.map((tool, itemIndex) => itemIndex === index ? { ...tool, ...next } : tool));
  return (
    <fieldset>
      <legend>Tools</legend>
      <p className="prospect-fieldset-help">Add products or platforms used by this prospect. New names are added to the shared Tools dictionary.</p>
      <datalist id="tool-dictionary-options">{dictionary.map((tool) => <option value={tool.name} key={tool.id} />)}</datalist>
      <div className="prospect-tool-rows">
        {value.map((tool, index) => (
          <div className="prospect-tool-row" key={`${tool.id || "new"}-${index}`}>
            <label>Tool<input list="tool-dictionary-options" maxLength={120} placeholder="Tool name" value={tool.name} onChange={(event) => update(index, { name: event.target.value })} /></label>
            <label className="prospect-tool-active"><input type="checkbox" checked={tool.active} onChange={(event) => update(index, { active: event.target.checked })} /> Active</label>
            <label>Notes<input maxLength={1000} placeholder="How this prospect uses the tool" value={tool.notes} onChange={(event) => update(index, { notes: event.target.value })} /></label>
            <button type="button" aria-label={`Remove ${tool.name || "tool"}`} onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}><Trash2 /></button>
          </div>
        ))}
      </div>
      <button className="prospect-add-tool" type="button" onClick={() => onChange([...value, { name: "", active: true, notes: "" }])}><Plus /> Add Tool</button>
    </fieldset>
  );
}

function ProspectOpportunityEditor({ value, onChange, projects, onOpenIpAssignments }: { value: ProspectOpportunityEntry[]; onChange: (entries: ProspectOpportunityEntry[]) => void; projects: AdminProjectOption[]; onOpenIpAssignments?: (opportunity: ProspectOpportunityEntry) => void }) {
  const updateOpportunity = (id: string, next: Partial<ProspectOpportunityEntry>) => onChange(value.map((entry) => entry.id === id ? { ...entry, ...next } : entry));
  const addOpportunity = () => onChange([...value, { id: crypto.randomUUID(), pipelineStage: "discovery", ideaDate: new Date().toISOString().slice(0, 10), idea: "", ideaDescription: "", initiated: "osai", tone: 0, teamFunction: "", projectDate: "", completedDate: "", project: "", projectTone: 0, investmentVisibility: "private", investorWatching: 0, investorCommitted: 0, investmentCommittedDollars: 0, investmentCommittedPercent: 0, engagements: [] }]);
  const addEngagement = (opportunity: ProspectOpportunityEntry) => updateOpportunity(opportunity.id, { engagements: [...opportunity.engagements, { id: crypto.randomUUID(), label: "", date: new Date().toISOString().slice(0, 10), initiated: "osai", tone: 0 }] });
  const projectOptions = useMemo(() => [...projects].sort((left, right) => left.name.localeCompare(right.name, undefined, { sensitivity: "base" })), [projects]);
  return (
    <fieldset className="prospect-opportunity-editor">
      <legend>Ideas &amp; Projects</legend>
      <div className="prospect-opportunity-cards">
        {value.map((opportunity, index) => (
          <section className="prospect-opportunity-card" key={opportunity.id}>
            <header>
              <select className="prospect-opportunity-title" aria-label={`Project name ${index + 1}`} value={opportunity.project} onChange={(event) => { const project = event.target.value; updateOpportunity(opportunity.id, { project, projectDate: project ? opportunity.projectDate || new Date().toISOString().slice(0, 10) : "" }); }}>
                <option value="">Project Pending {String(index + 1).padStart(2, "0")}</option>
                {opportunity.project && !projectOptions.some((project) => project.name === opportunity.project) && <option value={opportunity.project}>Legacy: {opportunity.project}</option>}
                {projectOptions.map((project) => <option value={project.name} key={project.id}>{project.name}</option>)}
              </select>
              <button type="button" aria-label={`Delete idea ${index + 1}`} onClick={() => onChange(value.filter((entry) => entry.id !== opportunity.id))}><Trash2 /></button>
            </header>
            <div className="prospect-opportunity-meta-row">
              <select aria-label="Team function" value={opportunity.teamFunction} onChange={(event) => updateOpportunity(opportunity.id, { teamFunction: event.target.value as ProspectTeamFunction })}><option value="">Team function</option>{Object.entries(prospectTeamFunctionLabels).map(([functionValue, label]) => <option value={functionValue} key={functionValue}>{label}</option>)}</select>
              <select aria-label="Initiated by" value={opportunity.initiated} onChange={(event) => updateOpportunity(opportunity.id, { initiated: event.target.value as "client" | "osai" })}><option value="client">Initiated by Client</option><option value="osai">Initiated by OSai</option></select>
              <select aria-label="Idea tone" value={opportunity.tone} onChange={(event) => updateOpportunity(opportunity.id, { tone: Number(event.target.value) as -1 | 0 | 1 })}><option value={1}>Idea tone · 👍 +1</option><option value={0}>Idea tone · Neutral</option><option value={-1}>Idea tone · 👎 −1</option></select>
              <button className="prospect-ip-link" type="button" disabled={!onOpenIpAssignments} title={onOpenIpAssignments ? "Open IP assignment planning" : "Save this contact before opening IP assignments"} onClick={() => onOpenIpAssignments?.(opportunity)}>IP Assignments</button>
            </div>
            <div className="prospect-opportunity-investment-row" title="Internal planning indicators only; not an investment offer or transaction.">
              <select aria-label="Investment access" value={opportunity.investmentVisibility} onChange={(event) => updateOpportunity(opportunity.id, { investmentVisibility: event.target.value as "private" | "open" })}><option value="private">Private</option><option value="open">Open to investors</option></select>
              <input aria-label="Investors watching" type="number" min="0" step="1" placeholder="Watching" value={opportunity.investorWatching || ""} onChange={(event) => updateOpportunity(opportunity.id, { investorWatching: Math.max(0, Number(event.target.value) || 0) })} />
              <input aria-label="Investors committed" type="number" min="0" step="1" placeholder="Committed" value={opportunity.investorCommitted || ""} onChange={(event) => updateOpportunity(opportunity.id, { investorCommitted: Math.max(0, Number(event.target.value) || 0) })} />
              <input aria-label="Total dollars committed" type="number" min="0" step="1" placeholder="Total $" value={opportunity.investmentCommittedDollars || ""} onChange={(event) => updateOpportunity(opportunity.id, { investmentCommittedDollars: Math.max(0, Number(event.target.value) || 0) })} />
              <input aria-label="Total percent committed" type="number" min="0" max="100" step="0.01" placeholder="Total %" value={opportunity.investmentCommittedPercent || ""} onChange={(event) => updateOpportunity(opportunity.id, { investmentCommittedPercent: Math.min(100, Math.max(0, Number(event.target.value) || 0)) })} />
              <select aria-label="Project tone" value={opportunity.projectTone} onChange={(event) => updateOpportunity(opportunity.id, { projectTone: Number(event.target.value) as -1 | 0 | 1 })}><option value={1}>Project tone · 👍 +1</option><option value={0}>Project tone · Neutral</option><option value={-1}>Project tone · 👎 −1</option></select>
            </div>
            <div className="prospect-opportunity-dates-row">
              <div><span>Idea</span><input aria-label="Idea date" type="date" value={opportunity.ideaDate} onChange={(event) => updateOpportunity(opportunity.id, { ideaDate: event.target.value })} /></div>
              <div><span>Project</span><input aria-label="Project date" type="date" value={opportunity.projectDate} onChange={(event) => updateOpportunity(opportunity.id, { projectDate: event.target.value })} /></div>
              <div><span>Completed</span><input aria-label="Completed date" type="date" value={opportunity.completedDate} onChange={(event) => updateOpportunity(opportunity.id, { completedDate: event.target.value })} /></div>
            </div>
            <div className="prospect-opportunity-idea-copy">
              <input aria-label="Idea" maxLength={500} placeholder="Idea" value={opportunity.idea} onChange={(event) => updateOpportunity(opportunity.id, { idea: event.target.value })} />
              <textarea aria-label="Idea description" maxLength={4000} rows={3} placeholder="Description" value={opportunity.ideaDescription} onChange={(event) => updateOpportunity(opportunity.id, { ideaDescription: event.target.value })} />
            </div>
            <div className="prospect-opportunity-engagements">
              {opportunity.engagements.map((engagement, engagementIndex) => (
                <div className="prospect-opportunity-engagement" key={engagement.id}>
                  <input aria-label={`Engagement ${engagementIndex + 1} date`} type="date" value={engagement.date} onChange={(event) => updateOpportunity(opportunity.id, { engagements: opportunity.engagements.map((entry) => entry.id === engagement.id ? { ...entry, date: event.target.value } : entry) })} />
                  <input aria-label={`Engagement ${engagementIndex + 1}`} maxLength={500} placeholder={`Engagement ${String(engagementIndex + 1).padStart(2, "0")}`} value={engagement.label} onChange={(event) => updateOpportunity(opportunity.id, { engagements: opportunity.engagements.map((entry) => entry.id === engagement.id ? { ...entry, label: event.target.value } : entry) })} />
                  <select aria-label={`Engagement ${engagementIndex + 1} initiated by`} value={engagement.initiated || "osai"} onChange={(event) => updateOpportunity(opportunity.id, { engagements: opportunity.engagements.map((entry) => entry.id === engagement.id ? { ...entry, initiated: event.target.value as "client" | "osai" } : entry) })}><option value="client">Client initiated</option><option value="osai">OSai initiated</option></select>
                  <select aria-label={`Engagement ${engagementIndex + 1} tone`} value={engagement.tone} onChange={(event) => updateOpportunity(opportunity.id, { engagements: opportunity.engagements.map((entry) => entry.id === engagement.id ? { ...entry, tone: Number(event.target.value) as -1 | 0 | 1 } : entry) })}><option value={1}>👍 +1</option><option value={0}>Neutral 0</option><option value={-1}>👎 −1</option></select>
                  <button type="button" aria-label={`Delete engagement ${engagementIndex + 1}`} onClick={() => updateOpportunity(opportunity.id, { engagements: opportunity.engagements.filter((entry) => entry.id !== engagement.id) })}><Trash2 /></button>
                </div>
              ))}
              <button className="prospect-add-tool" type="button" onClick={() => addEngagement(opportunity)}><Plus /> Add Engagement</button>
            </div>
          </section>
        ))}
      </div>
      <button className="prospect-add-tool" type="button" onClick={addOpportunity}><Plus /> Add Idea</button>
    </fieldset>
  );
}

const cleanProspectForm = (form: ProspectFormData) => ({
  ...form,
  teamFunction: form.opportunityEntries.find((opportunity) => opportunity.teamFunction)?.teamFunction || "",
  tools: form.tools.filter((tool) => tool.name.trim()),
  engagementEntries: form.engagementEntries.filter((entry) => entry.label.trim()),
  ideaEntries: form.ideaEntries.filter((entry) => entry.label.trim()),
  projectEntries: form.projectEntries.filter((entry) => entry.label.trim()),
  opportunityEntries: form.opportunityEntries.map((opportunity) => ({ ...opportunity, idea: opportunity.idea.trim(), ideaDescription: opportunity.ideaDescription.trim(), project: opportunity.project.trim(), engagements: opportunity.engagements.filter((entry) => entry.label.trim()) })).filter((opportunity) => opportunity.idea || opportunity.project || opportunity.engagements.length),
});

type ProspectView = "directory" | "pipeline" | "team" | "network" | "tasks" | "calendar";
const prospectViews: Array<{ id: ProspectView; label: string }> = [
  { id: "directory", label: "Contact" },
  { id: "pipeline", label: "Pipeline" },
  { id: "team", label: "Team" },
  { id: "network", label: "Network" },
  { id: "tasks", label: "Tasks" },
  { id: "calendar", label: "Calendar" },
];
const prospectPipelineStages: Array<{ label: string; status: ProspectPipelineStage }> = [
  { label: "Discovery", status: "discovery" },
  { label: "Qualification", status: "qualification" },
  { label: "Solution", status: "solution" },
  { label: "Proposal", status: "proposal" },
  { label: "Negotiation", status: "negotiation" },
  { label: "Closed", status: "closed" },
];
function ProspectPipeline({ prospects, onOpen, onMove }: { prospects: AdminProspect[]; onOpen: (prospectId: string) => void; onMove: (prospectId: string, opportunityId: string, stage: ProspectPipelineStage) => Promise<void> }) {
  const [dragging, setDragging] = useState<{ rowId: string; prospectId: string; opportunityId: string } | null>(null);
  const [dropStatus, setDropStatus] = useState<ProspectPipelineStage | null>(null);
  type PipelineRow = { id: string; prospect: AdminProspect; opportunity: ProspectOpportunityEntry };
  const pipelineRows = useMemo<PipelineRow[]>(() => prospects.flatMap<PipelineRow>((prospect) => prospect.opportunity_entries
    .filter((opportunity) => opportunity.idea.trim() || opportunity.project.trim())
    .map((opportunity): PipelineRow => ({ id: `${prospect.id}:${opportunity.id}`, prospect, opportunity }))), [prospects]);
  const countRows = (stages: ProspectPipelineStage[]) => pipelineRows.filter(({ opportunity }) => stages.includes(opportunity.pipelineStage || "discovery")).length;
  const summary = {
    total: pipelineRows.length,
    discovery: countRows(["discovery"]),
    qualification: countRows(["qualification"]),
    inProgress: countRows(["solution", "proposal", "negotiation"]),
    closed: countRows(["closed"]),
  };
  return (
    <section className="prospect-pipeline-body" aria-label="Prospect pipeline">
      <div className="prospect-summary-grid prospect-summary-grid-standard" aria-label="Pipeline summary">
        <article><span>Total Opportunities</span><strong>{summary.total}</strong></article>
        <article><span>Discovery</span><strong>{summary.discovery}</strong></article>
        <article><span>Qualification</span><strong>{summary.qualification}</strong></article>
        <article><span>In Progress</span><strong>{summary.inProgress}</strong></article>
        <article><span>Closed</span><strong>{summary.closed}</strong></article>
      </div>
      <div className="prospect-pipeline" aria-label="Pipeline stages">
      {prospectPipelineStages.map((stage) => {
        const stageRows = pipelineRows.filter(({ opportunity }) => (opportunity.pipelineStage || "discovery") === stage.status);
        return (
          <section className={`prospect-pipeline-stage${dropStatus === stage.status ? " is-drop-target" : ""}`} key={stage.label} onDragEnter={(event) => { event.preventDefault(); setDropStatus(stage.status); }} onDragOver={(event) => event.preventDefault()} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropStatus(null); }} onDrop={(event) => { event.preventDefault(); const item = dragging; setDropStatus(null); setDragging(null); if (item) void onMove(item.prospectId, item.opportunityId, stage.status); }}>
            <header><strong>{stage.label}</strong><span>{stageRows.length}</span></header>
            <div>
              {stageRows.map(({ id, prospect, opportunity }) => {
                const entryLabel = pipelineOpportunityLabel(opportunity);
                return (
                <article className={dragging?.rowId === id ? "is-dragging" : undefined} draggable key={id} onDragStart={(event) => { setDragging({ rowId: id, prospectId: prospect.id, opportunityId: opportunity.id }); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", id); }} onDragEnd={() => { setDragging(null); setDropStatus(null); }}>
                  <button type="button" onClick={() => onOpen(prospect.id)}>
                    <strong>{entryLabel || prospect.display_name}</strong>
                    <span>{entryLabel ? prospect.display_name : prospect.company_name || "Independent prospect"}</span>
                    <small>{entryLabel ? `${opportunity.project ? "Project" : "Idea"}${prospect.company_name ? ` · ${prospect.company_name}` : ""}` : prospect.next_step || "No idea or project"}</small>
                  </button>
                  <label><select aria-label={`Move ${entryLabel || "idea"} to stage`} value={opportunity.pipelineStage || "discovery"} onChange={(event) => void onMove(prospect.id, opportunity.id, event.target.value as ProspectPipelineStage)}>{prospectPipelineStages.map((item) => <option value={item.status} key={item.status}>{item.label}</option>)}</select></label>
                </article>
              );})}
              {!stageRows.length && <p>No prospects</p>}
            </div>
          </section>
        );
      })}
      </div>
    </section>
  );
}

type VentureTeamMember = { id?: string; prospectId?: string; authUserId?: string; name: string; email?: string; teamRole: VentureTeamRole; hierarchyRank: number; decisionAuthority: TeamDecisionAuthority; participationScope: string; proposedOwnershipPercentage: number | null; proposedIpTreatment: TeamIpTreatment };
type VentureTeam = { id: string; source_type: "idea" | "project" | "member_idea"; prospect_id?: string; opportunity_id?: string; project_id?: string; member_idea_id?: string; title: string; decision_structure: string; ownership_notes: string; ip_assignment_notes: string; legal_preparation_notes: string; updated_at: string; members: VentureTeamMember[] };
type TeamData = { teams: VentureTeam[]; sources?: { ideas: Array<{ prospect_id: string; prospect_name: string; opportunity_id: string; title: string }>; projects: Array<{ id: string; title: string }> }; contacts?: Array<{ id: string; name: string; company_name: string; team_function: string }>; profiles?: Array<{ auth_user_id: string; name: string; email: string; role: string }> };

function VentureTeamsPage({ searchQuery = "", onOpen, isAdmin }: { searchQuery?: string; onOpen: (teamId: string, source?: string) => void; isAdmin: boolean }) {
  const [teams, setTeams] = useState<VentureTeam[]>([]);
  const [sources, setSources] = useState<TeamData["sources"]>();
  const [message, setMessage] = useState("Loading teams…");
  const [sort, setSort] = useState<{ key: "type" | "title" | "members" | "owner" | "decision" | "status" | "updated"; direction: "asc" | "desc" }>({ key: "title", direction: "asc" });
  useEffect(() => { adminRequest("/api/teams").then((data: TeamData) => { setTeams(data.teams || []); setSources(data.sources); setMessage(""); }).catch((error) => setMessage(error instanceof Error ? error.message : "Could not load teams.")); }, []);
  const query = searchQuery.trim().toLowerCase();
  const rows = useMemo(() => {
    const prepared = teams.map((team) => {
      const owner = team.members.find((member) => member.teamRole === "primary_owner") || team.members.find((member) => member.teamRole === "co_owner");
      return { id: team.id, source: "", type: team.source_type, title: team.title, members: team.members.length, owner: owner?.name || "—", decision: team.decision_structure || "Not entered", status: "Prepared", updated: team.updated_at };
    });
    if (!isAdmin) return prepared;
    const projects = (sources?.projects || []).filter((project) => !teams.some((team) => team.project_id === project.id)).map((project) => ({ id: `project:${project.id}`, source: `project:${project.id}`, type: "project" as const, title: project.title, members: 0, owner: "—", decision: "Not entered", status: "Not prepared", updated: "" }));
    const ideas = (sources?.ideas || []).filter((idea) => !teams.some((team) => team.prospect_id === idea.prospect_id && team.opportunity_id === idea.opportunity_id)).map((idea) => ({ id: `idea:${idea.prospect_id}:${idea.opportunity_id}`, source: `idea:${idea.prospect_id}:${idea.opportunity_id}`, type: "idea" as const, title: idea.title, members: 0, owner: idea.prospect_name || "—", decision: "Not entered", status: "Not prepared", updated: "" }));
    return [...prepared, ...projects, ...ideas];
  }, [isAdmin, sources, teams]);
  const visible = useMemo(() => rows.filter((row) => !query || [row.type, row.title, row.owner, row.decision, row.status].join(" ").toLowerCase().includes(query)).map((row, index) => ({ row, index })).sort((left, right) => {
    const a = left.row[sort.key];
    const b = right.row[sort.key];
    const comparison = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
    return (comparison || left.index - right.index) * (sort.direction === "asc" ? 1 : -1);
  }).map(({ row }) => row), [query, rows, sort]);
  const summary = useMemo(() => ({
    teams: rows.length,
    projects: rows.filter((row) => row.type === "project").length,
    ideas: rows.filter((row) => row.type === "idea" || row.type === "member_idea").length,
    members: new Set(teams.flatMap((team) => team.members.map((member) => member.prospectId || member.authUserId || member.email || member.name))).size,
    prepared: teams.length,
  }), [rows, teams]);
  const columns = [
    ["type", "Type"], ["title", "Idea / Project"], ["members", "Team Members"], ["owner", "Primary Owner"],
    ["decision", "Decision Structure"], ["status", "Status"], ["updated", "Updated"],
  ] as const;
  const changeSort = (key: typeof sort.key) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  return <section className="venture-teams-body" aria-label="Idea and project teams">
    {message && <p className="profile-message" role="status">{message}</p>}
    <div className="prospect-summary-grid prospect-summary-grid-standard" aria-label="Team directory summary">
      <article><span>Total Teams</span><strong>{summary.teams}</strong></article>
      <article><span>Projects</span><strong>{summary.projects}</strong></article>
      <article><span>Ideas</span><strong>{summary.ideas}</strong></article>
      <article><span>Team Members</span><strong>{summary.members}</strong></article>
      <article><span>Prepared</span><strong>{summary.prepared}</strong></article>
    </div>
    <div className="prospect-team-list" role="region" aria-label="Sortable team directory" tabIndex={0}>
      <table>
        <thead><tr>{columns.map(([key, label]) => <th key={key} aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => changeSort(key)} title={`Sort by ${label}`}>{label}<span aria-hidden="true">{sort.key === key ? (sort.direction === "asc" ? "↑" : "↓") : ""}</span></button></th>)}</tr></thead>
        <tbody>{visible.map((row) => <tr key={row.id} onClick={() => onOpen(row.source ? "new" : row.id, row.source || undefined)}>
          <td>{row.type === "project" ? "Project" : "Idea"}</td>
          <td><button type="button" onClick={(event) => { event.stopPropagation(); onOpen(row.source ? "new" : row.id, row.source || undefined); }}>{row.title}</button></td>
          <td>{row.members}</td><td>{row.owner}</td><td>{row.decision}</td><td>{row.status}</td><td>{row.updated ? formatProspectDate(row.updated) : "—"}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {!message && !visible.length && <p className="project-directory-empty">{isAdmin ? "No Ideas or Projects are available for Team planning." : "You do not have an assigned Idea or Project Team yet."}</p>}
  </section>;
}

type NetworkSortKey = "function" | "relationship" | "name" | "organization" | "title" | "phone" | "email" | "industry" | "updated";
type NetworkRow = { id: string; prospect: AdminProspect; teamFunction: Exclude<ProspectTeamFunction, "">; relationship: string };

function ProspectNetworkPage({ prospects, onOpen }: { prospects: AdminProspect[]; onOpen: (prospectId: string) => void }) {
  const [sort, setSort] = useState<{ key: NetworkSortKey; direction: "asc" | "desc" }>({ key: "name", direction: "asc" });
  const networkRows = useMemo<NetworkRow[]>(() => prospects.flatMap((prospect) => {
    const relationshipRows = prospect.opportunity_entries.flatMap((opportunity) => {
      const teamFunction = opportunity.teamFunction || prospect.team_function;
      return teamFunction && teamFunction !== "internal_team" ? [{ id: `${prospect.id}:${opportunity.id}`, prospect, teamFunction, relationship: opportunity.project || opportunity.idea || "—" } as NetworkRow] : [];
    });
    if (relationshipRows.length) return relationshipRows;
    return prospect.team_function && prospect.team_function !== "internal_team" ? [{ id: prospect.id, prospect, teamFunction: prospect.team_function, relationship: "Legacy contact relationship" } as NetworkRow] : [];
  }), [prospects]);
  const value = (row: NetworkRow, key: NetworkSortKey): string | number => {
    if (key === "function") return prospectTeamFunctionLabels[row.teamFunction] || "Other";
    if (key === "relationship") return row.relationship;
    if (key === "name") return row.prospect.display_name;
    if (key === "organization") return row.prospect.company_name;
    if (key === "title") return row.prospect.contact_title;
    if (key === "phone") return row.prospect.business_phone || row.prospect.phone;
    if (key === "email") return row.prospect.business_email || row.prospect.email;
    if (key === "industry") return row.prospect.industry;
    return new Date(row.prospect.updated_at).getTime();
  };
  const sorted = useMemo(() => networkRows.map((row, index) => ({ row, index })).sort((left, right) => {
    const a = value(left.row, sort.key);
    const b = value(right.row, sort.key);
    const comparison = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
    return (comparison || left.index - right.index) * (sort.direction === "asc" ? 1 : -1);
  }).map(({ row }) => row), [networkRows, sort]);
  const summary = useMemo(() => ({
    total: networkRows.length,
    sales: networkRows.filter((row) => row.teamFunction === "sales_affiliate").length,
    venture: networkRows.filter((row) => row.teamFunction === "venture_partner").length,
    advisors: networkRows.filter((row) => row.teamFunction === "advisor").length,
    delivery: networkRows.filter((row) => row.teamFunction === "delivery_partner").length,
  }), [networkRows]);
  const columns = [
    ["function", "Function"], ["relationship", "Idea / Project"], ["name", "Contact"], ["organization", "Organization"], ["title", "Title / Role"],
    ["phone", "Phone"], ["email", "Email"], ["industry", "Industry"], ["updated", "Updated"],
  ] as const;
  const changeSort = (key: NetworkSortKey) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  return <section className="prospect-network-body" aria-label="OSai relationship network">
    <div className="prospect-summary-grid prospect-summary-grid-standard" aria-label="Network summary">
      <article><span>Total Network</span><strong>{summary.total}</strong></article>
      <article><span>Sales Affiliates</span><strong>{summary.sales}</strong></article>
      <article><span>Venture Partners</span><strong>{summary.venture}</strong></article>
      <article><span>Advisors</span><strong>{summary.advisors}</strong></article>
      <article><span>Delivery Partners</span><strong>{summary.delivery}</strong></article>
    </div>
    <div className="prospect-team-list prospect-network-list" role="region" aria-label="Sortable network directory" tabIndex={0}>
      <table>
        <thead><tr>{columns.map(([key, label]) => <th key={key} aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => changeSort(key)} title={`Sort by ${label}`}>{label}<span aria-hidden="true">{sort.key === key ? (sort.direction === "asc" ? "↑" : "↓") : ""}</span></button></th>)}</tr></thead>
        <tbody>{sorted.map((row) => {
          const { prospect } = row;
          const phone = prospect.business_phone || prospect.phone;
          const email = prospect.business_email || prospect.email;
          return <tr key={row.id} onClick={() => onOpen(prospect.id)}>
            <td>{prospectTeamFunctionLabels[row.teamFunction] || "Other"}</td><td>{row.relationship}</td>
            <td><button type="button" onClick={(event) => { event.stopPropagation(); onOpen(prospect.id); }}>{prospect.display_name}</button></td>
            <td>{prospect.company_name || "—"}</td><td>{prospect.contact_title || "—"}</td><td>{phone || "—"}</td><td>{email || "—"}</td><td>{prospect.industry || "—"}</td><td><time dateTime={prospect.updated_at}>{formatProspectDate(prospect.updated_at)}</time></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {!networkRows.length && <p className="project-directory-empty">No Network contacts found.</p>}
  </section>;
}

type VentureTeamMemberForm = { identity: string; teamRole: VentureTeamRole; hierarchyRank: number; decisionAuthority: TeamDecisionAuthority; participationScope: string; proposedOwnershipPercentage: string; proposedIpTreatment: TeamIpTreatment };
const newVentureTeamMember = (): VentureTeamMemberForm => ({ identity: "", teamRole: "participant", hierarchyRank: 1, decisionAuthority: "consult", participationScope: "", proposedOwnershipPercentage: "", proposedIpTreatment: "to_be_determined" });

function VentureTeamDetailPage({ teamId, isAdmin, onBack, onSaved }: { teamId: string; isAdmin: boolean; onBack: () => void; onSaved: (id: string) => void }) {
  const [data, setData] = useState<TeamData>({ teams: [] });
  const [source, setSource] = useState("");
  const [members, setMembers] = useState<VentureTeamMemberForm[]>([]);
  const [decisionStructure, setDecisionStructure] = useState("");
  const [ownershipNotes, setOwnershipNotes] = useState("");
  const [ipAssignmentNotes, setIpAssignmentNotes] = useState("");
  const [legalPreparationNotes, setLegalPreparationNotes] = useState("");
  const [message, setMessage] = useState("Loading team…");
  const [saving, setSaving] = useState(false);
  const team = data.teams.find((item) => item.id === teamId);
  useEffect(() => {
    adminRequest("/api/teams").then((result: TeamData) => {
      setData(result);
      const current = result.teams.find((item) => item.id === teamId);
      if (current) {
        setSource(current.source_type === "project" ? `project:${current.project_id}` : current.source_type === "member_idea" ? `member_idea:${current.member_idea_id}` : `idea:${current.prospect_id}:${current.opportunity_id}`);
        setDecisionStructure(current.decision_structure || ""); setOwnershipNotes(current.ownership_notes || ""); setIpAssignmentNotes(current.ip_assignment_notes || ""); setLegalPreparationNotes(current.legal_preparation_notes || "");
        setMembers(current.members.map((member) => ({ identity: member.prospectId ? `prospect:${member.prospectId}` : `profile:${member.authUserId}`, teamRole: member.teamRole, hierarchyRank: member.hierarchyRank, decisionAuthority: member.decisionAuthority, participationScope: member.participationScope || "", proposedOwnershipPercentage: member.proposedOwnershipPercentage === null ? "" : String(member.proposedOwnershipPercentage), proposedIpTreatment: member.proposedIpTreatment })));
      }
      if (!current && teamId === "new") setSource(new URLSearchParams(window.location.search).get("source") || "");
      setMessage(current || teamId === "new" ? "" : "Team not found.");
    }).catch((error) => setMessage(error instanceof Error ? error.message : "Could not load team."));
  }, [teamId]);
  const sourceOptions = [
    ...(data.sources?.ideas || []).map((idea) => ({ value: `idea:${idea.prospect_id}:${idea.opportunity_id}`, label: `Idea · ${idea.title} · ${idea.prospect_name}` })),
    ...(data.sources?.projects || []).map((project) => ({ value: `project:${project.id}`, label: `Project · ${project.title}` })),
    ...(team ? [{ value: team.source_type === "project" ? `project:${team.project_id}` : team.source_type === "member_idea" ? `member_idea:${team.member_idea_id}` : `idea:${team.prospect_id}:${team.opportunity_id}`, label: `${team.source_type === "project" ? "Project" : "Idea"} · ${team.title}` }] : []),
  ];
  const selectedSource = sourceOptions.find((option) => option.value === source);
  const identityOptions = [
    ...(data.contacts || []).map((contact) => ({ value: `prospect:${contact.id}`, label: `${contact.name}${contact.company_name ? ` · ${contact.company_name}` : ""}` })),
    ...(data.profiles || []).map((profile) => ({ value: `profile:${profile.auth_user_id}`, label: `${profile.name} · OSai ${profile.role}` })),
    ...(!data.contacts && !data.profiles && team ? team.members.map((member) => ({ value: member.prospectId ? `prospect:${member.prospectId}` : `profile:${member.authUserId}`, label: member.name })) : []),
  ];
  const updateMember = (index: number, patch: Partial<VentureTeamMemberForm>) => setMembers((current) => current.map((member, memberIndex) => memberIndex === index ? { ...member, ...patch } : member));
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!isAdmin || !source || members.some((member) => !member.identity)) return;
    setSaving(true); setMessage("");
    try {
      const [kind, first, second] = source.split(":");
      const payload = { sourceType: kind, prospectId: kind === "idea" ? first : undefined, opportunityId: kind === "idea" ? second : undefined, projectId: kind === "project" ? first : undefined, title: selectedSource?.label.replace(/^(Idea|Project) · /, "").split(" · ")[0] || team?.title || "Team", decisionStructure, ownershipNotes, ipAssignmentNotes, legalPreparationNotes, members: members.map((member) => { const [identityType, identityId] = member.identity.split(":"); return { prospectId: identityType === "prospect" ? identityId : undefined, authUserId: identityType === "profile" ? identityId : undefined, teamRole: member.teamRole, hierarchyRank: member.hierarchyRank, decisionAuthority: member.decisionAuthority, participationScope: member.participationScope, proposedOwnershipPercentage: member.proposedOwnershipPercentage === "" ? null : Number(member.proposedOwnershipPercentage), proposedIpTreatment: member.proposedIpTreatment }; }) };
      const result = await adminRequest(teamId === "new" ? "/api/teams" : `/api/teams/${teamId}`, { method: teamId === "new" ? "POST" : "PATCH", body: JSON.stringify(payload) });
      setMessage("Team planning details saved."); if (teamId === "new") onSaved(result.id);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save team."); } finally { setSaving(false); }
  };
  return <>
    <PageHead title={team?.title || "Team Details"} intro="" />
    <button className="back-link" type="button" onClick={onBack}><ArrowLeft /> Teams</button>
    <form className="venture-team-form" onSubmit={save}>
      <p className="venture-team-legal-note"><ShieldCheck /> Planning data only. Ownership and IP entries are proposed inputs for counsel and do not create or execute legal rights.</p>
      <fieldset disabled={!isAdmin}><legend>Idea or Project</legend>
        <label>Team source<select required value={source} disabled={teamId !== "new"} onChange={(event) => setSource(event.target.value)}><option value="">Select an Idea or Project</option>{sourceOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
      </fieldset>
      <fieldset disabled={!isAdmin}><legend>Team Members</legend>
        <div className="venture-team-members">{members.map((member, index) => <article key={`${member.identity}:${index}`}>
          <label>Person<select required value={member.identity} onChange={(event) => updateMember(index, { identity: event.target.value })}><option value="">Select a Directory contact or member</option>{identityOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
          <label>Team / ownership role<select value={member.teamRole} onChange={(event) => updateMember(index, { teamRole: event.target.value as VentureTeamRole })}>{Object.entries(teamRoleLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <label>Hierarchy rank<input type="number" min="1" max="100" value={member.hierarchyRank} onChange={(event) => updateMember(index, { hierarchyRank: Number(event.target.value) })} /></label>
          <label>Decision authority<select value={member.decisionAuthority} onChange={(event) => updateMember(index, { decisionAuthority: event.target.value as TeamDecisionAuthority })}>{Object.entries(teamDecisionAuthorityLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <label>Proposed ownership %<input type="number" min="0" max="100" step="0.01" value={member.proposedOwnershipPercentage} onChange={(event) => updateMember(index, { proposedOwnershipPercentage: event.target.value })} /></label>
          <label>Proposed IP treatment<select value={member.proposedIpTreatment} onChange={(event) => updateMember(index, { proposedIpTreatment: event.target.value as TeamIpTreatment })}>{Object.entries(teamIpTreatmentLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <label className="venture-team-scope">Participation scope<textarea rows={3} maxLength={4000} placeholder="Describe how this person participates in this specific Idea or Project." value={member.participationScope} onChange={(event) => updateMember(index, { participationScope: event.target.value })} /></label>
          {isAdmin && <button type="button" aria-label="Remove team member" onClick={() => setMembers((current) => current.filter((_, memberIndex) => memberIndex !== index))}><Trash2 /></button>}
        </article>)}</div>
        {isAdmin && <button className="prospect-add-tool" type="button" onClick={() => setMembers((current) => [...current, newVentureTeamMember()])}><Plus /> Add Team Member</button>}
      </fieldset>
      <fieldset disabled={!isAdmin}><legend>Ownership, Decisions &amp; Legal Preparation</legend><div className="venture-team-notes">
        <label>Decision hierarchy<textarea rows={4} maxLength={8000} value={decisionStructure} onChange={(event) => setDecisionStructure(event.target.value)} /></label>
        <label>Ownership structure notes<textarea rows={4} maxLength={8000} value={ownershipNotes} onChange={(event) => setOwnershipNotes(event.target.value)} /></label>
        <label>Proposed IP assignment notes<textarea rows={4} maxLength={8000} value={ipAssignmentNotes} onChange={(event) => setIpAssignmentNotes(event.target.value)} /></label>
        <label>Future legal-document preparation<textarea rows={4} maxLength={8000} value={legalPreparationNotes} onChange={(event) => setLegalPreparationNotes(event.target.value)} /></label>
      </div></fieldset>
      {message && <p className="profile-message" role="status">{message}</p>}
      {isAdmin && <div className="prospect-form-actions"><button type="submit" disabled={saving || !source}>{saving ? "Saving…" : "Save Team Details"}</button></div>}
    </form>
  </>;
}

type ProspectTaskSortKey = "due" | "owner" | "task" | "status" | "priority" | "stage" | "project";
const taskStatusLabels: Record<ProspectTaskStatus, string> = { not_started: "Not Started", in_progress: "In Progress", on_hold: "On Hold", cancelled: "Cancelled", completed: "Completed" };
const taskPriorityLabels: Record<ProspectTaskPriority, string> = { high: "High", medium: "Medium", low: "Low" };
const taskStageLabels: Record<ProspectTaskStage, string> = { discovery: "Discovery", qualification: "Qualification", solution: "Solution", proposal: "Proposal", negotiation: "Negotiation", closed: "Closed" };

type ProspectTaskDisplayRow = ProspectTask & { source: "task" | "engagement"; prospectId?: string };
const prospectStageForTask = (status: AdminProspect["status"]): ProspectTaskStage => status === "qualification" || status === "qualified" ? "qualification" : status === "solution" ? "solution" : status === "proposal" ? "proposal" : status === "negotiation" ? "negotiation" : ["won", "lost", "closed"].includes(status) ? "closed" : "discovery";

function ProspectTasks({ searchQuery, prospects, onOpen }: { searchQuery: string; prospects: AdminProspect[]; onOpen: (prospectId: string) => void }) {
  const [tasks, setTasks] = useState<ProspectTask[]>([]);
  const [owners, setOwners] = useState<ProspectTaskOwner[]>([]);
  const [projects, setProjects] = useState<ProspectTaskProject[]>([]);
  const [sort, setSort] = useState<{ key: ProspectTaskSortKey; direction: "asc" | "desc" }>({ key: "due", direction: "asc" });
  const [form, setForm] = useState<ProspectTaskForm>(emptyProspectTaskForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("Loading tasks…");
  const load = useCallback(async () => {
    try {
      const data = await adminRequest("/api/admin/prospect-tasks");
      setTasks(data.tasks); setOwners(data.owners); setProjects(data.projects); setMessage("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load tasks."); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const engagementRows = useMemo<ProspectTaskDisplayRow[]>(() => prospects.flatMap((prospect) => prospect.opportunity_entries.flatMap((opportunity) => opportunity.engagements.map((engagement) => ({ id: `engagement:${prospect.id}:${opportunity.id}:${engagement.id}`, due_date: engagement.date || null, owner_auth_user_id: null, owner_name: prospect.display_name, task_name: engagement.label, description: `Engagement · ${opportunity.project || opportunity.idea || prospect.display_name}`, status: "completed" as const, priority: "low" as const, stage: prospectStageForTask(prospect.status), project_id: null, project_name: opportunity.project, created_at: engagement.date || prospect.created_at, updated_at: engagement.date || prospect.updated_at, source: "engagement" as const, prospectId: prospect.id })))), [prospects]);
  const taskRows = useMemo<ProspectTaskDisplayRow[]>(() => tasks.map((task) => ({ ...task, source: "task" as const })), [tasks]);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visible = [...taskRows, ...engagementRows].filter((task) => !normalizedQuery || [task.owner_name, task.task_name, task.description, task.status, task.priority, task.stage, task.project_name, task.source].join(" ").toLowerCase().includes(normalizedQuery));
  const sortValue = (task: ProspectTaskDisplayRow, key: ProspectTaskSortKey) => {
    if (key === "due") {
      const dateValue = prospectTaskDateValue(task.due_date);
      return dateValue ? Date.parse(`${dateValue}T12:00:00`) : Number.MAX_SAFE_INTEGER;
    }
    if (key === "owner") return task.owner_name;
    if (key === "task") return task.task_name;
    if (key === "project") return task.project_name;
    return task[key];
  };
  const sorted = useMemo(() => visible.map((task, index) => ({ task, index })).sort((left, right) => {
    const a = sortValue(left.task, sort.key); const b = sortValue(right.task, sort.key);
    const comparison = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
    return (comparison || left.index - right.index) * (sort.direction === "asc" ? 1 : -1);
  }).map(({ task }) => task), [visible, sort]);
  const visibleTasks = visible.filter((task) => task.source === "task");
  const summary = useMemo(() => ({
    total: visibleTasks.length,
    notStarted: visibleTasks.filter((task) => task.status === "not_started").length,
    inProgress: visibleTasks.filter((task) => task.status === "in_progress").length,
    onHold: visibleTasks.filter((task) => task.status === "on_hold").length,
    completed: visibleTasks.filter((task) => task.status === "completed").length,
  }), [visibleTasks]);
  const changeSort = (key: ProspectTaskSortKey) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  const openNew = () => { setEditingId(null); setForm(emptyProspectTaskForm()); setShowForm(true); setMessage(""); };
  const openEdit = (task: ProspectTask) => { setEditingId(task.id); setForm({ dueDate: prospectTaskDateValue(task.due_date), ownerAuthUserId: task.owner_auth_user_id || "", taskName: task.task_name, description: task.description, status: task.status, priority: task.priority, stage: task.stage, projectId: task.project_id || "" }); setShowForm(true); setMessage(""); };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      await adminRequest(editingId ? `/api/admin/prospect-tasks/${editingId}` : "/api/admin/prospect-tasks", { method: editingId ? "PATCH" : "POST", body: JSON.stringify(form) });
      setShowForm(false); setEditingId(null); setForm(emptyProspectTaskForm()); await load(); setMessage(editingId ? "Task updated." : "Task added.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save the task."); }
    finally { setSaving(false); }
  };
  const columns: Array<{ key: ProspectTaskSortKey; label: string }> = [{ key: "due", label: "Due" }, { key: "owner", label: "Owner" }, { key: "task", label: "Task" }, { key: "status", label: "Status" }, { key: "priority", label: "Priority" }, { key: "stage", label: "Stage" }, { key: "project", label: "Project" }];
  return (
    <section className="prospect-tasks-page" aria-label="Prospect tasks">
      <div className="prospect-directory-actions prospect-task-actions"><button type="button" onClick={showForm ? () => setShowForm(false) : openNew}>{showForm ? <X /> : <Plus />}{showForm ? "Cancel" : "Task"}</button></div>
      <div className="prospect-directory-view-body">
      {showForm && <form className="prospect-task-form" onSubmit={submit}>
        <label>Due<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
        <label>Owner<select value={form.ownerAuthUserId} onChange={(event) => setForm({ ...form, ownerAuthUserId: event.target.value })}><option value="">Unassigned</option>{owners.map((owner) => <option value={owner.auth_user_id} key={owner.auth_user_id}>{owner.display_name || owner.email}</option>)}</select></label>
        <label>Task<input required maxLength={240} value={form.taskName} onChange={(event) => setForm({ ...form, taskName: event.target.value })} /></label>
        <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as ProspectTaskStatus })}>{Object.entries(taskStatusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label>Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as ProspectTaskPriority })}>{Object.entries(taskPriorityLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label>Stage<select value={form.stage} onChange={(event) => setForm({ ...form, stage: event.target.value as ProspectTaskStage })}>{Object.entries(taskStageLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label>Project<select value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}><option value="">No project</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>
        <label className="prospect-task-description">Description<textarea rows={4} maxLength={4000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <div className="prospect-task-form-actions"><button type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save Task" : "Add Task"}</button></div>
      </form>}
      {message && <p className="profile-message" role="status">{message}</p>}
      <div className="prospect-summary-grid prospect-summary-grid-standard" aria-label="Task summary">
        <article><span>Total Tasks</span><strong>{summary.total}</strong></article>
        <article><span>Not Started</span><strong>{summary.notStarted}</strong></article>
        <article><span>In Progress</span><strong>{summary.inProgress}</strong></article>
        <article><span>On Hold</span><strong>{summary.onHold}</strong></article>
        <article><span>Completed</span><strong>{summary.completed}</strong></article>
      </div>
      <div className="prospect-task-list" role="region" aria-label="Sortable task list" tabIndex={0}>
        <table><thead><tr>{columns.map(({ key, label }) => <th key={key} aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => changeSort(key)}>{label}<span aria-hidden="true">{sort.key === key ? sort.direction === "asc" ? "↑" : "↓" : ""}</span></button></th>)}</tr></thead>
          <tbody>{sorted.map((task) => <tr key={task.id} onClick={() => task.source === "engagement" && task.prospectId ? onOpen(task.prospectId) : openEdit(task)}>
            <td>{prospectTaskDateValue(task.due_date) ? <time dateTime={prospectTaskDateValue(task.due_date)}>{formatProspectTaskDate(task.due_date)}</time> : "—"}</td>
            <td>{task.owner_name || "Unassigned"}</td><td><button type="button" title={task.description || task.task_name} onClick={(event) => { event.stopPropagation(); if (task.source === "engagement" && task.prospectId) onOpen(task.prospectId); else openEdit(task); }}>{task.source === "engagement" ? `Engagement · ${task.task_name}` : task.task_name}</button></td>
            <td>{taskStatusLabels[task.status]}</td><td><span className={`task-priority task-priority-${task.priority}`}>{taskPriorityLabels[task.priority]}</span></td><td>{taskStageLabels[task.stage]}</td><td>{task.project_name || "—"}</td>
          </tr>)}</tbody></table>
        {!sorted.length && !message && <p className="project-directory-empty">No tasks found.</p>}
      </div>
      </div>
    </section>
  );
}

type CalendarView = "month" | "week" | "day" | "agenda";
type ManualCalendarEvent = { id: string; event_type: CalendarEventType; title: string; event_date: string; start_time: string; end_time: string; all_day: boolean; owner_auth_user_id: string | null; owner_name: string; prospect_id: string | null; prospect_name: string; project_id: string | null; project_name: string; opportunity_id: string; stage: CalendarEventStage; location: string; description: string; status: CalendarEventStatus; reminder_minutes: number | null };
type CalendarFeedEntry = { id: string; source: "task" | "engagement" | "event"; title: string; date: string; time: string; owner: string; project: string; contact: string; prospectId: string; stage: string; status: string; eventType: string; detail: string };
type CalendarEventForm = { eventType: CalendarEventType; title: string; eventDate: string; startTime: string; endTime: string; allDay: boolean; ownerAuthUserId: string; prospectId: string; projectId: string; opportunityId: string; stage: CalendarEventStage; location: string; description: string; status: CalendarEventStatus; reminderMinutes: string };
const calendarEventTypeLabels: Record<CalendarEventType, string> = { meeting: "Meeting", call: "Call", visit: "Visit", follow_up: "Follow-up", deadline: "Deadline", milestone: "Milestone", other: "Other" };
const calendarEventStatusLabels: Record<CalendarEventStatus, string> = { scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled" };
const emptyCalendarEventForm = (date = ""): CalendarEventForm => ({ eventType: "meeting", title: "", eventDate: date, startTime: "", endTime: "", allDay: false, ownerAuthUserId: "", prospectId: "", projectId: "", opportunityId: "", stage: "discovery", location: "", description: "", status: "scheduled", reminderMinutes: "" });
const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const calendarDate = (value: string) => new Date(`${value}T12:00:00`);

function ProspectCalendar({ prospects, onOpen, searchQuery }: { prospects: AdminProspect[]; onOpen: (prospectId: string) => void; searchQuery: string }) {
  const [anchor, setAnchor] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>("month");
  const [tasks, setTasks] = useState<ProspectTask[]>([]);
  const [events, setEvents] = useState<ManualCalendarEvent[]>([]);
  const [owners, setOwners] = useState<ProspectTaskOwner[]>([]);
  const [projects, setProjects] = useState<ProspectTaskProject[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CalendarEventForm>(() => emptyCalendarEventForm(localDateKey(new Date())));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("Loading calendar…");
  const [typeFilter, setTypeFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const load = useCallback(async () => {
    try {
      const [taskData, eventData] = await Promise.all([adminRequest("/api/admin/prospect-tasks"), adminRequest("/api/admin/calendar-events")]);
      setTasks(taskData.tasks || []); setEvents(eventData.events || []); setOwners(eventData.owners || taskData.owners || []); setProjects(eventData.projects || taskData.projects || []); setMessage("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load the calendar."); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const feed = useMemo<CalendarFeedEntry[]>(() => {
    const taskEntries = tasks.filter((task) => prospectTaskDateValue(task.due_date)).map((task) => ({ id: `task:${task.id}`, source: "task" as const, title: task.task_name, date: prospectTaskDateValue(task.due_date), time: "", owner: task.owner_name, project: task.project_name, contact: "", prospectId: "", stage: task.stage, status: task.status, eventType: "task", detail: task.description }));
    const engagementEntries = prospects.flatMap((prospect) => prospect.opportunity_entries.flatMap((opportunity) => opportunity.engagements.filter((engagement) => engagement.date).map((engagement) => ({ id: `engagement:${prospect.id}:${opportunity.id}:${engagement.id}`, source: "engagement" as const, title: engagement.label, date: engagement.date, time: "", owner: "", project: opportunity.project, contact: prospect.display_name, prospectId: prospect.id, stage: opportunity.pipelineStage || "discovery", status: "completed", eventType: "engagement", detail: opportunity.project || opportunity.idea }))));
    const manualEntries = events.map((event) => ({ id: `event:${event.id}`, source: "event" as const, title: event.title, date: event.event_date, time: event.start_time || "", owner: event.owner_name, project: event.project_name, contact: event.prospect_name, prospectId: event.prospect_id || "", stage: event.stage, status: event.status, eventType: event.event_type, detail: event.description || event.location }));
    return [...taskEntries, ...engagementEntries, ...manualEntries].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [events, prospects, tasks]);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visible = useMemo(() => feed.filter((entry) => (!normalizedQuery || [entry.title, entry.owner, entry.project, entry.contact, entry.detail, entry.stage, entry.status, entry.eventType].join(" ").toLowerCase().includes(normalizedQuery)) && (typeFilter === "all" || entry.eventType === typeFilter || entry.source === typeFilter) && (ownerFilter === "all" || entry.owner === ownerFilter) && (projectFilter === "all" || entry.project === projectFilter) && (stageFilter === "all" || entry.stage === stageFilter) && (statusFilter === "all" || entry.status === statusFilter)), [feed, normalizedQuery, ownerFilter, projectFilter, stageFilter, statusFilter, typeFilter]);
  const todayKey = localDateKey(new Date());
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const monthEnd = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const selectedStart = view === "month" ? localDateKey(monthStart) : view === "week" ? localDateKey(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - anchor.getDay())) : localDateKey(anchor);
  const selectedEnd = view === "month" ? localDateKey(monthEnd) : view === "week" ? localDateKey(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - anchor.getDay() + 6)) : view === "day" ? localDateKey(anchor) : "9999-12-31";
  const rangeEntries = visible.filter((entry) => entry.date >= selectedStart && entry.date <= selectedEnd);
  const summary = { upcoming: visible.filter((entry) => entry.date >= todayKey && entry.status !== "cancelled").length, overdue: visible.filter((entry) => entry.date < todayKey && !["completed", "cancelled"].includes(entry.status)).length, tasks: visible.filter((entry) => entry.source === "task").length, engagements: visible.filter((entry) => entry.source === "engagement").length, events: visible.filter((entry) => entry.source === "event").length };
  const startOffset = monthStart.getDay();
  const dayCount = monthEnd.getDate();
  const monthCells = Array.from({ length: Math.ceil((startOffset + dayCount) / 7) * 7 }, (_, index) => index - startOffset + 1);
  const weekDays = Array.from({ length: 7 }, (_, index) => new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - anchor.getDay() + index));
  const label = view === "month" ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(anchor) : view === "week" ? `${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(weekDays[0])} – ${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(weekDays[6])}` : new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(anchor);
  const move = (direction: number) => setAnchor((current) => view === "month" ? new Date(current.getFullYear(), current.getMonth() + direction, 1) : new Date(current.getFullYear(), current.getMonth(), current.getDate() + direction * (view === "week" ? 7 : 1)));
  const openEntry = (entry: CalendarFeedEntry) => {
    if (entry.source === "event") {
      const item = events.find((event) => `event:${event.id}` === entry.id);
      if (!item) return;
      setEditingId(item.id); setShowForm(true); setForm({ eventType: item.event_type, title: item.title, eventDate: item.event_date, startTime: item.start_time || "", endTime: item.end_time || "", allDay: item.all_day, ownerAuthUserId: item.owner_auth_user_id || "", prospectId: item.prospect_id || "", projectId: item.project_id || "", opportunityId: item.opportunity_id || "", stage: item.stage, location: item.location, description: item.description, status: item.status, reminderMinutes: item.reminder_minutes === null ? "" : String(item.reminder_minutes) }); setMessage(""); window.scrollTo({ top: 0, behavior: "smooth" }); return;
    }
    if (entry.prospectId) onOpen(entry.prospectId); else if (entry.source === "task") setMessage("Open this task from the Tasks page to edit it.");
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setMessage("");
    try { await adminRequest(editingId ? `/api/admin/calendar-events/${editingId}` : "/api/admin/calendar-events", { method: editingId ? "PATCH" : "POST", body: JSON.stringify({ ...form, reminderMinutes: form.reminderMinutes ? Number(form.reminderMinutes) : null }) }); setShowForm(false); setEditingId(null); setForm(emptyCalendarEventForm(localDateKey(anchor))); await load(); setMessage(editingId ? "Event updated." : "Event added."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not add the event."); }
    finally { setSaving(false); }
  };
  const opportunities = form.prospectId ? prospects.find((prospect) => prospect.id === form.prospectId)?.opportunity_entries || [] : [];
  const renderEntry = (entry: CalendarFeedEntry) => <button className={`calendar-entry calendar-entry-${entry.source}`} type="button" key={entry.id} onClick={() => openEntry(entry)} title={[entry.title, entry.contact, entry.project].filter(Boolean).join(" · ")}><strong>{entry.time ? `${entry.time} ` : ""}{entry.title}</strong><span>{entry.contact || entry.project || entry.owner}</span></button>;
  return <section className="prospect-calendar-page" aria-label="Directory calendar">
    <div className="prospect-directory-actions prospect-calendar-actions"><button type="button" onClick={() => { setShowForm((current) => !current); setEditingId(null); setForm(emptyCalendarEventForm(localDateKey(anchor))); }}>{showForm ? <X /> : <Plus />}{showForm ? "Cancel" : "Event"}</button></div>
    <div className="prospect-directory-view-body">
    {showForm && <form className="prospect-calendar-form" onSubmit={submit}>
      <label>Type<select value={form.eventType} onChange={(event) => setForm({ ...form, eventType: event.target.value as CalendarEventType })}>{calendarEventTypes.map((type) => <option value={type} key={type}>{calendarEventTypeLabels[type]}</option>)}</select></label>
      <label>Title<input required maxLength={240} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
      <label>Date<input required type="date" value={form.eventDate} onChange={(event) => setForm({ ...form, eventDate: event.target.value })} /></label>
      <label className="calendar-all-day"><input type="checkbox" checked={form.allDay} onChange={(event) => setForm({ ...form, allDay: event.target.checked })} /> All day</label>
      <label>Start<input type="time" disabled={form.allDay} value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></label>
      <label>End<input type="time" disabled={form.allDay} value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} /></label>
      <label>Owner<select value={form.ownerAuthUserId} onChange={(event) => setForm({ ...form, ownerAuthUserId: event.target.value })}><option value="">Unassigned</option>{owners.map((owner) => <option value={owner.auth_user_id} key={owner.auth_user_id}>{owner.display_name || owner.email}</option>)}</select></label>
      <label>Contact<select value={form.prospectId} onChange={(event) => setForm({ ...form, prospectId: event.target.value, opportunityId: "" })}><option value="">No contact</option>{prospects.map((prospect) => <option value={prospect.id} key={prospect.id}>{prospect.display_name}</option>)}</select></label>
      <label>Idea / Project<select value={form.opportunityId} onChange={(event) => { const opportunity = opportunities.find((entry) => entry.id === event.target.value); setForm({ ...form, opportunityId: event.target.value, projectId: projects.find((project) => project.name === opportunity?.project)?.id || "" }); }}><option value="">None</option>{opportunities.map((opportunity) => <option value={opportunity.id} key={opportunity.id}>{opportunity.project || opportunity.idea}</option>)}</select></label>
      <label>Project<select value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}><option value="">No project</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>
      <label>Stage<select value={form.stage} onChange={(event) => setForm({ ...form, stage: event.target.value as CalendarEventStage })}>{calendarEventStages.map((stage) => <option value={stage} key={stage}>{taskStageLabels[stage]}</option>)}</select></label>
      <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as CalendarEventStatus })}>{calendarEventStatuses.map((status) => <option value={status} key={status}>{calendarEventStatusLabels[status]}</option>)}</select></label>
      <label>Location / link<input maxLength={500} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></label>
      <label>Reminder<select value={form.reminderMinutes} onChange={(event) => setForm({ ...form, reminderMinutes: event.target.value })}><option value="">None</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">1 hour</option><option value="1440">1 day</option></select></label>
      <label className="calendar-event-description">Description<textarea rows={3} maxLength={4000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
      <div className="prospect-task-form-actions"><button type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save Event" : "Add Event"}</button></div>
    </form>}
    {message && <p className="profile-message" role="status">{message}</p>}
    <div className="prospect-summary-grid prospect-summary-grid-standard" aria-label="Calendar summary"><article><span>Upcoming</span><strong>{summary.upcoming}</strong></article><article><span>Overdue</span><strong>{summary.overdue}</strong></article><article><span>Tasks Due</span><strong>{summary.tasks}</strong></article><article><span>Engagements</span><strong>{summary.engagements}</strong></article><article><span>Meetings / Events</span><strong>{summary.events}</strong></article></div>
    <div className="prospect-calendar-toolbar">
      <div className="calendar-period-controls"><button type="button" aria-label="Previous period" onClick={() => move(-1)}><ArrowLeft /></button><button type="button" onClick={() => setAnchor(new Date())}>Today</button><strong>{label}</strong><button type="button" aria-label="Next period" onClick={() => move(1)}><ArrowRight /></button></div>
      <div className="calendar-view-controls" aria-label="Calendar view">{(["month", "week", "day", "agenda"] as CalendarView[]).map((item) => <button className={view === item ? "active" : undefined} type="button" aria-pressed={view === item} onClick={() => setView(item)} key={item}>{item}</button>)}</div>
      <div className="calendar-filters"><label>Type<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="all">All</option><option value="task">Tasks</option><option value="engagement">Engagements</option>{calendarEventTypes.map((type) => <option value={type} key={type}>{calendarEventTypeLabels[type]}</option>)}</select></label><label>Owner<select value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)}><option value="all">All owners</option>{owners.map((owner) => <option value={owner.display_name} key={owner.auth_user_id}>{owner.display_name || owner.email}</option>)}</select></label><label>Project<select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All projects</option>{projects.map((project) => <option value={project.name} key={project.id}>{project.name}</option>)}</select></label><label>Stage<select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)}><option value="all">All stages</option>{calendarEventStages.map((stage) => <option value={stage} key={stage}>{taskStageLabels[stage]}</option>)}</select></label><label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="not_started">Not Started</option><option value="in_progress">In Progress</option><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label></div>
    </div>
    {view === "month" && <div className="prospect-calendar-grid">{(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const).map((day) => <strong className="prospect-calendar-weekday" key={day}>{day}</strong>)}{monthCells.map((day, index) => { const dateKey = day > 0 && day <= dayCount ? localDateKey(new Date(anchor.getFullYear(), anchor.getMonth(), day)) : ""; return <div className={`prospect-calendar-day${!dateKey ? " is-outside" : ""}${dateKey === todayKey ? " is-today" : ""}`} key={`${day}-${index}`}>{dateKey && <span>{day}</span>}{rangeEntries.filter((entry) => entry.date === dateKey).map(renderEntry)}</div>; })}</div>}
    {view === "week" && <div className="prospect-calendar-grid prospect-calendar-week-grid">{weekDays.map((date) => <section className={localDateKey(date) === todayKey ? "is-today" : ""} key={localDateKey(date)}><header><strong>{new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date)}</strong><span>{date.getDate()}</span></header>{rangeEntries.filter((entry) => entry.date === localDateKey(date)).map(renderEntry)}</section>)}</div>}
    {view === "day" && <div className="prospect-calendar-agenda">{rangeEntries.length ? rangeEntries.map(renderEntry) : <p>No calendar items for this day.</p>}</div>}
    {view === "agenda" && <div className="prospect-calendar-agenda">{visible.filter((entry) => entry.date >= localDateKey(anchor)).map((entry) => <section key={entry.id}><time dateTime={entry.date}>{new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(calendarDate(entry.date))}</time>{renderEntry(entry)}</section>)}</div>}
    </div>
  </section>;
}

type ProspectSortKey = "weight" | "engagements" | "tone" | "idea" | "projects" | "project" | "name" | "organization" | "phone" | "email" | "opportunity" | "stage" | "created" | "updated";
type ProspectDirectoryRow = { id: string; prospect: AdminProspect; opportunity: ProspectOpportunityEntry | null };
const formatScore = (value: number) => Number.isInteger(value) ? String(value) : value.toFixed(1);
const prospectSortValue = ({ prospect, opportunity }: ProspectDirectoryRow, key: ProspectSortKey): string | number => {
  if (key === "weight") return opportunity ? opportunityWeight(opportunity) : 0;
  if (key === "engagements") return opportunity?.engagements.length || 0;
  if (key === "tone") return opportunity ? opportunityToneAverage(opportunity) : 0;
  if (key === "idea") return opportunity?.idea ? 1 : 0;
  if (key === "projects") return opportunity?.project ? 1 : 0;
  if (key === "project") return opportunity?.project || "";
  if (key === "name") return prospect.display_name;
  if (key === "organization") return prospect.company_name;
  if (key === "phone") return prospect.business_phone || prospect.phone;
  if (key === "email") return prospect.business_email || prospect.email;
  if (key === "opportunity") return opportunity?.idea || prospect.ideas;
  if (key === "created") return new Date(prospect.created_at).getTime();
  if (key === "updated") return new Date(prospect.updated_at).getTime();
  return opportunity?.pipelineStage || prospectPipelineStageFromLegacyStatus(prospect.status);
};

const formatProspectDate = (value: string) => new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric",
}).format(new Date(value));

function ProspectDirectoryTable({ prospects, onOpen }: { prospects: AdminProspect[]; onOpen: (prospectId: string) => void }) {
  const [sort, setSort] = useState<{ key: ProspectSortKey; direction: "asc" | "desc" }>({ key: "weight", direction: "desc" });
  const [showScoringColumns, setShowScoringColumns] = useState(false);
  const [showDateColumns, setShowDateColumns] = useState(false);
  const directoryRows = useMemo<ProspectDirectoryRow[]>(() => prospects.flatMap<ProspectDirectoryRow>((prospect) => prospect.opportunity_entries.length
    ? prospect.opportunity_entries.map((opportunity): ProspectDirectoryRow => ({ id: `${prospect.id}:${opportunity.id}`, prospect, opportunity }))
    : [{ id: `${prospect.id}:empty`, prospect, opportunity: null }]), [prospects]);
  const sorted = useMemo(() => directoryRows.map((row, index) => ({ row, index })).sort((left, right) => {
    const a = prospectSortValue(left.row, sort.key);
    const b = prospectSortValue(right.row, sort.key);
    const comparison = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
    return (comparison || left.index - right.index) * (sort.direction === "asc" ? 1 : -1);
  }).map(({ row }) => row), [directoryRows, sort]);
  const columns: Array<{ key: ProspectSortKey; label: string }> = [
    { key: "project", label: "Project" }, { key: "stage", label: "Stage" }, { key: "opportunity", label: "Opportunity" },
    { key: "name", label: "Contact" }, { key: "phone", label: "Phone" }, { key: "email", label: "Email" },
    { key: "organization", label: "Organization" }, { key: "weight", label: "Weight" },
    { key: "engagements", label: "Ngage" }, { key: "tone", label: "Tone" }, { key: "idea", label: "Idea" }, { key: "projects", label: "Projects" },
    { key: "created", label: "Created" }, { key: "updated", label: "Updated" },
  ];
  const scoringColumnKeys = new Set<ProspectSortKey>(["weight", "engagements", "tone", "idea", "projects"]);
  const dateColumnKeys = new Set<ProspectSortKey>(["created", "updated"]);
  const visibleColumns = columns.filter(({ key }) => (showScoringColumns || !scoringColumnKeys.has(key)) && (showDateColumns || !dateColumnKeys.has(key)));
  const summary = useMemo(() => {
    const opportunities = prospects.flatMap((prospect) => prospect.opportunity_entries);
    const engagements = opportunities.reduce((total, opportunity) => total + opportunity.engagements.length, 0);
    const ideas = opportunities.filter((opportunity) => opportunity.idea).length;
    const projects = opportunities.filter((opportunity) => opportunity.project).length;
    const tone = opportunities.length ? opportunities.reduce((total, opportunity) => total + opportunityToneAverage(opportunity), 0) / opportunities.length : 0;
    return { prospects: prospects.length, engagements, ideas, projects, tone };
  }, [prospects]);
  const columnHelp: Partial<Record<ProspectSortKey, string>> = {
    weight: "Weight = Engagements (OSai 1, Client 2) + Ideas (OSai 2, Client 4) + Projects (6 each) + average Tone",
    engagements: "Ngage is the number of prospect engagements",
    tone: "Tone is the average of all thumbs up (+1), neutral (0), and thumbs down (−1) entries",
    idea: "Idea is the number of ideas listed for this prospect",
    projects: "Projects is the project count for this idea entry",
    project: "Project is the project associated with this idea",
  };
  const changeSort = (key: ProspectSortKey) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  return (
    <section className={`prospect-directory-body${showScoringColumns ? " is-score-expanded" : ""}${showDateColumns ? " is-date-expanded" : ""}`} aria-label="Prospect directory">
      <div className="prospect-summary-grid prospect-summary-grid-standard" aria-label="Prospect directory summary">
        <article><span>Total Prospects</span><strong>{summary.prospects}</strong></article>
        <article><span>Engagements</span><strong>{summary.engagements}</strong></article>
        <article><span>Ideas</span><strong>{summary.ideas}</strong></article>
        <article><span>Projects</span><strong>{summary.projects}</strong></article>
        <article><span>Average Tone</span><strong>{formatScore(summary.tone)}</strong></article>
      </div>
      <div className={`prospect-directory-list${showScoringColumns ? " is-score-expanded" : ""}${showDateColumns ? " is-date-expanded" : ""}`} role="region" aria-label="Sortable prospect directory" tabIndex={0}>
      <table>
        <thead><tr>{visibleColumns.map(({ key, label }) => <th className={`prospect-col prospect-col-${key}`} key={key} aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}>
          <div className="prospect-column-heading">
            <button className="prospect-sort-button" type="button" onClick={() => changeSort(key)} title={columnHelp[key] || `Sort by ${label}`}>{label}<span aria-hidden="true">{sort.key === key ? (sort.direction === "asc" ? "↑" : "↓") : ""}</span></button>
            {key === "organization" && <span className="prospect-column-toggles">
              <button className="prospect-score-toggle" type="button" aria-expanded={showScoringColumns} aria-label={showScoringColumns ? "Collapse scoring columns" : "Expand scoring columns"} title={showScoringColumns ? "Hide Weight, Ngage, Tone, Idea, and Projects" : "Show Weight, Ngage, Tone, Idea, and Projects"} onClick={() => setShowScoringColumns((current) => !current)}><ChevronRight aria-hidden="true" /></button>
              <button className="prospect-date-toggle" type="button" aria-expanded={showDateColumns} aria-label={showDateColumns ? "Collapse date columns" : "Expand date columns"} title={showDateColumns ? "Hide Created and Updated" : "Show Created and Updated"} onClick={() => setShowDateColumns((current) => !current)}><ChevronRight aria-hidden="true" /></button>
            </span>}
          </div>
        </th>)}</tr></thead>
        <tbody>{sorted.map(({ id, prospect, opportunity: rowOpportunity }) => {
          const phone = prospect.business_phone || prospect.phone;
          const email = prospect.business_email || prospect.email;
          const opportunity = rowOpportunity?.idea || prospect.ideas;
          return <tr key={id} onClick={() => onOpen(prospect.id)}>
            <td className="prospect-col prospect-col-project">{rowOpportunity?.project || "—"}</td>
            <td className="prospect-col prospect-col-stage">{rowOpportunity?.pipelineStage || prospectPipelineStageFromLegacyStatus(prospect.status)}</td>
            <td className="prospect-col prospect-col-opportunity" title={opportunity}><span className="prospect-opportunity-clamp">{opportunity || "—"}</span></td>
            <td className="prospect-col prospect-col-name"><button type="button" onClick={(event) => { event.stopPropagation(); onOpen(prospect.id); }}>{prospect.display_name}</button></td>
            <td className="prospect-col prospect-col-phone">{phone || "—"}</td>
            <td className="prospect-col prospect-col-email">{email || "—"}</td>
            <td className="prospect-col prospect-col-organization">{prospect.company_name || "—"}</td>
            {showScoringColumns && <><td className="prospect-col prospect-col-weight"><strong>{formatScore(rowOpportunity ? opportunityWeight(rowOpportunity) : 0)}</strong></td>
            <td className="prospect-col prospect-col-engagements">{rowOpportunity?.engagements.length || 0}</td>
            <td className="prospect-col prospect-col-tone">{formatScore(rowOpportunity ? opportunityToneAverage(rowOpportunity) : 0)}</td>
            <td className="prospect-col prospect-col-idea">{rowOpportunity?.idea ? 1 : 0}</td>
            <td className="prospect-col prospect-col-projects">{rowOpportunity?.project ? 1 : 0}</td></>}
            {showDateColumns && <><td className="prospect-col prospect-col-created"><time dateTime={prospect.created_at}>{formatProspectDate(prospect.created_at)}</time></td>
            <td className="prospect-col prospect-col-updated"><time dateTime={prospect.updated_at}>{formatProspectDate(prospect.updated_at)}</time></td></>}
          </tr>;
        })}</tbody>
      </table>
      {!prospects.length && <p className="project-directory-empty">No prospects found.</p>}
      </div>
    </section>
  );
}

function AdminProspectsPage({ onOpen, onOpenTeam }: { onOpen: (prospectId: string) => void; onOpenTeam: (teamId: string) => void }) {
  const [prospects, setProspects] = useState<AdminProspect[]>([]);
  const [toolDictionary, setToolDictionary] = useState<AdminTool[]>([]);
  const [projectOptions, setProjectOptions] = useState<AdminProjectOption[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [activeView, setActiveView] = useState<ProspectView>(() => {
    const requested = new URLSearchParams(window.location.search).get("view");
    return prospectViews.some(({ id }) => id === requested) ? requested as ProspectView : "directory";
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("Loading prospects…");
  const [form, setForm] = useState<ProspectFormData>(emptyProspectForm);
  const load = async () => {
    try {
      const [data, toolsData, projectsData] = await Promise.all([adminRequest("/api/admin/prospects"), adminRequest("/api/admin/tools"), adminRequest("/api/admin/projects")]);
      setProspects(data.prospects);
      setToolDictionary(toolsData.tools);
      setProjectOptions(projectsData.projects.map((project: AdminProject) => ({ id: project.id, name: project.name })));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load prospects.");
    }
  };
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const syncView = () => {
      const requested = new URLSearchParams(window.location.search).get("view");
      setActiveView(prospectViews.some(({ id }) => id === requested) ? requested as ProspectView : "directory");
    };
    window.addEventListener("popstate", syncView);
    return () => window.removeEventListener("popstate", syncView);
  }, []);
  const selectView = (view: ProspectView) => {
    const url = new URL(window.location.href);
    if (view === "directory") url.searchParams.delete("view");
    else url.searchParams.set("view", view);
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
    setActiveView(view);
    setShowForm(false);
  };
  const toggleCreateForm = () => {
    setShowForm((open) => {
      const nextOpen = !open;
      if (nextOpen) setForm(activeView === "network" ? { ...emptyProspectForm(), teamFunction: "other" } : emptyProspectForm());
      return nextOpen;
    });
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await adminRequest("/api/admin/prospects", { method: "POST", body: JSON.stringify(cleanProspectForm(form)) });
      setForm(emptyProspectForm());
      setShowForm(false);
      await load();
      setMessage("Prospect added. No account or invitation was created.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add the prospect.");
    } finally {
      setSaving(false);
    }
  };
  const moveOpportunity = async (prospectId: string, opportunityId: string, pipelineStage: ProspectPipelineStage) => {
    const previous = prospects.find((prospect) => prospect.id === prospectId);
    const previousOpportunity = previous?.opportunity_entries.find((opportunity) => opportunity.id === opportunityId);
    if (!previous || !previousOpportunity || previousOpportunity.pipelineStage === pipelineStage) return;
    setProspects((current) => current.map((prospect) => prospect.id === prospectId ? { ...prospect, opportunity_entries: prospect.opportunity_entries.map((opportunity) => opportunity.id === opportunityId ? { ...opportunity, pipelineStage } : opportunity), updated_at: new Date().toISOString() } : prospect));
    setMessage("");
    try {
      const data = await adminRequest(`/api/admin/prospects/${prospectId}`, { method: "PATCH", body: JSON.stringify({ opportunityStageOnly: true, opportunityId, pipelineStage }) });
      setProspects((current) => current.map((prospect) => prospect.id === prospectId ? { ...prospect, opportunity_entries: data.prospect.opportunity_entries, updated_at: data.prospect.updated_at } : prospect));
    } catch (error) {
      setProspects((current) => current.map((prospect) => prospect.id === prospectId ? previous : prospect));
      setMessage(error instanceof Error ? error.message : "Could not move the opportunity.");
    }
  };
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleProspects = prospects.filter((prospect) => !normalizedQuery || [prospect.display_name, prospect.contact_title, prospect.company_name, prospect.industry, prospect.team_function, prospect.email, prospect.business_email, prospect.phone, prospect.business_phone, prospect.website_url, prospect.facebook_url, prospect.instagram_url, prospect.linkedin_url, prospect.x_url, prospect.youtube_url, prospect.tiktok_url, prospect.status, prospect.problem_statement, prospect.desired_outcomes, prospect.proposed_solution, prospect.ideas, prospect.next_step, prospect.notes].join(" ").toLowerCase().includes(normalizedQuery));
  return (
    <>
      <PageHead title="Directory" intro="" bar={(
        <div className="toolbar admin-project-toolbar prospects-toolbar">
          <nav className="prospect-view-tabs" aria-label="Prospect views">
            {prospectViews.map(({ id, label }, index) => (
              <span key={id}>
                {index > 0 && <i aria-hidden="true">/</i>}
                <button className={activeView === id ? "active" : undefined} type="button" aria-current={activeView === id ? "page" : undefined} onClick={() => selectView(id)}>{label}</button>
              </span>
            ))}
          </nav>
          <div className="admin-project-toolbar-actions">
            <label className="search">
              <Search size={18} />
              <input aria-label={activeView === "tasks" ? "Search tasks" : activeView === "calendar" ? "Search calendar" : activeView === "team" ? "Search team" : activeView === "network" ? "Search network" : activeView === "pipeline" ? "Search pipeline" : "Search directory"} placeholder={activeView === "tasks" ? "Search Tasks" : activeView === "calendar" ? "Search Calendar" : activeView === "team" ? "Search Team" : activeView === "network" ? "Search Network" : activeView === "pipeline" ? "Search Pipeline" : "Search Directory"} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
            </label>
          </div>
        </div>
      )} />
      {(activeView === "directory" || activeView === "team" || activeView === "network") && <div className="prospect-directory-actions">
        <button type="button" aria-expanded={activeView === "directory" || activeView === "network" ? showForm : undefined} onClick={activeView === "team" ? () => onOpenTeam("new") : toggleCreateForm}>{(activeView === "directory" || activeView === "network") && showForm ? <X /> : <Plus />}{(activeView === "directory" || activeView === "network") && showForm ? "Cancel" : activeView === "team" ? "Colleague" : activeView === "network" ? "Connection" : "Contact"}</button>
      </div>}
      {showForm && activeView !== "tasks" && (
        <form className="prospect-form" onSubmit={submit}>
          <div className="prospect-contact-freeze">
            <div className="prospect-contact-subheader" aria-hidden="true">
              <span>Full name <b>*</b></span><span>Title / role</span><span>Contact email</span><span>Mobile phone</span>
            </div>
            <div className="prospect-contact-primary-row">
              <label className="prospect-contact-primary-field"><span>Full name <b>*</b></span><input required aria-required="true" maxLength={120} autoComplete="name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} /></label>
              <label className="prospect-contact-primary-field"><span>Title / role</span><input maxLength={120} autoComplete="organization-title" value={form.contactTitle} onChange={(event) => setForm({ ...form, contactTitle: event.target.value })} /></label>
              <label className="prospect-contact-primary-field"><span>Contact email</span><input type="email" maxLength={254} placeholder="name@example.com" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <label className="prospect-contact-primary-field"><span>Mobile phone</span><input {...phoneInputProps} autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: formatUsPhoneInput(event.target.value) })} /></label>
            </div>
          </div>
          <fieldset className="prospect-contact-business-section" aria-label="Contact and business">
            <div className="prospect-form-grid prospect-contact-secondary-row">
              <label className="prospect-contact-secondary-field"><span>Company</span><input maxLength={160} placeholder="Company Name" autoComplete="organization" value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} /></label>
              <label className="prospect-contact-secondary-field"><span>Industry</span><input maxLength={160} placeholder="Industry" value={form.industry} onChange={(event) => setForm({ ...form, industry: event.target.value })} /></label>
              <label className="prospect-contact-secondary-field"><span>Business email</span><input type="email" maxLength={254} placeholder="contact@company.com" autoComplete="work email" value={form.businessEmail} onChange={(event) => setForm({ ...form, businessEmail: event.target.value })} /></label>
              <label className="prospect-contact-secondary-field"><span>Business phone</span><input {...phoneInputProps} autoComplete="work tel" value={form.businessPhone} onChange={(event) => setForm({ ...form, businessPhone: formatUsPhoneInput(event.target.value) })} /></label>
            </div>
          </fieldset>
          <SocialFields form={form} setForm={setForm} />
          <ProspectToolsEditor value={form.tools} onChange={(tools) => setForm({ ...form, tools })} dictionary={toolDictionary} />
          <fieldset>
            <legend>Sales Funnel &amp; Discovery</legend>
            <div className="prospect-funnel-stage"><span>Starting stage</span><strong>Discovery</strong></div>
            <div className="prospect-discovery-grid">
              <label>Problem to solve<textarea maxLength={4000} rows={4} value={form.problemStatement} onChange={(event) => setForm({ ...form, problemStatement: event.target.value })} /></label>
              <label>Desired outcomes<textarea maxLength={4000} rows={4} value={form.desiredOutcomes} onChange={(event) => setForm({ ...form, desiredOutcomes: event.target.value })} /></label>
              <label>Proposed solution<textarea maxLength={4000} rows={4} value={form.proposedSolution} onChange={(event) => setForm({ ...form, proposedSolution: event.target.value })} /></label>
              <label>Decision process<textarea maxLength={4000} rows={3} value={form.decisionProcess} onChange={(event) => setForm({ ...form, decisionProcess: event.target.value })} /></label>
              <label>Next step<textarea maxLength={4000} rows={3} value={form.nextStep} onChange={(event) => setForm({ ...form, nextStep: event.target.value })} /></label>
              <label>Budget range<input maxLength={120} value={form.budgetRange} onChange={(event) => setForm({ ...form, budgetRange: event.target.value })} /></label>
              <label>Target timeline<input maxLength={120} value={form.targetTimeline} onChange={(event) => setForm({ ...form, targetTimeline: event.target.value })} /></label>
              <label className="prospect-notes">Additional notes<textarea maxLength={4000} rows={4} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
            </div>
          </fieldset>
          <ProspectOpportunityEditor value={form.opportunityEntries} onChange={(opportunityEntries) => setForm({ ...form, opportunityEntries })} projects={projectOptions} />
          <div className="prospect-form-actions"><button type="submit" disabled={saving}>{saving ? "Adding…" : activeView === "network" ? "Add Connection" : "Add Contact"}</button></div>
        </form>
      )}
      {message && <p className="profile-message" role="status">{message}</p>}
      {activeView === "directory" && <ProspectDirectoryTable prospects={visibleProspects} onOpen={onOpen} />}
      {activeView === "pipeline" && <>
        <div className="prospect-directory-actions prospect-directory-actions-spacer" aria-hidden="true"><span /></div>
        <ProspectPipeline prospects={visibleProspects} onOpen={onOpen} onMove={moveOpportunity} />
      </>}
      {activeView === "team" && <VentureTeamsPage searchQuery={searchQuery} onOpen={onOpenTeam} isAdmin />}
      {activeView === "network" && <ProspectNetworkPage prospects={visibleProspects} onOpen={onOpen} />}
      {activeView === "tasks" && <ProspectTasks searchQuery={searchQuery} prospects={visibleProspects} onOpen={onOpen} />}
      {activeView === "calendar" && <ProspectCalendar prospects={visibleProspects} onOpen={onOpen} searchQuery={searchQuery} />}
    </>
  );
}

function AdminProspectDetailPage({ prospectId, onBack, onView, onOpenTeam }: { prospectId: string; onBack: () => void; onView: (view: ProspectView) => void; onOpenTeam: (teamId: string, source?: string) => void }) {
  const [prospect, setProspect] = useState<AdminProspect | null>(null);
  const [toolDictionary, setToolDictionary] = useState<AdminTool[]>([]);
  const [projectOptions, setProjectOptions] = useState<AdminProjectOption[]>([]);
  const [ventureTeams, setVentureTeams] = useState<VentureTeam[]>([]);
  const [form, setForm] = useState<ProspectFormData>(emptyProspectForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState("Loading prospect…");
  const latestForm = useRef(form);
  const savingRef = useRef(false);
  const queuedSaveTarget = useRef<HTMLElement | null>(null);
  const lastSavedPayload = useRef("");
  const saveFlashTimeouts = useRef(new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>());
  useEffect(() => { latestForm.current = form; }, [form]);
  useEffect(() => {
    let active = true;
    Promise.all([adminRequest(`/api/admin/prospects/${prospectId}`), adminRequest("/api/admin/tools"), adminRequest("/api/admin/projects")]).then(([{ prospect: result }, toolsData, projectsData]) => {
      if (!active) return;
      setProspect(result);
      setToolDictionary(toolsData.tools);
      setProjectOptions(projectsData.projects.map((project: AdminProject) => ({ id: project.id, name: project.name })));
      const nextForm = prospectFormFromApi(result);
      setForm(nextForm);
      lastSavedPayload.current = JSON.stringify(cleanProspectForm(nextForm));
      setMessage("");
    }).catch((error) => active && setMessage(error instanceof Error ? error.message : "Could not load the prospect."));
    return () => { active = false; };
  }, [prospectId]);
  useEffect(() => { adminRequest("/api/teams").then((data: TeamData) => setVentureTeams(data.teams || [])).catch(() => setVentureTeams([])); }, []);
  const flashSaved = (target: HTMLElement | null) => {
    if (!target) return;
    const previous = saveFlashTimeouts.current.get(target);
    if (previous) clearTimeout(previous);
    target.classList.add("prospect-field-saved");
    const timeout = setTimeout(() => {
      target.classList.remove("prospect-field-saved");
      saveFlashTimeouts.current.delete(target);
    }, 1000);
    saveFlashTimeouts.current.set(target, timeout);
  };
  const saveProspect = async (target: HTMLElement | null = null) => {
    if (savingRef.current) {
      queuedSaveTarget.current = target;
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setMessage("");
    const payload = JSON.stringify(cleanProspectForm(latestForm.current));
    if (payload === lastSavedPayload.current) {
      savingRef.current = false;
      setSaving(false);
      return;
    }
    try {
      const data = await adminRequest(`/api/admin/prospects/${prospectId}`, { method: "PATCH", body: payload });
      setProspect(data.prospect);
      lastSavedPayload.current = payload;
      flashSaved(target);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the prospect.");
    } finally {
      savingRef.current = false;
      setSaving(false);
      const nextTarget = queuedSaveTarget.current;
      queuedSaveTarget.current = null;
      if (nextTarget) void saveProspect(nextTarget);
    }
  };
  const deleteProspect = async () => {
    setDeleting(true);
    setMessage("");
    try {
      await adminRequest(`/api/admin/prospects/${prospectId}`, { method: "DELETE" });
      onBack();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete the prospect.");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };
  const detailSummary = useMemo(() => {
    const opportunities = form.opportunityEntries;
    const engagements = opportunities.reduce((total, opportunity) => total + opportunity.engagements.length, 0);
    const ideas = opportunities.filter((opportunity) => opportunity.idea.trim()).length;
    const projects = opportunities.filter((opportunity) => opportunity.project.trim()).length;
    const tones = opportunities.flatMap((opportunity) => [
      ...(opportunity.idea.trim() ? [opportunity.tone] : []),
      ...(opportunity.project.trim() ? [opportunity.projectTone] : []),
      ...opportunity.engagements.map((engagement) => engagement.tone),
    ]);
    const averageTone = tones.length ? tones.reduce<number>((total, tone) => total + tone, 0) / tones.length : 0;
    return { engagements, ideas, projects, averageTone };
  }, [form.opportunityEntries]);
  const openIpAssignments = (opportunity: ProspectOpportunityEntry) => {
    const project = projectOptions.find((option) => option.name === opportunity.project);
    const team = project
      ? ventureTeams.find((entry) => entry.project_id === project.id)
      : ventureTeams.find((entry) => entry.prospect_id === prospectId && entry.opportunity_id === opportunity.id);
    const source = project ? `project:${project.id}` : `idea:${prospectId}:${opportunity.id}`;
    onOpenTeam(team?.id || "new", team ? undefined : source);
  };
  return (
    <>
      <PageHead title={prospect?.display_name || "Contact"} bar={(
        <div className="toolbar admin-project-toolbar prospects-toolbar prospect-detail-toolbar">
          <nav className="prospect-view-tabs" aria-label="Directory views">
            {prospectViews.map(({ id, label }, index) => (
              <span key={id}>
                {index > 0 && <i aria-hidden="true">/</i>}
                <button className={id === "directory" ? "active" : undefined} type="button" aria-current={id === "directory" ? "page" : undefined} onClick={() => onView(id)}>{label}</button>
              </span>
            ))}
          </nav>
        </div>
      )} />
      <div className="prospect-directory-actions prospect-detail-back-row">
        <button type="button" onClick={onBack}><ArrowLeft /> All Contacts</button>
      </div>
      <div className="prospect-detail-body">
        {prospect && <div className="prospect-summary-grid prospect-summary-grid-standard" aria-label="Contact summary">
          <article><span>Engagements</span><strong>{detailSummary.engagements}</strong></article>
          <article><span>Ideas</span><strong>{detailSummary.ideas}</strong></article>
          <article><span>Projects</span><strong>{detailSummary.projects}</strong></article>
          <article><span>Budget</span><strong className="prospect-detail-budget">{form.budgetRange.trim() || "Not set"}</strong></article>
          <article><span>Average Tone</span><strong>{detailSummary.averageTone.toFixed(1)}</strong></article>
        </div>}
        {message && <p className="profile-message" role="status">{message}</p>}
        {prospect && (
          <form
            className="prospect-detail-form"
            aria-busy={saving}
            onSubmit={(event) => { event.preventDefault(); void saveProspect(); }}
            onBlurCapture={(event) => {
              const target = event.target;
              if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) void saveProspect(target);
            }}
            onKeyDown={(event) => {
              const target = event.target;
              if (event.key === "Enter" && !event.shiftKey && (target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
                event.preventDefault();
                target.blur();
              }
            }}
          >
          <div className="prospect-contact-freeze">
            <div className="prospect-contact-subheader" aria-hidden="true">
              <span>Full name <b>*</b></span><span>Title / role</span><span>Contact email</span><span>Mobile phone</span>
            </div>
            <div className="prospect-contact-primary-row">
              <label className="prospect-contact-primary-field"><span>Full name <b>*</b></span><input required aria-required="true" maxLength={120} autoComplete="name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} /></label>
              <label className="prospect-contact-primary-field"><span>Title / role</span><input maxLength={120} autoComplete="organization-title" value={form.contactTitle} onChange={(event) => setForm({ ...form, contactTitle: event.target.value })} /></label>
              <label className="prospect-contact-primary-field"><span>Contact email</span><input type="email" maxLength={254} placeholder="name@example.com" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <label className="prospect-contact-primary-field"><span>Mobile phone</span><input {...phoneInputProps} autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: formatUsPhoneInput(event.target.value) })} /></label>
            </div>
          </div>
          <fieldset className="prospect-contact-business-section" aria-label="Contact and business">
            <div className="prospect-form-grid prospect-contact-secondary-row">
              <label className="prospect-contact-secondary-field"><span>Company</span><input maxLength={160} placeholder="Company Name" autoComplete="organization" value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} /></label>
              <label className="prospect-contact-secondary-field"><span>Industry</span><input maxLength={160} placeholder="Industry" value={form.industry} onChange={(event) => setForm({ ...form, industry: event.target.value })} /></label>
              <label className="prospect-contact-secondary-field"><span>Business email</span><input type="email" maxLength={254} placeholder="contact@company.com" autoComplete="work email" value={form.businessEmail} onChange={(event) => setForm({ ...form, businessEmail: event.target.value })} /></label>
              <label className="prospect-contact-secondary-field"><span>Business phone</span><input {...phoneInputProps} autoComplete="work tel" value={form.businessPhone} onChange={(event) => setForm({ ...form, businessPhone: formatUsPhoneInput(event.target.value) })} /></label>
            </div>
          </fieldset>
          <SocialFields form={form} setForm={setForm} />
          <ProspectToolsEditor value={form.tools} onChange={(tools) => setForm({ ...form, tools })} dictionary={toolDictionary} />
          <fieldset>
            <legend>Sales Funnel &amp; Discovery</legend>
            <div className="prospect-form-grid prospect-stage-row">
              <label>Funnel stage<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as AdminProspect["status"] })}><option value="discovery">Discovery</option><option value="qualification">Qualification</option><option value="solution">Solution</option><option value="proposal">Proposal</option><option value="negotiation">Negotiation</option><option value="won">Won</option><option value="lost">Lost</option>{["new", "contacted", "qualified", "closed"].includes(form.status) && <option value={form.status}>Legacy: {form.status}</option>}</select></label>
              <label>Budget range<input maxLength={120} value={form.budgetRange} onChange={(event) => setForm({ ...form, budgetRange: event.target.value })} /></label>
              <label>Target timeline<input maxLength={120} value={form.targetTimeline} onChange={(event) => setForm({ ...form, targetTimeline: event.target.value })} /></label>
            </div>
            <div className="prospect-discovery-grid">
              <label>Problem to solve<textarea maxLength={4000} rows={5} value={form.problemStatement} onChange={(event) => setForm({ ...form, problemStatement: event.target.value })} /></label>
              <label>Desired outcomes<textarea maxLength={4000} rows={5} value={form.desiredOutcomes} onChange={(event) => setForm({ ...form, desiredOutcomes: event.target.value })} /></label>
              <label>Proposed solution<textarea maxLength={4000} rows={5} value={form.proposedSolution} onChange={(event) => setForm({ ...form, proposedSolution: event.target.value })} /></label>
              <label>Decision process<textarea maxLength={4000} rows={4} value={form.decisionProcess} onChange={(event) => setForm({ ...form, decisionProcess: event.target.value })} /></label>
              <label>Next step<textarea maxLength={4000} rows={4} value={form.nextStep} onChange={(event) => setForm({ ...form, nextStep: event.target.value })} /></label>
              <label className="prospect-notes">Additional notes<textarea maxLength={4000} rows={5} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
            </div>
          </fieldset>
          <ProspectOpportunityEditor value={form.opportunityEntries} onChange={(opportunityEntries) => setForm({ ...form, opportunityEntries })} projects={projectOptions} onOpenIpAssignments={openIpAssignments} />
          <div className="prospect-detail-actions">
            {prospect.website_url && <a href={prospect.website_url} target="_blank" rel="noreferrer">Visit website <ArrowRight /></a>}
            <div className="prospect-delete-actions">
              {confirmDelete ? (
                <>
                  <span>This permanently deletes {prospect.display_name}.</span>
                  <button type="button" onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancel</button>
                  <button className="prospect-confirm-delete" type="button" onClick={() => void deleteProspect()} disabled={deleting}>{deleting ? "Deleting…" : "Confirm delete"}</button>
                </>
              ) : (
                <button className="prospect-delete" type="button" onClick={() => setConfirmDelete(true)}><Trash2 /> Delete Prospect</button>
              )}
            </div>
          </div>
          </form>
        )}
      </div>
    </>
  );
}

function ToolEditorFields({ form, setForm }: { form: ToolFormData; setForm: (form: ToolFormData) => void }) {
  return <>
    <label>Tool name <span>Required</span><input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
    <label>Vendor / company<input maxLength={160} placeholder="Company that provides the tool" value={form.vendorName} onChange={(event) => setForm({ ...form, vendorName: event.target.value })} /></label>
    <label>Category<input maxLength={120} placeholder="CRM, payments, analytics…" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label>
    <label>Corporate URL<input type="text" inputMode="url" maxLength={2048} placeholder="example.com" value={form.websiteUrl} onChange={(event) => setForm({ ...form, websiteUrl: event.target.value })} /></label>
    <label className="tool-summary-field">Summary<textarea rows={3} maxLength={1000} placeholder="Leave blank to auto-populate a summary" value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} /></label>
    <label>API availability<select value={form.apiStatus} onChange={(event) => setForm({ ...form, apiStatus: event.target.value as ToolFormData["apiStatus"] })}><option value="unknown">Unknown</option><option value="available">Available</option><option value="limited">Limited / partner access</option><option value="unavailable">Not available</option></select></label>
    <label>API documentation URL<input type="text" inputMode="url" maxLength={2048} placeholder="developer.example.com/docs" value={form.apiDocsUrl} onChange={(event) => setForm({ ...form, apiDocsUrl: event.target.value })} /></label>
    <label>API authentication<input maxLength={250} placeholder="OAuth 2.0, API token, unknown…" value={form.apiAuthMethod} onChange={(event) => setForm({ ...form, apiAuthMethod: event.target.value })} /></label>
    <label>Pricing URL<input type="text" inputMode="url" maxLength={2048} placeholder="example.com/pricing" value={form.pricingUrl} onChange={(event) => setForm({ ...form, pricingUrl: event.target.value })} /></label>
    <label>Support URL<input type="text" inputMode="url" maxLength={2048} placeholder="support.example.com" value={form.supportUrl} onChange={(event) => setForm({ ...form, supportUrl: event.target.value })} /></label>
    <label className="tool-summary-field">API / integration notes<textarea rows={4} maxLength={4000} placeholder="Capabilities, limitations, required plan, rate limits, or integration approach. Do not enter API keys or secrets." value={form.apiNotes} onChange={(event) => setForm({ ...form, apiNotes: event.target.value })} /></label>
    <label className="tool-summary-field">Security / data notes<textarea rows={3} maxLength={4000} placeholder="Data handled, security review notes, or privacy considerations. Do not enter credentials." value={form.securityNotes} onChange={(event) => setForm({ ...form, securityNotes: event.target.value })} /></label>
    <label className="tool-flag"><input type="checkbox" checked={form.isOsaiStack} onChange={(event) => setForm({ ...form, isOsaiStack: event.target.checked })} /> Used by OSai</label>
    <label className="tool-flag"><input type="checkbox" checked={form.isIntegratable} onChange={(event) => setForm({ ...form, isIntegratable: event.target.checked })} /> Available for integration</label>
  </>;
}

function AdminToolsPage() {
  const [tools, setTools] = useState<AdminTool[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [message, setMessage] = useState("Loading tools…");
  const [form, setForm] = useState<ToolFormData>(emptyToolForm);
  const [editingId, setEditingId] = useState("");
  const [editForm, setEditForm] = useState<ToolFormData>(emptyToolForm);
  const load = async () => {
    try { const data = await adminRequest("/api/admin/tools"); setTools(data.tools); setMessage(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not load tools."); }
  };
  useEffect(() => { void load(); }, []);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      await adminRequest("/api/admin/tools", { method: "POST", body: JSON.stringify(form) });
      setForm(emptyToolForm());
      setShowForm(false); await load(); setMessage("Tool added to the shared dictionary.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not add the tool."); }
    finally { setSaving(false); }
  };
  const query = searchQuery.trim().toLowerCase();
  const visibleTools = tools.filter((tool) => !query || [tool.name, tool.summary, tool.website_url].join(" ").toLowerCase().includes(query));
  const toggleClassification = async (tool: AdminTool, field: "isOsaiStack" | "isIntegratable") => {
    setUpdatingId(tool.id); setMessage("");
    try {
      await adminRequest(`/api/admin/tools/${tool.id}`, { method: "PATCH", body: JSON.stringify({ ...toolFormFromApi(tool),
        isOsaiStack: field === "isOsaiStack" ? !tool.is_osai_stack : tool.is_osai_stack,
        isIntegratable: field === "isIntegratable" ? !tool.is_integratable : tool.is_integratable,
      }) });
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update the tool classification."); }
    finally { setUpdatingId(""); }
  };
  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      await adminRequest(`/api/admin/tools/${editingId}`, { method: "PATCH", body: JSON.stringify(editForm) });
      setEditingId(""); await load(); setMessage("Tool details updated.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update the tool."); }
    finally { setSaving(false); }
  };
  return <>
    <PageHead title="Tools" intro="Manage the shared OSai tool dictionary and identify stack and integration capabilities." bar={(
      <div className="toolbar admin-project-toolbar prospects-toolbar"><span className="admin-project-toolbar-title">Tool Dictionary</span><div className="admin-project-toolbar-actions">
        <label className="search"><Search size={18} /><input aria-label="Search tools" placeholder="Search tools" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} /></label>
        <button className="admin-add-project" type="button" onClick={() => setShowForm((open) => !open)}>{showForm ? <X /> : <Plus />} {showForm ? "Cancel" : "Add Tool"}</button>
      </div></div>
    )} />
    {showForm && <form className="tool-form" onSubmit={submit}>
      <ToolEditorFields form={form} setForm={setForm} />
      <button type="submit" disabled={saving}>{saving ? "Adding…" : "Add Tool"}</button>
    </form>}
    {message && <p className="profile-message" role="status">{message}</p>}
    <div className="tool-directory">
      {visibleTools.map((tool) => <article className="tool-directory-row" key={tool.id}>
        <div className="tool-directory-icon"><Wrench aria-hidden="true" /></div>
        <div><h2>{tool.name}</h2><p>{[tool.vendor_name, tool.category].filter(Boolean).join(" · ") || tool.summary}</p><div className="tool-row-links">{tool.website_url && <a href={tool.website_url} target="_blank" rel="noreferrer">Corporate site <ArrowRight /></a>}{tool.api_docs_url && <a href={tool.api_docs_url} target="_blank" rel="noreferrer">API docs <ArrowRight /></a>}</div></div>
        <div className="tool-badges" aria-label={`${tool.name} classifications`}>
          <button type="button" aria-pressed={tool.is_osai_stack} disabled={updatingId === tool.id} onClick={() => void toggleClassification(tool, "isOsaiStack")}><Layers3 /> OSai stack</button>
          <button type="button" aria-pressed={tool.is_integratable} disabled={updatingId === tool.id} onClick={() => void toggleClassification(tool, "isIntegratable")}><Cable /> Integratable</button>
        </div>
        <div className="tool-row-actions"><small>{tool.prospect_count} prospect{Number(tool.prospect_count) === 1 ? "" : "s"} · {tool.active_prospect_count} active</small><button type="button" onClick={() => { setEditingId(tool.id); setEditForm(toolFormFromApi(tool)); }}><Pencil /> Edit</button></div>
        {editingId === tool.id && <form className="tool-form tool-edit-form" onSubmit={saveEdit}><ToolEditorFields form={editForm} setForm={setEditForm} /><div className="tool-edit-actions"><button type="button" onClick={() => setEditingId("")}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Saving…" : "Save Tool"}</button></div></form>}
      </article>)}
      {!message && !visibleTools.length && <p className="project-directory-empty">No tools{searchQuery ? ` match “${searchQuery}”` : " found"}.</p>}
    </div>
  </>;
}

function AdminUsersPage({ currentAuthUserId, roleFilter }: { currentAuthUserId: string; roleFilter?: "client" }) {
  const identity = { id: currentAuthUserId };
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [projectOptions, setProjectOptions] = useState<AdminProjectOption[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [savingProjectsFor, setSavingProjectsFor] = useState("");
  const [savingRoleFor, setSavingRoleFor] = useState("");
  const [deletingProfileId, setDeletingProfileId] = useState("");
  const [message, setMessage] = useState("Loading profiles…");
  const load = async () => {
    try {
      const data = await adminRequest("/api/admin/profiles");
      setProfiles(data.profiles);
      setProjectOptions(data.projects);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load profiles.");
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const changeRole = async (profile: AdminProfile, role: AdminProfile["role"]) => {
    setSavingRoleFor(profile.auth_user_id);
    try {
      await adminRequest("/api/admin/profiles", {
        method: "PATCH",
        body: JSON.stringify({ authUserId: profile.auth_user_id, role }),
      });
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update the role.");
    } finally {
      setSavingRoleFor("");
    }
  };
  const deleteProfile = async (profile: AdminProfile) => {
    try {
      await adminRequest("/api/admin/profiles", {
        method: "DELETE",
        body: JSON.stringify({ authUserId: profile.auth_user_id }),
      });
      setDeletingProfileId("");
      await load();
      setMessage(`${profile.display_name} was deleted.`);
    } catch (error) {
      setDeletingProfileId("");
      const code = error instanceof Error ? error.message : "";
      setMessage(code === "PROFILE_HAS_OWNED_RECORDS" ? "This member owns project or Legal records. Reassign those records before deleting the account." : code || "Could not delete the member.");
    }
  };
  const toggleProject = async (profile: AdminProfile, projectId: string, checked: boolean) => {
    const assigned = profile.projects.filter(isActiveUserProject).map((project) => project.id);
    const projectIds = checked ? [...new Set([...assigned, projectId])] : assigned.filter((id) => id !== projectId);
    setSavingProjectsFor(profile.auth_user_id);
    try {
      await adminRequest("/api/admin/profiles", {
        method: "PATCH",
        body: JSON.stringify({ authUserId: profile.auth_user_id, projectIds }),
      });
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update project assignments.");
    } finally {
      setSavingProjectsFor("");
    }
  };
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const roleProfiles = roleFilter ? profiles.filter((profile) => profile.role === roleFilter) : profiles;
  const visibleProfiles = roleProfiles.filter((profile) => !normalizedQuery || [profile.display_name, profile.email, profile.auth_user_id, profile.status, profile.role, profile.membership_role, profile.membership_status, ...profile.projects.flatMap((project) => [project.name, ...project.legalDocuments.map((document) => document.fileName)])].join(" ").toLowerCase().includes(normalizedQuery));
  const collaboratorsFor = (profile: AdminProfile) => profiles.filter((other) => other.auth_user_id !== profile.auth_user_id && other.projects.filter(isActiveUserProject).some((project) => profile.projects.filter(isActiveUserProject).some((assigned) => assigned.id === project.id)));
  const directoryTitle = roleFilter === "client" ? "Clients" : "Users";
  const directoryIntro = roleFilter === "client"
      ? "Review active clients, project assignments, and account access."
      : "Review user access, required legal documents, project teams, and administrator rights.";
  return (
    <>
      <PageHead title={directoryTitle} intro={directoryIntro} bar={(
        <div className="toolbar admin-users-toolbar">
          <span className="admin-project-toolbar-title">{directoryTitle} Directory</span>
          <label className="search">
            <Search size={18} />
            <input aria-label={`Search ${directoryTitle.toLowerCase()}`} placeholder={`Search ${directoryTitle.toLowerCase()}`} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
          </label>
        </div>
      )} />
      {message && (
        <p className="profile-message" role="status">
          {message}
        </p>
      )}
      <div className="admin-table user-directory">
        <div className="admin-table-head">
          <span>User</span>
          <span>Status</span>
          <span>Legal</span>
          <span>Projects</span>
          <span>Teams</span>
          <span>Role</span>
        </div>
        {visibleProfiles.map((profile) => {
          const documents = profile.projects.flatMap((project) =>
            project.legalDocuments.map((document) => ({
              ...document,
              projectName: project.name,
            })),
          );
          const collaborators = collaboratorsFor(profile);
          const activeProjects = profile.projects.filter(isActiveUserProject);
          const pendingProjects = profile.projects.filter(isPendingUserProject);
          const confirmingDelete = deletingProfileId === profile.auth_user_id;
          return (
            <article className="admin-person" key={profile.auth_user_id}>
              <span className="user-identity">
                <strong>
                  {profile.display_name}
                  {profile.role === "admin" && <em>Admin</em>}
                </strong>
                <small>{profile.email}</small>
                <code>{profile.auth_user_id}</code>
              </span>
              <Status tone={profile.membership_status === "Approved" ? "teal" : profile.membership_status.startsWith("Pending") ? "orange" : "slate"}>{profile.membership_status}</Status>
              <details className="project-assignment user-legal-dropdown">
                <summary>
                  <span>
                    <strong>
                      {documents.length} {documents.length === 1 ? "document" : "documents"}
                    </strong>
                    <small>{documents.length ? "View required documents" : "No required documents"}</small>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </summary>
                <div className="project-assignment-menu legal-assignment-menu">
                  {documents.length ? (
                    documents.map((document) => (
                      <span className="legal-dropdown-item" key={document.id}>
                        <FileText aria-hidden="true" />
                        <span>
                          <strong>{document.fileName}</strong>
                          <small>{document.projectName}</small>
                        </span>
                      </span>
                    ))
                  ) : (
                    <small>No required documents.</small>
                  )}
                </div>
              </details>
              <details className="project-assignment">
                <summary>
                  <span>
                    <strong>
                      {activeProjects.length} {activeProjects.length === 1 ? "project" : "projects"}
                    </strong>
                    <small>{pendingProjects.length ? `${pendingProjects.length} access ${pendingProjects.length === 1 ? "request" : "requests"}` : activeProjects.length ? "Select project assignments" : "No project involvement"}</small>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </summary>
                <div className="project-assignment-menu">
                  {projectOptions.length ? (
                    projectOptions.map((project) => {
                      const assignment = profile.projects.find((assigned) => assigned.id === project.id);
                      const requested = assignment ? isPendingUserProject(assignment) : false;
                      return (
                        <label className={requested ? "project-option-requested" : undefined} key={project.id}>
                          <input type="checkbox" checked={Boolean(assignment && isActiveUserProject(assignment))} disabled={savingProjectsFor === profile.auth_user_id} onChange={(event) => void toggleProject(profile, project.id, event.target.checked)} />
                          <span>{project.name}</span>
                          {requested && <em>Requested</em>}
                        </label>
                      );
                    })
                  ) : (
                    <small>No projects are available.</small>
                  )}
                  {savingProjectsFor === profile.auth_user_id && <small role="status">Saving assignments…</small>}
                </div>
              </details>
              <details className="project-assignment user-teams-dropdown">
                <summary>
                  <span>
                    <strong>
                      {activeProjects.length} {activeProjects.length === 1 ? "team" : "teams"}
                    </strong>
                    <small>{activeProjects.length ? "View project teams" : "No project teams"}</small>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </summary>
                <div className="project-assignment-menu teams-assignment-menu">
                  {activeProjects.length ? (
                    activeProjects.map((project) => (
                      <span className="team-dropdown-item" key={project.id}>
                        <Users aria-hidden="true" />
                        <span>
                          <strong>{project.name}</strong>
                          <small>{collaborators.filter((other) => other.projects.filter(isActiveUserProject).some((assigned) => assigned.id === project.id)).length} collaborators</small>
                        </span>
                      </span>
                    ))
                  ) : (
                    <small>No project teams.</small>
                  )}
                </div>
              </details>
              <details className="project-assignment user-role-dropdown">
                <summary aria-label={`Role and account actions for ${profile.display_name}`}>
                  <span>
                    <strong>{profile.membership_role}</strong>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </summary>
                <div className="project-assignment-menu role-assignment-menu">
                  {(["client", "member", "admin"] as const).map((role) => (
                    <button
                      type="button"
                      className={profile.role === role ? "selected" : undefined}
                      disabled={savingRoleFor === profile.auth_user_id}
                      onClick={(event) => {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                        if (role !== profile.role) void changeRole(profile, role);
                      }}
                      key={role}
                    >
                      <span className="role-check" aria-hidden="true">
                        {profile.role === role ? <Check /> : null}
                      </span>
                      {accountRoleLabels[role]}
                    </button>
                  ))}
                  <span className="role-menu-divider" />
                  {confirmingDelete ? (
                    <>
                      <p className="delete-member-warning">Delete this account, sessions, and project assignments?</p>
                      <button
                        type="button"
                        className="delete-member-confirm"
                        onClick={(event) => {
                          event.currentTarget.closest("details")?.removeAttribute("open");
                          void deleteProfile(profile);
                        }}
                      >
                        <Trash2 /> Confirm delete
                      </button>
                      <button type="button" onClick={() => setDeletingProfileId("")}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button type="button" className="delete-member-action" disabled={profile.auth_user_id === identity.id} onClick={() => setDeletingProfileId(profile.auth_user_id)}>
                      <Trash2 /> Delete member
                    </button>
                  )}
                  {savingRoleFor === profile.auth_user_id && <small role="status">Saving role…</small>}
                </div>
              </details>
            </article>
          );
        })}
        {!message && !visibleProfiles.length && <p className="user-directory-empty">No {directoryTitle.toLowerCase()}{searchQuery ? ` match “${searchQuery}”` : " found"}.</p>}
      </div>
    </>
  );
}

function projectDetailFromApi(project: AdminProjectDetail): AdminProjectDetail {
  return {
    ...project,
    industry: project.industry || "",
    category: project.category || "",
    sub_category: project.sub_category || "",
    user_goal: Number(project.user_goal),
    user_actual: Number(project.user_actual),
    partner_count: Number(project.partner_count || 0),
    investor_count: Number(project.investor_count || 0),
    watching_count: Number(project.watching_count || 0),
    waitlist_count: Number(project.waitlist_count || 0),
    cost_budget: Number(project.cost_budget),
    cost_actual: Number(project.cost_actual),
    adoption_rate: Number(project.adoption_rate),
    forecast_penetration: Number(project.forecast_penetration),
    ai_assisted_estimate_hours: Number(project.ai_assisted_estimate_hours),
    billable_hours: Number(project.billable_hours),
    milestones: project.milestones || [],
    tasks: project.tasks || [],
    problem_content: project.problem_content || [],
    solution_content: project.solution_content || [],
    competition_content: project.competition_content || [],
    market_content: project.market_content || [],
    business_model_content: project.business_model_content || [],
  };
}

function storyContentPayload(project: AdminProjectDetail) {
  return {
    industry: project.industry,
    category: project.category,
    subCategory: project.sub_category,
    problemContent: project.problem_content,
    solutionContent: project.solution_content,
    competitionContent: project.competition_content,
    marketContent: project.market_content,
    businessModelContent: project.business_model_content,
    aiAssistedEstimateHours: project.ai_assisted_estimate_hours,
  };
}

function initialProjectTimeline(createdAt?: string): Milestone[] {
  const started = createdAt ? new Date(createdAt) : new Date();
  const stages = [
    ["Beta A", 0],
    ["Beta B", 42],
    ["Pre-seed Funding", 120],
    ["Series A", 270],
    ["Series B", 540],
  ] as const;
  return stages.map(([name, days], index) => {
    const date = new Date(started);
    date.setUTCDate(date.getUTCDate() + days);
    return {
      id: `timeline-${index}`,
      name,
      date: date.toISOString().slice(0, 10),
      status: "planned",
    };
  });
}

/* Uploaded project-story images are data URLs until object storage is introduced. */
/* eslint-disable @next/next/no-img-element */
type StorySection = "Problem" | "Solution" | "Competition" | "Market" | "Business Model";
type ProjectAnalyticsField = "user_goal" | "cost_budget" | "cost_actual" | "adoption_rate" | "forecast_penetration" | "ai_assisted_estimate_hours";

function ProjectStoryPageEditor({ section, blocks, onSave }: { section: StorySection; blocks: StoryBlock[]; onSave: (blocks: StoryBlock[]) => Promise<void> }) {
  const sectionKey = section.toLowerCase().replaceAll(" ", "-");
  const sectionDefaults: Record<StorySection, { title: string; description: string }> = {
    Problem: {
      title: "Tell the story of the problem.",
      description: "Add a description of what the problem is that this product is solving.",
    },
    Solution: {
      title: "Explain the solution.",
      description: "Add a description of how this product solves the problem.",
    },
    Competition: {
      title: "Competition",
      description: "Describe the competitive landscape and how this project is differentiated.",
    },
    Market: {
      title: "Market",
      description: "Describe the target market, audience, and opportunity.",
    },
    "Business Model": {
      title: "Business Model",
      description: "Explain how this project creates, delivers, and captures value.",
    },
  };
  const { title: defaultTitle, description: defaultDescription } = sectionDefaults[section];
  const [content, setContent] = useState<StoryBlock[]>(blocks);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openSideMenu, setOpenSideMenu] = useState<string | null>(null);
  const [openAddMenu, setOpenAddMenu] = useState<number | null>(null);
  const [editingIntro, setEditingIntro] = useState<"title" | "description" | null>(null);
  const [introTitle, setIntroTitle] = useState(defaultTitle);
  const [introDescription, setIntroDescription] = useState(defaultDescription);
  const [savedItem, setSavedItem] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => setContent(blocks), [blocks]);
  useEffect(() => {
    const close = () => {
      setOpenSideMenu(null);
      setOpenAddMenu(null);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const nextId = (type: StoryBlock["type"]) => {
    let index = content.length + 1;
    while (content.some((block) => block.id === `${sectionKey}-${type}-${index}`)) index += 1;
    return `${sectionKey}-${type}-${index}`;
  };
  const commit = async (next: StoryBlock[], savedKey?: string) => {
    setContent(next);
    setMessage("Saving…");
    try {
      await onSave(next);
      setMessage("");
      if (savedKey) {
        setSavedItem(savedKey);
        window.setTimeout(() => setSavedItem((current) => current === savedKey ? null : current), 1000);
      }
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : `Could not save the ${section} page.`);
      return false;
    }
  };
  const saveIntro = async (field: "title" | "description") => {
    const titleId = `${sectionKey}-title`;
    const descriptionId = `${sectionKey}-description`;
    const saved = await commit([
      {
        id: titleId,
        rowId: titleId,
        type: "heading",
        text: introTitle.trim() || defaultTitle,
      },
      {
        id: descriptionId,
        rowId: descriptionId,
        type: "paragraph",
        text: introDescription.trim() || defaultDescription,
      },
    ], `intro-${field}`);
    if (saved) setEditingIntro(null);
  };
  const textBlock = (type: Exclude<StoryBlock["type"], "image">, rowId?: string): StoryBlock => {
    const labels: Record<Exclude<StoryBlock["type"], "image">, string> = {
      heading: "Section heading",
      paragraph: `Describe the ${section.toLowerCase()}…`,
      quote: "Add a supporting quote…",
      list: "Add one item per line…",
      statistic: "Add a key statistic…",
    };
    const id = nextId(type);
    return { id, rowId: rowId || id, type, text: labels[type] };
  };
  const addTextBlock = (type: Exclude<StoryBlock["type"], "image">, index: number) => {
    const block = textBlock(type);
    const next = [...content.slice(0, index), block, ...content.slice(index)];
    setContent(next);
    setEditingId(block.id);
  };
  const insertTextBeside = (type: Exclude<StoryBlock["type"], "image">, block: StoryBlock, side: "left" | "right") => {
    const rowId = block.rowId || block.id;
    const index = content.findIndex((item) => item.id === block.id);
    const sibling = textBlock(type, rowId);
    const normalized = content.map((item) => (item.id === block.id ? { ...item, rowId } : item));
    const insertion = index + (side === "right" ? 1 : 0);
    const next = [...normalized.slice(0, insertion), sibling, ...normalized.slice(insertion)];
    setContent(next);
    setEditingId(sibling.id);
  };
  const readImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return null;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Use a JPG, PNG, or WebP image.");
      return null;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage("Choose an image smaller than 2 MB.");
      return null;
    }
    const imageUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the image."));
      reader.readAsDataURL(file);
    });
    return { file, imageUrl };
  };
  const addImageBlock = async (event: ChangeEvent<HTMLInputElement>, index: number) => {
    const upload = await readImage(event);
    if (!upload) return;
    const id = nextId("image");
    const block: StoryBlock = {
      id,
      rowId: id,
      type: "image",
      imageUrl: upload.imageUrl,
      caption: "",
      alt: upload.file.name.replace(/\.[^.]+$/, ""),
    };
    const next = [...content.slice(0, index), block, ...content.slice(index)];
    setEditingId(block.id);
    await commit(next);
  };
  const insertImageBeside = async (event: ChangeEvent<HTMLInputElement>, block: StoryBlock, side: "left" | "right") => {
    const upload = await readImage(event);
    if (!upload) return;
    const rowId = block.rowId || block.id;
    const index = content.findIndex((item) => item.id === block.id);
    const id = nextId("image");
    const sibling: StoryBlock = {
      id,
      rowId,
      type: "image",
      imageUrl: upload.imageUrl,
      caption: "",
      alt: upload.file.name.replace(/\.[^.]+$/, ""),
    };
    const normalized = content.map((item) => (item.id === block.id ? { ...item, rowId } : item));
    const insertion = index + (side === "right" ? 1 : 0);
    const next = [...normalized.slice(0, insertion), sibling, ...normalized.slice(insertion)];
    setEditingId(id);
    await commit(next);
  };
  const update = (id: string, changes: Partial<StoryBlock>) => setContent((current) => current.map((block) => (block.id === id ? { ...block, ...changes } : block)));
  const cancelBlockEdit = (id: string) => {
    const original = blocks.find((block) => block.id === id);
    setContent((current) => original ? current.map((block) => block.id === id ? original : block) : current.filter((block) => block.id !== id));
    setEditingId(null);
  };
  const saveBlockEdit = async (id: string) => {
    const saved = await commit(content, id);
    if (saved) setEditingId(null);
  };
  const rowKey = (block: StoryBlock) => block.rowId || block.id;
  const rows = content.reduce<StoryBlock[][]>((result, block) => {
    const current = result[result.length - 1];
    if (current && rowKey(current[0]) === rowKey(block)) current.push(block);
    else result.push([block]);
    return result;
  }, []);
  const pageTitleBlockId = content[0]?.type === "heading" ? content[0].id : `${sectionKey}-title`;
  const remove = (id: string) => {
    setEditingId(null);
    void commit(content.filter((block) => block.id !== id));
  };
  const addTools = (index: number) => {
    const closeMenu = () => setOpenAddMenu(null);
    return (
      <div className={`problem-add-row${openAddMenu === index ? " problem-add-row-open" : ""}`} onClick={(event) => event.stopPropagation()}>
        <button type="button" className="problem-add-trigger" aria-label="Add content block" aria-expanded={openAddMenu === index} onClick={() => setOpenAddMenu((current) => (current === index ? null : index))}>
          +
        </button>
        <div>
          <button
            type="button"
            onClick={() => {
              addTextBlock("heading", index);
              closeMenu();
            }}
          >
            Heading
          </button>
          <button
            type="button"
            onClick={() => {
              addTextBlock("paragraph", index);
              closeMenu();
            }}
          >
            Text
          </button>
          <label>
            Image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                void addImageBlock(event, index);
                closeMenu();
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              addTextBlock("quote", index);
              closeMenu();
            }}
          >
            Quote
          </button>
          <button
            type="button"
            onClick={() => {
              addTextBlock("list", index);
              closeMenu();
            }}
          >
            List
          </button>
          <button
            type="button"
            onClick={() => {
              addTextBlock("statistic", index);
              closeMenu();
            }}
          >
            Statistic
          </button>
        </div>
      </div>
    );
  };
  const sideTools = (block: StoryBlock, side: "left" | "right") => {
    const menuId = `${block.id}-${side}`;
    const closeMenu = () => setOpenSideMenu(null);
    return (
      <div className={`problem-side-add problem-side-add-${side}${openSideMenu === menuId ? " problem-side-add-open" : ""}`} onClick={(event) => event.stopPropagation()}>
        <button type="button" className="problem-side-trigger" aria-label={`Add content to the ${side} of this block`} aria-expanded={openSideMenu === menuId} onClick={() => setOpenSideMenu((current) => (current === menuId ? null : menuId))}>
          +
        </button>
        <div>
          <button
            type="button"
            onClick={() => {
              insertTextBeside("heading", block, side);
              closeMenu();
            }}
          >
            Heading
          </button>
          <button
            type="button"
            onClick={() => {
              insertTextBeside("paragraph", block, side);
              closeMenu();
            }}
          >
            Text
          </button>
          <label>
            Image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                void insertImageBeside(event, block, side);
                closeMenu();
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              insertTextBeside("quote", block, side);
              closeMenu();
            }}
          >
            Quote
          </button>
          <button
            type="button"
            onClick={() => {
              insertTextBeside("list", block, side);
              closeMenu();
            }}
          >
            List
          </button>
          <button
            type="button"
            onClick={() => {
              insertTextBeside("statistic", block, side);
              closeMenu();
            }}
          >
            Statistic
          </button>
        </div>
      </div>
    );
  };
  const renderBlockContent = (block: StoryBlock) =>
    block.type === "heading" ? (
      <h2>{block.text}</h2>
    ) : block.type === "paragraph" ? (
      <p>{block.text}</p>
    ) : block.type === "quote" ? (
      <blockquote>{block.text}</blockquote>
    ) : block.type === "list" ? (
      <ul>
        {(block.text || "")
          .split("\n")
          .filter(Boolean)
          .map((item, itemIndex) => (
            <li key={`${block.id}-${itemIndex}`}>{item}</li>
          ))}
      </ul>
    ) : block.type === "statistic" ? (
      <strong>{block.text}</strong>
    ) : (
      <figure>
        <img src={block.imageUrl} alt={block.alt || ""} />
        {block.caption && <figcaption>{block.caption}</figcaption>}
      </figure>
    );
  const renderBlock = (block: StoryBlock) => (
    <div className={`problem-block problem-block-${block.type}${block.id === pageTitleBlockId ? " problem-block-story-title" : ""}${savedItem === block.id ? " project-field-saved" : ""}`} key={block.id}>
      {sideTools(block, "left")}
      {sideTools(block, "right")}
      {editingId === block.id ? (
        <div className="problem-block-editor" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) void saveBlockEdit(block.id); }}>
          {block.type === "image" ? (
            <>
              <img src={block.imageUrl} alt="" />
              <label>
                Alternative text
                <input maxLength={160} value={block.alt || ""} onChange={(event) => update(block.id, { alt: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") cancelBlockEdit(block.id); }} />
              </label>
              <label>
                Caption
                <input maxLength={240} value={block.caption || ""} onChange={(event) => update(block.id, { caption: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") cancelBlockEdit(block.id); }} />
              </label>
            </>
          ) : (
            <label>
              {block.type === "heading" ? "Heading" : block.type === "statistic" ? "Statistic" : block.type === "list" ? "List items" : block.type === "quote" ? "Quote" : "Paragraph"}
              {block.type === "heading" || block.type === "statistic" ? <input autoFocus maxLength={120} value={block.text || ""} onChange={(event) => update(block.id, { text: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") cancelBlockEdit(block.id); }} /> : <textarea autoFocus maxLength={block.type === "paragraph" ? 3000 : 1200} value={block.text || ""} onChange={(event) => update(block.id, { text: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.blur(); } if (event.key === "Escape") cancelBlockEdit(block.id); }} />}
            </label>
          )}
          <div>
            <button type="button" className="problem-delete" onClick={() => remove(block.id)}>
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="problem-block-display admin-hover-edit" role="button" tabIndex={0} onClick={() => setEditingId(block.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setEditingId(block.id); } }}>
          <div className="admin-hover-content">{renderBlockContent(block)}</div>
          <div className="admin-hover-actions">
            <button type="button" onClick={() => setEditingId(block.id)}>
              <Pencil /> Edit
            </button>
          </div>
        </div>
      )}
    </div>
  );
  return (
    <article className="problem-editor" aria-label={`${section} page editor`}>
      {content.length === 0 ? (
        <div className="problem-intro">
          {editingIntro === "title" ? (
            <div className="problem-intro-editor problem-intro-title-editor" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) void saveIntro("title"); }}>
              <input autoFocus aria-label={`${section} title`} maxLength={120} value={introTitle} onChange={(event) => setIntroTitle(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") { setIntroTitle(defaultTitle); setEditingIntro(null); } }} />
            </div>
          ) : (
            <section className={`problem-intro-module problem-intro-title admin-hover-edit${savedItem === "intro-title" ? " project-field-saved" : ""}`} role="button" tabIndex={0} onClick={() => setEditingIntro("title")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setEditingIntro("title"); } }}>
              <strong className="admin-hover-content">{introTitle}</strong>
              <div className="admin-hover-actions">
                <button type="button" onClick={() => setEditingIntro("title")}>
                  <Pencil /> Edit
                </button>
              </div>
            </section>
          )}
          {editingIntro === "description" ? (
            <div className="problem-intro-editor problem-intro-description-editor" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) void saveIntro("description"); }}>
              <textarea autoFocus aria-label={`${section} description`} maxLength={3000} value={introDescription} onChange={(event) => setIntroDescription(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.blur(); } if (event.key === "Escape") { setIntroDescription(defaultDescription); setEditingIntro(null); } }} />
            </div>
          ) : (
            <section className={`problem-intro-module problem-intro-description admin-hover-edit${savedItem === "intro-description" ? " project-field-saved" : ""}`} role="button" tabIndex={0} onClick={() => setEditingIntro("description")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setEditingIntro("description"); } }}>
              <p className="admin-hover-content">{introDescription}</p>
              <div className="admin-hover-actions">
                <button type="button" onClick={() => setEditingIntro("description")}>
                  <Pencil /> Edit
                </button>
              </div>
            </section>
          )}
        </div>
      ) : (
        addTools(0)
      )}
      {rows.map((row, rowIndex) => (
        <div className="problem-row-group" key={rowKey(row[0])}>
          <div className={`problem-layout-row${row.length === 1 ? " problem-layout-row-single" : ""}`}>{row.map((block) => renderBlock(block))}</div>
          {addTools(rows.slice(0, rowIndex + 1).reduce((count, item) => count + item.length, 0))}
        </div>
      ))}
      {message && message !== "Saving…" && (
        <p className="problem-editor-message" role="status">
          {message}
        </p>
      )}
    </article>
  );
}
/* eslint-enable @next/next/no-img-element */

function AdminProjectDetailPage({ projectId, onBack, onProjectSaved }: { projectId: string; onBack: () => void; onProjectSaved?: (project: AdminProjectDetail) => void }) {
  const [project, setProject] = useState<AdminProjectDetail | null>(null);
  const [draft, setDraft] = useState<AdminProjectDetail | null>(null);
  const [editingPart, setEditingPart] = useState<"title" | "description" | "image" | null>(null);
  const [editingClassification, setEditingClassification] = useState<"industry" | "category" | "sub_category" | null>(null);
  const [savedField, setSavedField] = useState<"description" | "industry" | "category" | "sub_category" | null>(null);
  const [pitchSection, setPitchSection] = useState("Timeline");
  const [milestoneEdit, setMilestoneEdit] = useState<Milestone | null>(null);
  const [milestoneEditAnchor, setMilestoneEditAnchor] = useState<string | null>(null);
  const [savedMilestoneId, setSavedMilestoneId] = useState<string | null>(null);
  const [editingAnalyticsField, setEditingAnalyticsField] = useState<ProjectAnalyticsField | null>(null);
  const [savedAnalyticsField, setSavedAnalyticsField] = useState<ProjectAnalyticsField | null>(null);
  const [message, setMessage] = useState("Loading project…");
  useEffect(() => {
    let active = true;
    void adminRequest(`/api/admin/projects/${projectId}`)
      .then((data) => {
        if (!active) return;
        const next = projectDetailFromApi(data.project);
        setProject(next);
        setDraft(next);
        setMessage("");
      })
      .catch((error) => {
        if (active) setMessage(error instanceof Error ? error.message : "Could not load the project.");
      });
    return () => {
      active = false;
    };
  }, [projectId]);
  if (!project || !draft)
    return (
      <>
        <PageHead title="Loading project…" intro="" bar={<ProjectPitchLinks active={pitchSection} onSelect={setPitchSection} sections={adminProjectPitchSections} />} />
        <button className="project-back project-action-button" onClick={onBack}>
          <ArrowLeft /> All Projects
        </button>
        <p className="profile-message" role="status">
          {message}
        </p>
      </>
    );
  const saveOverview = async (field: "title" | "description") => {
    try {
      const normalized = {
        ...draft,
        name: (draft.name.trim() || "Project Title").slice(0, PROJECT_TITLE_MAX),
        description: draft.description.trim().slice(0, PROJECT_DESCRIPTION_MAX),
      };
      await adminRequest(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: normalized.name,
          slug: normalized.slug,
          description: normalized.description,
          status: normalized.status,
          accessLevel: normalized.access_level,
        }),
      });
      setDraft(normalized);
      setProject(normalized);
      onProjectSaved?.(normalized);
      setEditingPart(null);
      if (field === "description") {
        setSavedField("description");
        window.setTimeout(() => setSavedField((current) => current === "description" ? null : current), 1000);
      }
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : `Could not save the project ${field}.`);
    }
  };
  const saveProjectImage = async (imageUrl: string) => {
    try {
      setMessage("Saving…");
      const next = { ...draft, image_url: imageUrl };
      await adminRequest(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify({
          dashboard: {
            imageUrl,
            userGoal: next.user_goal,
            costBudget: next.cost_budget,
            costActual: next.cost_actual,
            adoptionRate: next.adoption_rate,
            forecastPenetration: next.forecast_penetration,
            milestones: next.milestones,
            tasks: next.tasks,
            ...storyContentPayload(next),
          },
        }),
      });
      setDraft(next);
      setProject(next);
      onProjectSaved?.(next);
      setEditingPart(null);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the project image.");
    }
  };
  const saveTimeline = async (milestones: Milestone[], savedId?: string) => {
    try {
      const ordered = [...milestones].sort((a, b) => a.date.localeCompare(b.date));
      const next = { ...draft, milestones: ordered };
      setDraft(next);
      await adminRequest(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify({
          dashboard: {
            imageUrl: next.image_url,
            userGoal: next.user_goal,
            costBudget: next.cost_budget,
            costActual: next.cost_actual,
            adoptionRate: next.adoption_rate,
            forecastPenetration: next.forecast_penetration,
            milestones: ordered,
            tasks: next.tasks,
            ...storyContentPayload(next),
          },
        }),
      });
      setProject(next);
      onProjectSaved?.(next);
      if (savedId) {
        setSavedMilestoneId(savedId);
        window.setTimeout(() => setSavedMilestoneId((current) => current === savedId ? null : current), 1000);
      }
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the project timeline.");
    }
  };
  const saveStoryContent = async (field: "problem_content" | "solution_content" | "competition_content" | "market_content" | "business_model_content", content: StoryBlock[]) => {
    const next = { ...draft, [field]: content };
    await adminRequest(`/api/admin/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify({
        dashboard: {
          imageUrl: next.image_url,
          userGoal: next.user_goal,
          costBudget: next.cost_budget,
          costActual: next.cost_actual,
          adoptionRate: next.adoption_rate,
          forecastPenetration: next.forecast_penetration,
          milestones: next.milestones,
          tasks: next.tasks,
          ...storyContentPayload(next),
        },
      }),
    });
    setDraft(next);
    setProject(next);
    onProjectSaved?.(next);
  };
  const saveAnalytics = async (field: ProjectAnalyticsField) => {
    try {
      setMessage("Saving…");
      await adminRequest(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify({
          dashboard: {
            imageUrl: draft.image_url,
            userGoal: draft.user_goal,
            costBudget: draft.cost_budget,
            costActual: draft.cost_actual,
            adoptionRate: draft.adoption_rate,
            forecastPenetration: draft.forecast_penetration,
            milestones: draft.milestones,
            tasks: draft.tasks,
            ...storyContentPayload(draft),
          },
        }),
      });
      setProject(draft);
      onProjectSaved?.(draft);
      setEditingAnalyticsField(null);
      setSavedAnalyticsField(field);
      window.setTimeout(() => setSavedAnalyticsField((current) => current === field ? null : current), 1000);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save project analytics.");
    }
  };
  const saveClassification = async (field: "industry" | "category" | "sub_category") => {
    const next = { ...draft, [field]: draft[field].trim().slice(0, 80) };
    try {
      await adminRequest(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify({
          dashboard: {
            imageUrl: next.image_url,
            userGoal: next.user_goal,
            costBudget: next.cost_budget,
            costActual: next.cost_actual,
            adoptionRate: next.adoption_rate,
            forecastPenetration: next.forecast_penetration,
            milestones: next.milestones,
            tasks: next.tasks,
            ...storyContentPayload(next),
          },
        }),
      });
      setDraft(next);
      setProject(next);
      onProjectSaved?.(next);
      setEditingClassification(null);
      setSavedField(field);
      window.setTimeout(() => setSavedField((current) => current === field ? null : current), 1000);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the project classification.");
    }
  };
  const chooseProjectImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Use a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage("Choose an image smaller than 2 MB.");
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read the image."));
        reader.readAsDataURL(file);
      });
      await saveProjectImage(dataUrl);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not read the image.");
    }
  };
  const initials = draft.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const timeline = [...(draft.milestones.length ? draft.milestones : initialProjectTimeline(draft.created_at))].sort((a, b) => a.date.localeCompare(b.date));
  const openMilestoneEditor = (milestone: Milestone, anchor: string | null = null) => {
    setMilestoneEdit({ ...milestone });
    setMilestoneEditAnchor(anchor);
  };
  const addMilestoneBetween = (current: Milestone, next: Milestone) => {
    const start = new Date(`${current.date}T00:00:00Z`).getTime();
    const end = new Date(`${next.date}T00:00:00Z`).getTime();
    const date = new Date(start + Math.max(86400000, Math.floor((end - start) / 2))).toISOString().slice(0, 10);
    openMilestoneEditor(
      {
        id: `goal-${current.id}-${next.id}`,
        name: "New Goal",
        date,
        status: "planned",
      },
      current.id,
    );
  };
  const saveMilestoneEditor = () => {
    if (!milestoneEdit) return;
    const exists = timeline.some((item) => item.id === milestoneEdit.id);
    void saveTimeline(exists ? timeline.map((item) => item.id === milestoneEdit.id ? milestoneEdit : item) : [...timeline, milestoneEdit], milestoneEdit.id);
    setMilestoneEdit(null);
    setMilestoneEditAnchor(null);
  };
  const cancelAnalyticsEdit = (field: ProjectAnalyticsField) => {
    setDraft({ ...draft, [field]: project[field] });
    setEditingAnalyticsField(null);
  };
  const analyticsFields: { field: ProjectAnalyticsField; label: string; min: number; max?: number; step: number; note?: string }[] = [
    { field: "user_goal", label: "User goal", min: 0, step: 1 },
    { field: "cost_budget", label: "Cost budget", min: 0, step: 0.01 },
    { field: "cost_actual", label: "Cost actual", min: 0, step: 0.01 },
    { field: "adoption_rate", label: "Adoption rate (%)", min: 0, max: 100, step: 0.01 },
    { field: "forecast_penetration", label: "Forecast penetration (%)", min: 0, max: 100, step: 0.01 },
    { field: "ai_assisted_estimate_hours", label: "ai-assisted estimated hours", min: 0, step: 0.25, note: "Admin only · multiplied by 4" },
  ];
  const updateAnalyticsField = (field: ProjectAnalyticsField, value: number, min: number, max?: number) => {
    const bounded = Math.max(min, max === undefined ? value : Math.min(max, value));
    setDraft({ ...draft, [field]: bounded });
  };
  return (
    <>
      <PageHead title={draft.name || "Project Title"} intro="" bar={<ProjectPitchLinks active={pitchSection} onSelect={setPitchSection} sections={adminProjectPitchSections} />} />
      <div className="project-detail admin-project-detail">
        <header className="project-page-header">
          <div className="project-detail-nav">
            <a
              className="project-back project-action-button"
              href="/member/projects"
              onClick={(event) => {
                event.preventDefault();
                onBack();
              }}
            >
              <ArrowLeft /> All projects
            </a>
          </div>
          <ProjectSummaryTiles counts={{ partnerCount: draft.partner_count, investorCount: draft.investor_count, watchingCount: draft.watching_count, waitlistCount: draft.waitlist_count, userCount: draft.user_actual }} />
          <section className="project-identity admin-project-identity" id="overview">
            <div className="project-cover admin-hover-edit">
              {draft.image_url ? (
                <div className="project-cover-image admin-hover-content" role="img" aria-label={`${draft.name} project`} style={{ backgroundImage: `url(${draft.image_url})` }} />
              ) : (
                <span className="admin-hover-content">
                  <ImageIcon />
                  <b>{initials}</b>
                </span>
              )}
              {editingPart === "image" ? (
                <label className="admin-project-image-picker">
                  <ImageIcon /> {draft.image_url ? "Change Image" : "Upload Image"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void chooseProjectImage(event)} />
                </label>
              ) : (
                <div className="admin-hover-actions">
                  {draft.image_url ? (
                    <>
                      <button type="button" onClick={() => setEditingPart("image")}>
                        <Pencil /> Edit
                      </button>
                      <button type="button" onClick={() => void saveProjectImage("")}>
                        <Trash2 /> Delete
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setEditingPart("image")}>
                      <ImageIcon /> Upload
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="project-copy-panel">
              {editingPart === "description" ? (
                <div className="admin-inline-editor admin-description-inline-editor project-description-editor">
                  <textarea
                    autoFocus
                    aria-label="Project description"
                    maxLength={PROJECT_DESCRIPTION_MAX}
                    value={draft.description}
                    onBlur={() => void saveOverview("description")}
                    onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.blur();
                      }
                      if (event.key === "Escape") {
                        setDraft({ ...draft, description: project.description });
                        setEditingPart(null);
                      }
                    }}
                  />
                </div>
              ) : (
                <button className={`project-description-trigger${savedField === "description" ? " project-field-saved" : ""}`} type="button" onClick={() => setEditingPart("description")}>{draft.description || "Project Description"}</button>
              )}
              <div className="project-classification" aria-label="Project classification">
                {(
                  [
                    ["industry", "Industry"],
                    ["category", "Category"],
                    ["sub_category", "Sub-Category"],
                  ] as const
                ).map(([field, placeholder], index) => (
                  <span className="project-classification-segment" key={field}>
                    {index > 0 && <span className="project-classification-divider" aria-hidden="true">/</span>}
                    {editingClassification === field ? (
                      <input
                        autoFocus
                        aria-label={placeholder}
                        maxLength={80}
                        value={draft[field]}
                        onBlur={() => void saveClassification(field)}
                        onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            event.currentTarget.blur();
                          }
                          if (event.key === "Escape") {
                            setDraft({ ...draft, [field]: project[field] });
                            setEditingClassification(null);
                          }
                        }}
                      />
                    ) : (
                      <button className={`project-classification-field${savedField === field ? " project-field-saved" : ""}`} type="button" onClick={() => setEditingClassification(field)}>
                        <strong>{draft[field] || placeholder}</strong>
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </section>
          {message && message !== "Loading project…" && message !== "Saving…" && (
            <p className="profile-message" role="status">
              {message}
            </p>
          )}
        </header>
        <section className="project-page-body" aria-live="polite">
          <section className={`project-pitch-page${pitchSection === "Timeline" ? " control-panel-page" : ""}`} id={pitchSection.toLowerCase().replaceAll(" ", "-")}>
            {pitchSection === "Timeline" ? (
              <div className="control-panel-timeline-scroll">
                <div className="control-panel-timeline">
                  {timeline.map((milestone, index) => (
                    <article className={savedMilestoneId === milestone.id ? "project-field-saved" : undefined} key={milestone.id}>
                      <button type="button" className={`timeline-point timeline-point-${milestone.status}`} aria-label={`Edit ${milestone.name}`} onClick={() => openMilestoneEditor(milestone)}>
                        {milestone.status === "completed" ? <Check /> : <span />}
                      </button>
                      {index < timeline.length - 1 && (
                        <button type="button" className="timeline-add-point" aria-label={`Add goal between ${milestone.name} and ${timeline[index + 1].name}`} onClick={() => addMilestoneBetween(milestone, timeline[index + 1])}>
                          +
                        </button>
                      )}
                      <div className="timeline-goal-title admin-hover-edit" role="button" tabIndex={0} onClick={() => openMilestoneEditor(milestone)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openMilestoneEditor(milestone); } }}>
                        <strong className="admin-hover-content">{milestone.name}</strong>
                        <div className="admin-hover-actions">
                          <button type="button" onClick={() => openMilestoneEditor(milestone)}>
                            <Pencil /> Edit
                          </button>
                        </div>
                      </div>
                      <time>
                        {new Date(`${milestone.date}T00:00:00`).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </time>
                      <span className={`timeline-status timeline-status-${milestone.status}`}>{milestone.status.replace("_", " ")}</span>
                      {milestoneEdit && (milestoneEdit.id === milestone.id || milestoneEditAnchor === milestone.id) && (
                        <div className="timeline-edit-popup" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) saveMilestoneEditor(); }}>
                          <label>
                            Goal Title
                            <input
                              maxLength={40}
                              value={milestoneEdit.name}
                              onChange={(event) =>
                                setMilestoneEdit({
                                  ...milestoneEdit,
                                  name: event.target.value,
                                })
                              }
                              onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") { setMilestoneEdit(null); setMilestoneEditAnchor(null); } }}
                            />
                          </label>
                          <label>
                            Goal Date
                            <input
                              type="date"
                              value={milestoneEdit.date}
                              onChange={(event) =>
                                setMilestoneEdit({
                                  ...milestoneEdit,
                                  date: event.target.value,
                                })
                              }
                              onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") { setMilestoneEdit(null); setMilestoneEditAnchor(null); } }}
                            />
                          </label>
                          <label>
                            Goal Status
                            <select
                              value={milestoneEdit.status}
                              onChange={(event) =>
                                setMilestoneEdit({
                                  ...milestoneEdit,
                                  status: event.target.value as Milestone["status"],
                                })
                              }
                              onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") { setMilestoneEdit(null); setMilestoneEditAnchor(null); } }}
                            >
                              <option value="planned">Planned</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                            </select>
                          </label>
                          <div>
                            <button
                              type="button"
                              className="timeline-delete-action"
                              onClick={() => {
                                const exists = timeline.some((item) => item.id === milestoneEdit.id);
                                if (exists) void saveTimeline(timeline.filter((item) => item.id !== milestoneEdit.id));
                                setMilestoneEdit(null);
                                setMilestoneEditAnchor(null);
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            ) : pitchSection === "Traction" ? (
              <section className="project-analytics-editor">
                <header><h2>Dashboard Analytics</h2><p>The ai-assisted estimate is admin-only. Members with approved project access see only the calculated billable hours.</p></header>
                <div>
                  <label>Approved users<strong>{draft.user_actual}</strong><small>Derived from active project memberships</small></label>
                  {analyticsFields.map(({ field, label, min, max, step, note }) => (
                    <label className={savedAnalyticsField === field ? "project-field-saved" : undefined} key={field}>
                      {label}
                      {editingAnalyticsField === field ? (
                        <input autoFocus type="number" min={min} max={max} step={step} value={draft[field]} onBlur={() => void saveAnalytics(field)} onChange={(event) => updateAnalyticsField(field, Number(event.target.value), min, max)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") cancelAnalyticsEdit(field); }} />
                      ) : (
                        <button className="project-analytics-field" type="button" onClick={() => setEditingAnalyticsField(field)}>{draft[field].toLocaleString("en-US", { maximumFractionDigits: 2 })}</button>
                      )}
                      {note && <small>{note}</small>}
                    </label>
                  ))}
                  <label>Billable hours<strong>{(draft.ai_assisted_estimate_hours * 4).toLocaleString("en-US", { maximumFractionDigits: 2 })}</strong><small>Member-visible calculated result</small></label>
                </div>
              </section>
            ) : pitchSection === "Problem" ? (
              <ProjectStoryPageEditor section="Problem" blocks={draft.problem_content} onSave={(content) => saveStoryContent("problem_content", content)} />
            ) : pitchSection === "Solution" ? (
              <ProjectStoryPageEditor section="Solution" blocks={draft.solution_content} onSave={(content) => saveStoryContent("solution_content", content)} />
            ) : pitchSection === "Competition" ? (
              <ProjectStoryPageEditor section="Competition" blocks={draft.competition_content} onSave={(content) => saveStoryContent("competition_content", content)} />
            ) : pitchSection === "Market" ? (
              <ProjectStoryPageEditor section="Market" blocks={draft.market_content} onSave={(content) => saveStoryContent("market_content", content)} />
            ) : pitchSection === "Business Model" ? (
              <ProjectStoryPageEditor section="Business Model" blocks={draft.business_model_content} onSave={(content) => saveStoryContent("business_model_content", content)} />
            ) : (
              <h2>{pitchSection}</h2>
            )}
          </section>
        </section>
      </div>
    </>
  );
}

type MemberIdentity = {
  id: string;
  name: string;
  email: string;
  initials: string;
};

function identityFromUser(user?: { id?: string | null; name?: string | null; email?: string | null }): MemberIdentity {
  const name = user?.name?.trim() || user?.email?.split("@")[0] || "OSai member";
  const initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "OS";
  return { id: user?.id || "", name, email: user?.email || "", initials };
}

function ProfilePage({ identity, role, onSaved }: { identity: MemberIdentity; role: AccountRole; onSaved: (identity: MemberIdentity) => void }) {
  const { user } = useUser();
  const nameParts = identity.name.split(/\s+/);
  const [firstName, setFirstName] = useState(nameParts[0] || "");
  const [lastName, setLastName] = useState(nameParts.slice(1).join(" "));
  const [email, setEmail] = useState(identity.email);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [securityPanel, setSecurityPanel] = useState<"password" | "notifications" | null>(() =>
    new URLSearchParams(window.location.search).get("panel") === "notifications" ? "notifications" : null,
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [notificationPreferences, setNotificationPreferences] = useState(() => {
    try {
      const stored = window.localStorage.getItem("osai.notification-preferences.v1");
      return stored
        ? (JSON.parse(stored) as {
            email: boolean;
            inApp: boolean;
            projectUpdates: boolean;
            betaInvitations: boolean;
          })
        : {
            email: true,
            inApp: true,
            projectUpdates: true,
            betaInvitations: true,
          };
    } catch {
      return {
        email: true,
        inApp: true,
        projectUpdates: true,
        betaInvitations: true,
      };
    }
  });
  const [preferencesSaved, setPreferencesSaved] = useState(false);
  const profilePhotoKey = `osai.profile-photo.${identity.email || "preview"}`;
  const [profilePhoto, setProfilePhoto] = useState(() => {
    try {
      return window.localStorage.getItem(profilePhotoKey) || "";
    } catch {
      return "";
    }
  });
  useEffect(() => {
    const nextNameParts = identity.name.split(/\s+/);
    setFirstName(nextNameParts[0] || "");
    setLastName(nextNameParts.slice(1).join(" "));
  }, [identity.name]);
  useEffect(() => setEmail(identity.email), [identity.email]);
  useEffect(() => {
    try {
      setProfilePhoto(window.localStorage.getItem(profilePhotoKey) || "");
    } catch {
      setProfilePhoto("");
    }
  }, [profilePhotoKey]);
  const updateProfilePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 2_000_000) {
      setStatus("error");
      setMessage("Choose an image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      try {
        window.localStorage.setItem(profilePhotoKey, reader.result);
      } catch {
        setStatus("error");
        setMessage("We could not save that image in this browser.");
        return;
      }
      setProfilePhoto(reader.result);
      setStatus("saved");
      setMessage("Your profile image has been updated.");
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const first = firstName.trim();
    const last = lastName.trim();
    if (!first || !last) {
      setStatus("error");
      setMessage("Enter both your first and last name.");
      return;
    }
    setStatus("saving");
    setMessage("");
    const nextEmail = email.trim().toLowerCase();
    if (!nextEmail) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }
    const name = `${first} ${last}`;
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: first, lastName: last }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We could not save your name. Please try again.");
      await user?.reload();
    } catch (profileError) {
      setStatus("error");
      setMessage(profileError instanceof Error ? profileError.message : "We could not save your name. Please try again.");
      return;
    }
    const updatedIdentity = identityFromUser({
      id: identity.id,
      name,
      email: identity.email,
    });
    onSaved(updatedIdentity);
    if (nextEmail !== identity.email.toLowerCase()) {
      try {
        const address = await user?.createEmailAddress({ email: nextEmail });
        await address?.prepareVerification({ strategy: "email_code" });
      } catch (emailError) {
        setStatus("error");
        setMessage(`Your name was saved, but we could not start the email change. ${emailError instanceof Error ? emailError.message : "Please try again."}`);
        return;
      }
      setStatus("saved");
      setMessage(`Your name was saved. Check ${nextEmail} to verify your new sign-in email.`);
      return;
    }
    setStatus("saved");
    setMessage("Your profile changes have been saved.");
  };
  const clearStatus = () => {
    setStatus("idle");
    setMessage("");
  };
  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      setPasswordStatus("error");
      setPasswordMessage("Use at least 8 characters for your new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus("error");
      setPasswordMessage("The new passwords do not match.");
      return;
    }
    setPasswordStatus("saving");
    setPasswordMessage("");
    try {
      await user?.updatePassword({ currentPassword, newPassword, signOutOfOtherSessions: false });
    } catch (passwordError) {
      setPasswordStatus("error");
      setPasswordMessage(passwordError instanceof Error ? passwordError.message : "We could not update your password.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordStatus("saved");
    setPasswordMessage("Your password has been updated.");
  };
  const savePreferences = () => {
    try {
      window.localStorage.setItem("osai.notification-preferences.v1", JSON.stringify(notificationPreferences));
    } catch {
      /* Preferences still apply for this session. */
    }
    setPreferencesSaved(true);
  };
  const togglePreference = (key: keyof typeof notificationPreferences) => {
    setNotificationPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
    setPreferencesSaved(false);
  };
  return (
    <>
      <PageHead title="Profile & Security" intro="Manage your member profile, sign-in details, and notification preferences." />
      <div className="settings-layout">
        <section>
          <h2>Profile</h2>
          <div className="avatar-editor">
            <label className="profile-portrait">
              {profilePhoto ? <img src={profilePhoto} alt={`${identity.name} profile`} /> : <span>{identity.initials}</span>}
              <span className="profile-portrait-overlay">
                <Pencil /> Edit
              </span>
              <input type="file" accept="image/*" aria-label="Edit profile image" onChange={updateProfilePhoto} />
            </label>
            <div>
              <strong>{identity.name}</strong>
            </div>
          </div>
          <form onSubmit={saveProfile}>
            <div className="form-grid">
              <label>
                First name
                <input
                  required
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(event) => {
                    setFirstName(event.target.value);
                    clearStatus();
                  }}
                />
              </label>
              <label>
                Last name
                <input
                  required
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(event) => {
                    setLastName(event.target.value);
                    clearStatus();
                  }}
                />
              </label>
              <label className="wide">
                Email
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearStatus();
                  }}
                />
                <small>Changing your sign-in email requires verification at the new address.</small>
              </label>
            </div>
            {message && (
              <p className={`profile-message ${status === "error" ? "error" : ""}`} role={status === "error" ? "alert" : "status"}>
                {message}
              </p>
            )}
            <button className="primary-button" disabled={status === "saving"}>
              {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Save changes"}
            </button>
          </form>
        </section>
        <aside>
          <h2>Security</h2>
          <button className="security-row" type="button" aria-expanded={securityPanel === "password"} onClick={() => setSecurityPanel(securityPanel === "password" ? null : "password")}>
            <KeyRound />
            <span>
              <strong>Password</strong>
              <small>Update your password</small>
            </span>
            <ChevronRight />
          </button>
          {securityPanel === "password" && (
            <form className="security-panel" onSubmit={changePassword}>
              <label>
                Current password
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => {
                    setCurrentPassword(event.target.value);
                    setPasswordStatus("idle");
                  }}
                />
              </label>
              <label>
                New password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setPasswordStatus("idle");
                  }}
                />
              </label>
              <label>
                Confirm new password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setPasswordStatus("idle");
                  }}
                />
              </label>
              {passwordMessage && (
                <p className={`profile-message ${passwordStatus === "error" ? "error" : ""}`} role={passwordStatus === "error" ? "alert" : "status"}>
                  {passwordMessage}
                </p>
              )}
              <button className="primary-button" disabled={passwordStatus === "saving"}>
                {passwordStatus === "saving" ? "Updating…" : "Update password"}
              </button>
            </form>
          )}
          {role === "admin" && <a className="security-row sophia-passkey-link" href="/admin/passkeys"><ShieldCheck /><span><strong>Sophia action passkeys</strong><small>Manage passkeys for protected telephone actions</small></span><ChevronRight /></a>}
          <button className="security-row" type="button" aria-expanded={securityPanel === "notifications"} onClick={() => setSecurityPanel(securityPanel === "notifications" ? null : "notifications")}>
            <BellRing />
            <span>
              <strong>Notification preferences</strong>
              <small>Choose what OSai sends you</small>
            </span>
            <ChevronRight />
          </button>
          {securityPanel === "notifications" && (
            <div className="security-panel preference-panel">
              <label>
                <input type="checkbox" checked={notificationPreferences.email} onChange={() => togglePreference("email")} />
                <span>
                  <strong>Email notifications</strong>
                  <small>Receive enabled updates by email</small>
                </span>
              </label>
              <label>
                <input type="checkbox" checked={notificationPreferences.inApp} onChange={() => togglePreference("inApp")} />
                <span>
                  <strong>In-app notifications</strong>
                  <small>Show enabled updates in the member hub</small>
                </span>
              </label>
              <label>
                <input type="checkbox" checked={notificationPreferences.projectUpdates} onChange={() => togglePreference("projectUpdates")} />
                <span>
                  <strong>Project updates</strong>
                  <small>News from projects you follow</small>
                </span>
              </label>
              <label>
                <input type="checkbox" checked={notificationPreferences.betaInvitations} onChange={() => togglePreference("betaInvitations")} />
                <span>
                  <strong>Beta invitations</strong>
                  <small>Invitations and beta-program reminders</small>
                </span>
              </label>
              {preferencesSaved && (
                <p className="profile-message" role="status">
                  Your notification preferences have been saved.
                </p>
              )}
              <button className="primary-button" type="button" onClick={savePreferences}>
                Save preferences
              </button>
            </div>
          )}
          <section className="clearance-level" aria-labelledby="clearance-level-title">
            <ShieldCheck />
            <div>
              <h3 id="clearance-level-title">Clearance Level</h3>
              <strong>{role === "member" ? "Site Member" : accountRoleLabels[role]}</strong>
              <p>Your clearance is assigned by OSai and controls access to protected areas.</p>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}

function AdminSectionPage({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHead title={title} intro="" />
      <section className="admin-section-empty">
        <h2>{title}</h2>
        <p>{description}</p>
      </section>
    </>
  );
}

const supportFaqs = [
  ["How do I update my profile?", "Open Profile in the navigation to update your name and notification preferences."],
  ["Where can I review my agreements?", "Open Legal to review the agreements and documents available to your account."],
  ["How do I request access to a project?", "Open Projects, select the project, and use the available access request option."],
  ["What should I do if I cannot sign in?", "Confirm that you are using the invited email address. If the problem continues, submit the question below with the error message you see."],
];

function SupportPage() {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const submitQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (question.trim().length < 10 || status === "sending") return;
    setStatus("sending");
    try {
      const response = await fetch("/api/support/questions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });
      if (!response.ok) throw new Error("QUESTION_NOT_SENT");
      setQuestion("");
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };
  return (
    <>
      <PageHead title="Support Page" intro="" />
      <section className="support-page" aria-labelledby="support-faq-title">
        <div className="support-faq">
          <h2 id="support-faq-title">Frequently Asked Questions</h2>
          {supportFaqs.map(([questionText, answer]) => (
            <details key={questionText}>
              <summary>{questionText}<ChevronRight aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
        <form className="support-question-form" onSubmit={submitQuestion}>
          <h2>Submit your question</h2>
          <label htmlFor="support-question">How can we help?</label>
          <textarea id="support-question" value={question} onChange={(event) => { setQuestion(event.target.value); setStatus("idle"); }} minLength={10} maxLength={2000} required />
          <button className="primary-button" type="submit" disabled={status === "sending" || question.trim().length < 10}>
            <Send aria-hidden="true" />
            {status === "sending" ? "Submitting…" : "Submit question"}
          </button>
          {status === "sent" && <p className="support-form-message" role="status">Your question has been submitted.</p>}
          {status === "error" && <p className="support-form-message error" role="alert">Your question could not be submitted. Please try again.</p>}
        </form>
      </section>
    </>
  );
}
type AdminLabel = { type: "category" | "subcategory"; name: string; parent_name: string };
function AdminLabelsPage() {
  const [industries, setIndustries] = useState<string[]>([]);
  const [classifications, setClassifications] = useState<AdminLabel[]>([]);
  const [industryName, setIndustryName] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryIndustry, setCategoryIndustry] = useState("");
  const [subCategoryName, setSubCategoryName] = useState("");
  const [subCategoryCategory, setSubCategoryCategory] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingIndustry, setDeletingIndustry] = useState<string | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [selectedSubCategoryLabel, setSelectedSubCategoryLabel] = useState("");
  const [deletingSubCategory, setDeletingSubCategory] = useState<string | null>(null);
  const categories = useMemo(() => classifications.filter(({ type }) => type === "category"), [classifications]);
  const visibleCategories = useMemo(() => categories.filter(({ parent_name }) => parent_name.trim().toLowerCase() === categoryIndustry.trim().toLowerCase()), [categories, categoryIndustry]);
  const subCategories = useMemo(() => classifications.filter(({ type }) => type === "subcategory"), [classifications]);
  const visibleSubCategories = useMemo(() => subCategories.filter(({ parent_name }) => parent_name.trim().toLowerCase() === subCategoryCategory.trim().toLowerCase()), [subCategories, subCategoryCategory]);
  const loadLabels = async () => {
    const data = await adminRequest("/api/admin/labels");
    setIndustries((data.industries || []).map((item: { name: string }) => item.name));
    setClassifications((data.classifications || []).map((item: { classification_type: "category" | "subcategory"; name: string; parent_name: string }) => ({ type: item.classification_type, name: item.name, parent_name: item.parent_name })));
  };
  useEffect(() => { void loadLabels().catch(() => setError("Could not load labels.")); }, []);
  useEffect(() => { if (!categoryIndustry && industries[0]) setCategoryIndustry(industries[0]); }, [industries, categoryIndustry]);
  useEffect(() => {
    if (!visibleCategories.some(({ name }) => name === subCategoryCategory)) setSubCategoryCategory(visibleCategories[0]?.name || "");
  }, [categoryIndustry, classifications, subCategoryCategory, visibleCategories]);
  useEffect(() => {
    if (!visibleSubCategories.some(({ name }) => name === selectedSubCategoryLabel)) setSelectedSubCategoryLabel("");
  }, [selectedSubCategoryLabel, visibleSubCategories]);
  const createLabel = async (type: "industry" | "category" | "subcategory", name: string, parentName = "") => {
    if (!name.trim() || (type !== "industry" && !parentName.trim()) || saving) return;
    setSaving(true);
    setError("");
    try {
      await adminRequest("/api/admin/labels", { method: "POST", body: JSON.stringify({ type, name, parentName }) });
      if (type === "industry") setIndustryName("");
      if (type === "category") setCategoryName("");
      if (type === "subcategory") setSubCategoryName("");
      await loadLabels();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the label.");
    } finally {
      setSaving(false);
    }
  };
  const deleteIndustry = async (name: string) => {
    setError("");
    try {
      await adminRequest("/api/admin/labels", { method: "DELETE", body: JSON.stringify({ type: "industry", name }) });
      if (categoryIndustry === name) setCategoryIndustry("");
      setDeletingIndustry(null);
      await loadLabels();
    } catch (caught) {
      setDeletingIndustry(null);
      setError(caught instanceof Error && caught.message === "INDUSTRY_IN_USE" ? "This Industry cannot be deleted while it has projects or assigned Categories." : caught instanceof Error ? caught.message : "Could not delete the Industry.");
    }
  };
  const deleteCategory = async (name: string) => {
    setError("");
    try {
      await adminRequest("/api/admin/labels", { method: "DELETE", body: JSON.stringify({ type: "category", name }) });
      if (subCategoryCategory === name) setSubCategoryCategory("");
      setDeletingCategory(null);
      await loadLabels();
    } catch (caught) {
      setDeletingCategory(null);
      setError(caught instanceof Error && caught.message === "CATEGORY_IN_USE" ? "This Category cannot be deleted while it has projects or assigned SubCategories." : caught instanceof Error ? caught.message : "Could not delete the Category.");
    }
  };
  const deleteSubCategory = async (name: string) => {
    setError("");
    try {
      await adminRequest("/api/admin/labels", { method: "DELETE", body: JSON.stringify({ type: "subcategory", name }) });
      if (selectedSubCategoryLabel === name) setSelectedSubCategoryLabel("");
      setDeletingSubCategory(null);
      await loadLabels();
    } catch (caught) {
      setDeletingSubCategory(null);
      setError(caught instanceof Error && caught.message === "SUBCATEGORY_IN_USE" ? "This SubCategory cannot be deleted while projects use it." : caught instanceof Error ? caught.message : "Could not delete the SubCategory.");
    }
  };
  return (
    <>
      <PageHead title="Labels" intro="" />
      <section className="admin-label-manager" aria-label="Industry, category, and subcategory labels">
        <div className="admin-label-column">
          <h2>Industry</h2>
          <p>Create the top-level groups used in the Project Directory, then select one to assign Categories.</p>
          <form onSubmit={(event) => { event.preventDefault(); void createLabel("industry", industryName); }}>
            <input
              aria-label="Add Industry"
              maxLength={80}
              placeholder="Add Industry"
              value={industryName}
              onChange={(event) => setIndustryName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") event.preventDefault();
              }}
            />
          </form>
          <ul className="admin-label-selection-list" aria-label="Select an Industry">
            {industries.map((industry) => (
              <li key={industry}>
                <button className={`admin-label-row-name${categoryIndustry === industry ? " selected" : ""}`} type="button" onClick={() => setCategoryIndustry(industry)}>{industry}</button>
                <span className="admin-label-row-actions">
                  <button className={`admin-label-select${categoryIndustry === industry ? " selected" : ""}`} type="button" onClick={() => setCategoryIndustry(industry)} aria-label={`Select ${industry}`} aria-pressed={categoryIndustry === industry}><Check /></button>
                  {deletingIndustry === industry ? (
                    <button className="admin-label-confirm-delete" type="button" onClick={() => void deleteIndustry(industry)}>Confirm Delete</button>
                  ) : (
                    <button className="admin-label-delete" type="button" onClick={() => setDeletingIndustry(industry)} aria-label={`Delete ${industry}`}><X /></button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="admin-label-column">
          <h2>Category</h2>
          <p>Create a Category and assign it to an Industry.</p>
          <form onSubmit={(event) => { event.preventDefault(); void createLabel("category", categoryName, categoryIndustry); }}>
            <input aria-label="Add Category" maxLength={80} placeholder="Add Category" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") event.preventDefault(); }} />
          </form>
          <ul className="admin-label-selection-list" aria-label="Select a Category">
            {visibleCategories.map((category) => (
              <li key={category.name}>
                <button className={`admin-label-row-name${subCategoryCategory === category.name ? " selected" : ""}`} type="button" onClick={() => setSubCategoryCategory(category.name)}>{category.name}</button>
                <span className="admin-label-row-actions">
                  <button className={`admin-label-select${subCategoryCategory === category.name ? " selected" : ""}`} type="button" onClick={() => setSubCategoryCategory(category.name)} aria-label={`Select ${category.name}`} aria-pressed={subCategoryCategory === category.name}><Check /></button>
                  {deletingCategory === category.name ? (
                    <button className="admin-label-confirm-delete" type="button" onClick={() => void deleteCategory(category.name)}>Confirm Delete</button>
                  ) : (
                    <button className="admin-label-delete" type="button" onClick={() => setDeletingCategory(category.name)} aria-label={`Delete ${category.name}`}><X /></button>
                  )}
                </span>
              </li>
            ))}
            {categoryIndustry && visibleCategories.length === 0 && <li className="admin-label-list-empty">No Categories assigned to this Industry.</li>}
          </ul>
        </div>
        <div className="admin-label-column">
          <h2>SubCategory</h2>
          <p>Create a SubCategory and assign it to a Category.</p>
          <form onSubmit={(event) => { event.preventDefault(); void createLabel("subcategory", subCategoryName, subCategoryCategory); }}>
            <input aria-label="Add SubCategory" maxLength={80} placeholder="Add SubCategory" value={subCategoryName} onChange={(event) => setSubCategoryName(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") event.preventDefault(); }} />
          </form>
          <ul className="admin-label-selection-list" aria-label="Select a SubCategory">
            {visibleSubCategories.map((subCategory) => (
              <li key={subCategory.name}>
                <button className={`admin-label-row-name${selectedSubCategoryLabel === subCategory.name ? " selected" : ""}`} type="button" onClick={() => setSelectedSubCategoryLabel(subCategory.name)}>{subCategory.name}</button>
                <span className="admin-label-row-actions">
                  <button className={`admin-label-select${selectedSubCategoryLabel === subCategory.name ? " selected" : ""}`} type="button" onClick={() => setSelectedSubCategoryLabel(subCategory.name)} aria-label={`Select ${subCategory.name}`} aria-pressed={selectedSubCategoryLabel === subCategory.name}><Check /></button>
                  {deletingSubCategory === subCategory.name ? (
                    <button className="admin-label-confirm-delete" type="button" onClick={() => void deleteSubCategory(subCategory.name)}>Confirm Delete</button>
                  ) : (
                    <button className="admin-label-delete" type="button" onClick={() => setDeletingSubCategory(subCategory.name)} aria-label={`Delete ${subCategory.name}`}><X /></button>
                  )}
                </span>
              </li>
            ))}
            {subCategoryCategory && visibleSubCategories.length === 0 && <li className="admin-label-list-empty">No SubCategories assigned to this Category.</li>}
          </ul>
        </div>
      </section>
      {error && <p className="admin-label-error" role="alert">{error}</p>}
    </>
  );
}
function AdminHeaderNav({ active, onNavigate }: { active: string; onNavigate: (slug: string) => void }) {
  return (
    <nav className="admin-header-nav" aria-label="Admin navigation">
      {adminNav.map(({ slug, label }) => (
        <a
          className={active === slug ? "active" : undefined}
          href={`/member/${slug}`}
          key={slug}
          onClick={(event) => {
            event.preventDefault();
            onNavigate(slug);
          }}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
function AdminViewAsPage({ selected, onSelect }: { selected: ViewAsTarget | null; onSelect: (target: ViewAsTarget) => void }) {
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [roleFilter, setRoleFilter] = useState<AccountRole>(selected?.role || "member");
  const [message, setMessage] = useState("Loading users…");
  useEffect(() => { adminRequest("/api/admin/profiles").then((data) => { setProfiles(data.profiles); setMessage(""); }).catch(() => setMessage("Could not load users.")); }, []);
  const visible = profiles.filter((profile) => profile.role === roleFilter);
  return <section className="view-as-page">
    <div className="view-as-intro"><h2>Choose a role preview user</h2><p>Selecting a user saves the role used by the sidebar toggle. It does not enable the preview or impersonate the user.</p></div>
    <div className="view-as-role-filter" role="group" aria-label="Filter users by role">{(["client", "member", "admin"] as AccountRole[]).map((candidate) => <button type="button" className={roleFilter === candidate ? "active" : undefined} aria-pressed={roleFilter === candidate} onClick={() => setRoleFilter(candidate)} key={candidate}>{accountRoleLabels[candidate]}</button>)}</div>
    {selected && <p className="view-as-selection"><strong>Saved preview:</strong> {selected.displayName} · {accountRoleLabels[selected.role]}</p>}
    {message ? <p className="view-as-message" role="status">{message}</p> : <div className="view-as-user-list" role="list">{visible.map((profile) => { const active = selected?.authUserId === profile.auth_user_id; return <button type="button" role="listitem" className={active ? "selected" : undefined} onClick={() => onSelect({ authUserId: profile.auth_user_id, displayName: profile.display_name, role: profile.role })} key={profile.auth_user_id}><span><strong>{profile.display_name}</strong><small>{profile.email}</small></span><span>{active ? "Selected" : "Select"}</span></button>; })}{!visible.length && <p className="view-as-message">No users are available for this role.</p>}</div>}
  </section>;
}
function MemberHub() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const locationFromPath = () => {
    const segments = window.location.pathname.split("/").filter(Boolean);
    const requestedPage = segments[1] === "pulse" && segments[2] === "editor" ? "pulse-editor" : segments[1] || "dashboard";
    return {
      page: ["pulse", "pulse-editor"].includes(requestedPage) ? "ideas" : segments[1] === "admin-prospects" && segments[2] ? "admin-prospect-detail" : segments[1] === "admin-teams" && segments[2] ? "admin-team-detail" : segments[1] === "teams" && segments[2] ? "team-detail" : requestedPage,
      prospectId: segments[1] === "admin-prospects" ? segments[2] || "" : "",
      teamId: ["admin-teams", "teams"].includes(segments[1] || "") ? segments[2] || "" : "",
    };
  };
  const initial = locationFromPath();
  const [page, setPage] = useState(initial.page);
  const [prospectId, setProspectId] = useState(initial.prospectId);
  const [teamId, setTeamId] = useState(initial.teamId);
  const [navOpen, setNavOpen] = useState(false);
  const [identity, setIdentity] = useState<MemberIdentity>(() => identityFromUser());
  const [role, setRole] = useState<AccountRole>("client");
  const [viewAsTarget, setViewAsTarget] = useState<ViewAsTarget | null>(null);
  const [viewAsEnabled, setViewAsEnabled] = useState(false);
  useEffect(() => {
    if (window.location.pathname === "/member/pulse" || window.location.pathname === "/member/pulse/editor") window.history.replaceState({}, "", "/member/ideas");
    const onPop = () => {
      const location = locationFromPath();
      setPage(location.page);
      setProspectId(location.prospectId);
      setTeamId(location.teamId);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (user) setIdentity(identityFromUser({ id: user.externalId || user.id, name: user.fullName, email: user.primaryEmailAddress?.emailAddress }));
    fetch("/api/me").then(async (response) => ({ response, result: await response.json() })).then(({ response, result }) => {
      if (response.ok && result.profile) {
        setIdentity(identityFromUser({ id: result.profile.authUserId, name: result.profile.displayName, email: result.profile.email }));
        if (["client", "member", "admin"].includes(result.profile.role)) setRole(result.profile.role as AccountRole);
      }
    }).catch(() => undefined);
  }, [user]);
  useEffect(() => {
    if (role !== "admin" || !identity.id) return;
    try { const value = window.localStorage.getItem(`osai:view-as:${identity.id}`); const saved = value ? JSON.parse(value) as { target?: ViewAsTarget; enabled?: boolean } : {}; setViewAsTarget(saved.target || null); setViewAsEnabled(Boolean(saved.enabled && saved.target)); }
    catch { setViewAsTarget(null); setViewAsEnabled(false); }
  }, [identity.id, role]);
  const persistViewAs = (target: ViewAsTarget | null, enabled: boolean) => { if (identity.id) window.localStorage.setItem(`osai:view-as:${identity.id}`, JSON.stringify({ target, enabled })); };
  const selectViewAsTarget = (target: ViewAsTarget) => { setViewAsTarget(target); persistViewAs(target, viewAsEnabled); };
  const navigate = (slug: string) => {
    window.history.pushState({}, "", slug === "pulse-editor" ? "/member/pulse/editor" : `/member/${slug}`);
    setPage(slug);
    setProspectId("");
    setTeamId("");
    setNavOpen(false);
    window.scrollTo(0, 0);
  };
  const openProspect = (id: string) => {
    window.history.pushState({}, "", `/member/admin-prospects/${id}`);
    setProspectId(id);
    setPage("admin-prospect-detail");
    window.scrollTo(0, 0);
  };
  const openProspectView = (view: ProspectView) => {
    const query = view === "directory" ? "" : `?view=${encodeURIComponent(view)}`;
    window.history.pushState({}, "", `/member/admin-prospects${query}`);
    setProspectId("");
    setPage("admin-prospects");
    window.scrollTo(0, 0);
  };
  const previewRole = role === "admin" && viewAsEnabled && viewAsTarget ? viewAsTarget.role : role;
  const openTeam = (id: string, source?: string) => {
    const base = previewRole === "admin" ? "admin-teams" : "teams";
    window.history.pushState({}, "", `/member/${base}/${id}${source ? `?source=${encodeURIComponent(source)}` : ""}`);
    setTeamId(id); setPage(previewRole === "admin" ? "admin-team-detail" : "team-detail"); window.scrollTo(0, 0);
  };
  const backToTeams = () => {
    if (previewRole === "admin") {
      window.history.pushState({}, "", "/member/admin-prospects?view=team"); setPage("admin-prospects");
    } else { window.history.pushState({}, "", "/member/teams"); setPage("teams"); }
    setTeamId(""); window.scrollTo(0, 0);
  };
  const leave = async () => { await signOut({ redirectUrl: "/" }); };
  const screens: Record<string, ReactNode> = {
    pulse: <PulsePage onCreatePost={() => navigate("pulse-editor")} />,
    "pulse-editor": <UserPostingEditor onBack={() => navigate("pulse")} contributorName={identity.name} />,
    dashboard: <Dashboard role={previewRole} />,
    projects: <ProjectsPage isAdmin={previewRole === "admin"} />,
    ideas: <MemberIdeasPage role={previewRole} />,
    teams: <><PageHead title="Teams" intro="" /><VentureTeamsPage onOpen={openTeam} isAdmin={previewRole === "admin"} /></>,
    "team-detail": teamId ? <VentureTeamDetailPage teamId={teamId} isAdmin={false} onBack={backToTeams} onSaved={openTeam} /> : <VentureTeamsPage onOpen={openTeam} isAdmin={false} />,
    legal: <AgreementsPage isAdmin={previewRole === "admin"} />,
    "beta-programs": <BetaPage />,
    updates: <UpdatesPage />,
    notifications: <NotificationsPage />,
    support: <SupportPage />,
    profile: <ProfilePage identity={identity} role={role} onSaved={setIdentity} />,
    ...(role === "admin" ? {
      "admin-profile": <ProfilePage identity={identity} role={role} onSaved={setIdentity} />,
      "admin-prospects": <AdminProspectsPage onOpen={openProspect} onOpenTeam={openTeam} />,
      "admin-prospect-detail": prospectId ? <AdminProspectDetailPage prospectId={prospectId} onBack={() => openProspectView("directory")} onView={openProspectView} onOpenTeam={openTeam} /> : <AdminProspectsPage onOpen={openProspect} onOpenTeam={openTeam} />,
      "admin-team-detail": teamId ? <VentureTeamDetailPage teamId={teamId} isAdmin onBack={backToTeams} onSaved={openTeam} /> : <AdminProspectsPage onOpen={openProspect} onOpenTeam={openTeam} />,
      "admin-clients": <AdminUsersPage currentAuthUserId={identity.id} roleFilter="client" />,
      "admin-tools": <AdminToolsPage />,
      "admin-users": <AdminUsersPage currentAuthUserId={identity.id} />,
      "admin-legal": <AgreementsPage isAdmin />,
      "admin-beta": <BetaPage />,
      "admin-labels": <AdminLabelsPage />,
      "admin-teams": <AdminSectionPage title="Teams" description="Organize project teams and review their membership." />,
      "admin-roles": <AdminSectionPage title="Roles" description="Review administrative and project role definitions." />,
      "admin-communication": <AdminSectionPage title="Communication" description="Manage administrative communication workflows." />,
      "admin-view-as": <AdminViewAsPage selected={viewAsTarget} onSelect={selectViewAsTarget} />,
    } : {}),
  };
  const adminPrimaryNav = memberNav.filter(({ slug }) => !["legal", "beta-programs"].includes(slug));
  const visibleNav = role === "admin" && previewRole === "admin"
    ? [
        ...adminPrimaryNav.filter(({ slug }) => slug === "ideas"),
        ...adminPrimaryNav.filter(({ slug }) => slug === "projects"),
        ...adminAudienceNav,
        adminToolsNavItem,
        ...adminPrimaryNav.filter(({ slug }) => !["ideas", "projects"].includes(slug)),
        ...sidebarUtilityNav.filter(({ slug }) => slug !== "profile"),
      ]
    : [...memberNav, ...sidebarUtilityNav];
  const isAdminPage = role === "admin" && adminNav.some(({ slug }) => slug === page);
  const adminPageTitle = page === "admin-profile" ? "Profile & Security" : adminNav.find(({ slug }) => slug === page)?.label || "Admin";
  const isDashboard = page === "dashboard";
  const isStructuredPage = ["pulse", "pulse-editor", "ideas", "beta-programs", "updates", "profile", "notifications", "support", "teams", "team-detail", "admin-prospect-detail", "admin-team-detail", "admin-tools", ...adminAudienceNav.map(({ slug }) => slug), ...adminNav.map(({ slug }) => slug)].includes(page);
  const projectRouteSlug = window.location.pathname.split("/").filter(Boolean)[2];
  const isProjectDetail = page === "projects" && (new URLSearchParams(window.location.search).has("adminEdit") || Boolean(projectRouteSlug));
  const isProjectsCatalog = page === "projects" && !isProjectDetail;
  return (
    <div className="member-shell">
      <aside className={`member-sidebar ${navOpen ? "open" : ""}`}>
        <div className="member-brand">
          <a href="/" aria-label="Orbit Systems home">
            <img src="/OSAI_Main-Logo.png?v=20260731" alt="Orbit Systems — Augmented Intelligence" width="1280" height="640" />
          </a>
        </div>
        <nav aria-label="Member navigation">
          {visibleNav.map(({ slug, label, icon: Icon, count }) => (
            <a
              href={`/member/${slug}`}
              className={page === slug || (slug === "pulse" && page === "pulse-editor") || (slug === "teams" && page === "team-detail") || (slug === "admin-prospects" && ["admin-prospect-detail", "admin-team-detail"].includes(page)) ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(slug);
              }}
              key={slug}
            >
              <Icon />
              <span>{label}</span>
              {count ? <b>{count}</b> : null}
            </a>
          ))}
          {role === "admin" && (
            <button className={`sidebar-view-as-toggle${viewAsEnabled ? " active" : ""}`} type="button" aria-pressed={viewAsEnabled} onClick={async () => { if (!viewAsTarget) { navigate("admin-view-as"); return; } const next = !viewAsEnabled; const response = await fetch("/api/admin/view-as", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: next, authUserId: viewAsTarget.authUserId }) }); if (!response.ok) return; setViewAsEnabled(next); persistViewAs(viewAsTarget, next); window.location.assign("/member/ideas"); }}><Eye /><span>{viewAsTarget ? `View As: ${accountRoleLabels[viewAsTarget.role]}` : "View As"}</span></button>
          )}
          {role === "admin" && (
            <a href="/member/admin-profile" className={isAdminPage ? "active sidebar-admin-link" : "sidebar-admin-link"} onClick={(event) => { event.preventDefault(); navigate("admin-profile"); }}>
              <UserCog />
              <span>Admin</span>
            </a>
          )}
          <a href="/member/support" className={`${page === "support" ? "active " : ""}sidebar-support-link${role !== "admin" ? " client-support-link" : ""}`} onClick={(event) => { event.preventDefault(); navigate("support"); }}>
            <CircleHelp />
            <span>Support</span>
          </a>
          <button className="sidebar-signout" type="button" onClick={leave}>
            <LogOut />
            <span>Sign Out</span>
          </button>
        </nav>
      </aside>
      <div className="member-main">
        {isDashboard || isStructuredPage || page === "legal" || isProjectsCatalog || isProjectDetail ? (
          <header className="member-topbar agreements-mobile-topbar">
            <button className="member-menu" onClick={() => setNavOpen(!navOpen)} aria-label="Open navigation">
              <Menu />
            </button>
          </header>
        ) : (
          <header className="member-topbar">
            <button className="member-menu" onClick={() => setNavOpen(!navOpen)} aria-label="Open navigation">
              <Menu />
            </button>
            <span className="topbar-title">{role === "admin" ? "Admin Hub" : role === "member" ? "Member Hub" : `${accountRoleLabels[role]} Hub`}</span>
          </header>
        )}
        <main className={`member-content${isDashboard ? " dashboard-content" : isStructuredPage ? " structured-content" : page === "legal" || page === "admin-legal" ? " agreements-content" : isProjectsCatalog ? " projects-content" : isProjectDetail ? " project-details-content" : ""}`}>
          {isAdminPage && (
            <div className="admin-page-header">
              <header className="member-page-head"><h1>{adminPageTitle}</h1></header>
              <AdminHeaderNav active={page} onNavigate={navigate} />
            </div>
          )}
          {screens[page] || <Dashboard role={role} />}
        </main>
      </div>
      {navOpen && <button className="nav-scrim" onClick={() => setNavOpen(false)} aria-label="Close navigation" />}
    </div>
  );
}

function ProtectedMemberHub() {
  const { isLoaded, isSignedIn } = useAuth();
  const isDevelopmentPreview = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_MEMBER_PREVIEW === "true";
  useEffect(() => {
    if (isLoaded && !isSignedIn && !isDevelopmentPreview) window.location.replace("/auth/sign-in");
  }, [isDevelopmentPreview, isLoaded, isSignedIn]);
  if (isDevelopmentPreview) return <MemberHub />;
  if (!isLoaded)
    return (
      <main className="session-check">
        <ShieldCheck />
        <p>Checking your secure session…</p>
      </main>
    );
  if (!isSignedIn)
    return (
      <main className="session-check">
        <ShieldCheck />
        <p>Taking you to sign in…</p>
      </main>
    );
  return <MemberHub />;
}

export default function App() {
  const pathname = usePathname();
  if (pathname.startsWith("/auth/")) return <AuthPage />;
  return pathname.startsWith("/member") ? <ProtectedMemberHub /> : <PublicSite />;
}
