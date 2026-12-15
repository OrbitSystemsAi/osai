import type { ReactNode } from 'react'

const pageMenuLabels: Record<string, string> = {
  'Beta Programs': 'Programs',
  Updates: 'Project Updates',
  Users: 'User Directory',
  'Profile & Security': 'Account Settings',
  Notifications: 'Notification Center',
  Ideas: 'Ideas',
  Teams: 'Teams',
  Tools: 'Tool Dictionary',
  'Legal Documents & Agreements': 'Documents & Agreements',
  'Support Page': 'Support',
  Labels: 'Labels',
  Roles: 'Roles',
  Communication: 'Communication',
}

export default function PageHead({ title, bar }: { title: ReactNode; intro?: string; bar?: ReactNode }) {
  return <>
    <div className="member-page-freeze page-head-freeze">
      <header className="member-page-head"><h1>{title}</h1></header>
      {bar || <div className="structured-page-header"><span>{typeof title === 'string' ? (pageMenuLabels[title] || title) : ''}</span></div>}
    </div>
    <div className="page-head-freeze-spacer" aria-hidden="true" />
  </>
}
