import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { InstallAppButton } from "@/components/site/InstallAppButton";

const NAV = [
  { to: "/builder", label: "CV Builder" },
  { to: "/templates", label: "Templates" },
  { to: "/ats-checker", label: "ATS Checker" },
  { to: "/cover-letter", label: "Cover Letter" },
  { to: "/pricing", label: "Pricing" },
] as const;

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 text-white">
      <span className="flex size-8 items-center justify-center rounded-lg bg-teal-300 text-slate-950">
        <FileText className="size-4" />
      </span>
      <span className="font-display text-base font-bold tracking-tight">
        NextStep <span className="text-teal-300">CV</span> UK
      </span>
    </Link>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const router = useRouter();

  return (
    <header className="no-print sticky top-0 z-50 border-b border-white/10 bg-slate-950/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="hidden items-center gap-7 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-sm text-slate-300 transition-colors hover:text-teal-200"
              activeProps={{ className: "text-sm text-teal-200 font-semibold" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <div className="[&_button]:text-slate-200 [&_button:hover]:bg-white/10 [&_button:hover]:text-white">
            <InstallAppButton />
          </div>
          {user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-200 hover:bg-white/10 hover:text-white"
                onClick={() => router.navigate({ to: "/dashboard" })}
              >
                Dashboard
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-200 hover:bg-white/10 hover:text-white"
                onClick={() => router.navigate({ to: "/account" })}
              >
                Account
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                onClick={async () => {
                  await signOut();
                  router.navigate({ to: "/" });
                }}
              >
                Log out
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-200 hover:bg-white/10 hover:text-white"
              onClick={() => router.navigate({ to: "/auth" })}
            >
              Login
            </Button>
          )}
          <Button
            size="sm"
            className="bg-teal-300 font-bold text-slate-950 hover:bg-teal-200"
            onClick={() => router.navigate({ to: "/builder" })}
          >
            Create CV
          </Button>
        </div>
        <button
          type="button"
          className="rounded-md p-2 text-white hover:bg-white/10 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
          aria-controls="site-mobile-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <div
          id="site-mobile-menu"
          className="border-t border-white/10 bg-slate-950 px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            <div className="[&_button]:border-white/25 [&_button]:text-white">
              <InstallAppButton mobile />
            </div>
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-1 text-sm text-slate-200 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to={user ? "/dashboard" : "/auth"}
              onClick={() => setOpen(false)}
              className="rounded-md px-2 py-1 text-sm text-slate-200 hover:bg-white/10"
            >
              {user ? "Dashboard" : "Login"}
            </Link>
            {user && (
              <>
                <Link
                  to="/account"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-1 text-sm text-slate-200 hover:bg-white/10"
                >
                  Account
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  onClick={async () => {
                    setOpen(false);
                    await signOut();
                    router.navigate({ to: "/" });
                  }}
                >
                  Log out
                </Button>
              </>
            )}
            <Button
              size="sm"
              className="bg-teal-300 font-bold text-slate-950 hover:bg-teal-200"
              onClick={() => {
                setOpen(false);
                router.navigate({ to: "/builder" });
              }}
            >
              Create CV
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}

const FOOTER = [
  {
    heading: "Product",
    links: [
      { to: "/builder", label: "CV Builder" },
      { to: "/templates", label: "Templates" },
      { to: "/ats-checker", label: "ATS Checker" },
      { to: "/cover-letter", label: "Cover Letter" },
    ],
  },
  {
    heading: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/contact", label: "Contact" },
      { to: "/privacy", label: "Privacy" },
      { to: "/cookies", label: "Cookies" },
      { to: "/terms", label: "Terms" },
    ],
  },
  {
    heading: "Support",
    links: [
      { to: "/help", label: "Help Centre" },
      { to: "/faq", label: "FAQ" },
      { to: "/pricing", label: "Pricing" },
      { to: "/tracker", label: "Job Tracker" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="no-print border-t border-white/10 bg-slate-950 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-6 text-slate-400">
            Your experience. Your next opportunity. Professional, ATS-friendly CVs built for the UK
            job market.
          </p>
        </div>
        {FOOTER.map((group) => (
          <div key={group.heading}>
            <h3 className="text-sm font-semibold text-slate-100">{group.heading}</h3>
            <ul className="mt-3 space-y-2">
              {group.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-sm text-slate-400 transition-colors hover:text-teal-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} NextStep CV UK. Built in British English.
      </div>
    </footer>
  );
}

export function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
