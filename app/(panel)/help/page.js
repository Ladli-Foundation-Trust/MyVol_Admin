'use client';

import Link from 'next/link';
import { BarChart3, BookOpen, ClipboardCheck, FileText, Flag, History, LayoutDashboard, Lightbulb, Megaphone, MessageSquareWarning, Server, ShieldCheck, UserCog, Users, Waves } from 'lucide-react';
import { PageHead } from '@/components/ui';

const SECTIONS = [
  {
    icon: LayoutDashboard,
    title: 'Overview',
    href: '/',
    text: 'Your home page. The four boxes at the top show what is waiting for a person (posts to review, reports, ripple checks, feedback). Click any box to go there. Below are the main numbers and charts for the last 30 days.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    href: '/analytics',
    text: 'Pick a time period (7 days to 1 year) at the top. Each number shows the change from the period before (green = up, red = down). The tabs show growth, audience (age, cities, causes), content and impact, whether new members stay, and safety. “Download CSV” gives you a spreadsheet.',
  },
  {
    icon: ClipboardCheck,
    title: 'Review queue',
    href: '/moderation/review',
    text: 'Posts waiting for a decision. Look at the photos or video and the text. Approve if it is a real volunteering activity that follows the rules. Reject if not, and pick a reason (the author sees it).',
  },
  {
    icon: Flag,
    title: 'Reports',
    href: '/moderation/reports',
    text: 'Things members reported. For each one choose: “Keep” (no rule broken), “Remove” (takes the post down or deletes the comment/story) or “Suspend” (Admins only, blocks the account). When many people report the same post, it is hidden automatically until you decide.',
  },
  {
    icon: Waves,
    title: 'Ripple checks',
    href: '/moderation/ripple',
    text: 'When a member says another post inspired them and no friend can confirm it, they ask staff. Compare the two posts. Confirm if the link makes sense; reject if not.',
  },
  {
    icon: MessageSquareWarning,
    title: 'User feedback',
    href: '/moderation/feedback',
    text: 'Bug reports and ideas sent from the app. Pass bugs to the developers, then click “Mark handled”.',
  },
  {
    icon: FileText,
    title: 'Content (posts, comments, stories, hashtags)',
    href: '/content/posts',
    text: 'Browse and search everything members post. Click a post to see all its details, comments, reports and history. From there you can feature it on Explore, take it down, or delete comments.',
  },
  {
    icon: Megaphone,
    title: 'Announcements (Admins)',
    href: '/announcements',
    text: 'Send news from the MyVol team to everyone or to a group (a city, a cause, new or inactive members, or only staff). Always press “Send a test to me” first to check it on your phone. You can schedule it for later, cancel it before it goes, or withdraw it after (it disappears from the app, but phone notifications already shown stay). Don’t send too often: members can switch announcements off.',
  },
  {
    icon: Users,
    title: 'Members (Admins)',
    href: '/users',
    text: 'Find any person by name, @username, email or phone. Their page shows their posts, reports about them, login history and devices. Tools: suspend or restore, change role, sign out of all devices (lost phone), mark email as verified, remove an offensive photo or bio.',
  },
  {
    icon: UserCog,
    title: 'Staff & roles (Admins)',
    href: '/staff',
    text: 'Give someone access to this panel. Reviewers handle content; Admins can also manage people and see system pages. The person must already have a MyVol app account.',
  },
  {
    icon: ShieldCheck,
    title: 'Security log (Admins)',
    href: '/security',
    text: 'Every login and account change. Watch for many failed logins from one IP address, or “Stolen token detected”.',
  },
  {
    icon: History,
    title: 'Audit log (Admins)',
    href: '/audit',
    text: 'A permanent record of every staff action, with who did it and why. Use it to answer appeals (“why was my post removed?”).',
  },
  {
    icon: Server,
    title: 'System health (Admins)',
    href: '/system',
    text: 'Shows whether the server, database, storage, email, SMS and push notifications are working. Red or yellow items need a developer.',
  },
];

const RULES = [
  'Be fair and consistent: judge the content, not the person.',
  'When unsure, keep it and ask another admin. You can always take it down later.',
  'Always write a clear, kind reason. The member may read it.',
  'Never share members’ emails, phone numbers or reports outside the team.',
  'Self-harm or danger to someone’s life: act at once, and tell your manager right away.',
];

export default function Help() {
  return (
    <>
      <PageHead icon={BookOpen} title="How to use MyVol Admin" desc="A short guide for everyone on the team. No technical knowledge needed." />

      <div className="card card-pad help-card" style={{ marginBottom: 16 }}>
        <h3>
          <Lightbulb size={17} style={{ verticalAlign: -3 }} /> Your daily routine (10 minutes)
        </h3>
        <ol>
          <li>
            Open <Link href="/">Overview</Link>. If any of the four top boxes shows a number above 0, click it.
          </li>
          <li>
            Clear the <Link href="/moderation/review">Review queue</Link>, then the <Link href="/moderation/reports">Reports</Link>. Oldest items come first.
          </li>
          <li>
            Check <Link href="/moderation/ripple">Ripple checks</Link> and <Link href="/moderation/feedback">User feedback</Link>.
          </li>
          <li>Once a week, look at Analytics to see how MyVol is growing.</li>
        </ol>
        <p className="small">
          The red numbers in the left menu count what is waiting. They refresh every minute. Hover any <span className="faint">ⓘ</span> icon for an explanation.
        </p>
      </div>

      <div className="grid g-2">
        {SECTIONS.map((s) => (
          <Link key={s.title} href={s.href} className="card card-pad help-card attention" style={{ alignItems: 'flex-start' }}>
            <span className="icon tone-violet" style={{ width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <s.icon size={19} />
            </span>
            <div>
              <h3>{s.title}</h3>
              <p style={{ margin: 0 }}>{s.text}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid g-2 mt">
        <div className="card card-pad help-card">
          <h3>Moderation rules of thumb</h3>
          <ul>
            {RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
        <div className="card card-pad help-card">
          <h3>Words you will see</h3>
          <ul>
            <li>
              <strong>Live</strong>: the post is visible in the app.
            </li>
            <li>
              <strong>Waiting for review</strong>: only the author can see it until staff decide.
            </li>
            <li>
              <strong>Rejected</strong>: hidden from everyone except the author, who sees the reason.
            </li>
            <li>
              <strong>Suspended</strong>: the person can&apos;t log in, and their content is hidden.
            </li>
            <li>
              <strong>Deactivated</strong>: the person paused their own account. Logging in brings it back.
            </li>
            <li>
              <strong>Ripple</strong>: one post inspired another member to volunteer.
            </li>
            <li>
              <strong>Featured</strong>: chosen by staff to show in Explore → Featured.
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}
