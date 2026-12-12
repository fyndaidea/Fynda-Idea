"use client";
import { canUseMcp, visibleMcpSection } from "@/lib/mcp/access-policy";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { IdeaTracker } from "@/components/dashboard/IdeaTracker";
import ApiKeysContent from "@/components/dashboard/ApiKeysContent";
import PreferencesContent from "@/components/dashboard/PreferencesContent";
import {
  DashboardMasthead,
  DashboardPageShimmer,
  resolveDashboardSection,
  type DashboardSection,
} from "@/components/dashboard/DashboardNav";
import { PurchasesSection } from "@/components/dashboard/PurchasesSection";
import { HomeTab } from "@/components/dashboard/HomeTab";
import { SavedTab } from "@/components/dashboard/SavedTab";
import { firstName, greetingTitle } from "@/components/dashboard/UserDashboard";
import { isAdminRole } from "@/lib/auth/roles";
import { useAuth } from "@/lib/auth-context";

function sectionCopy(active: DashboardSection): string | undefined {
  switch (active) {
    case "overview":
      return "Here’s what’s live on your account.";
    case "ideas":
      return "Track ideas you’re considering, from review through build and launch.";
    case "saved":
      return "Ideas you’ve starred across the site.";
    case "purchases":
      return "Products you’ve bought, ready when you are.";
    case "preferences":
      return "Update your display name and profile.";
    case "api":
      return "Keys for MCP connectors and programmatic access.";
  }
}

function mastheadTitle(active: DashboardSection, name: string): string {
  if (active === "overview") return greetingTitle(name);
  if (active === "ideas") return "Idea tracker";
  if (active === "saved") return "Saved";
  if (active === "purchases") return "Purchases";
  if (active === "api") return "API & MCP";
  return "Preferences";
}

function DashboardBody() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const group = searchParams.get("group");
  const tab = searchParams.get("tab");
  const sectionParam = searchParams.get("section");
  const active = visibleMcpSection(resolveDashboardSection(group, tab, sectionParam), user?.role, "overview");

  if (authLoading) {
    return <DashboardPageShimmer />;
  }

  const name = firstName(user?.name, user?.email);
  const planLabel = isAdminRole(user?.role) ? "Admin" : "Member";

  return (
    <div className="min-h-[70vh] bg-[color:var(--background)]">
      <DashboardMasthead
        canUseMcp={canUseMcp(user?.role)}
        active={active}
        title={mastheadTitle(active, name)}
        planLabel={planLabel}
        meta={sectionCopy(active)}
      />

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        {active === "api" ? (
          <ApiKeysContent />
        ) : active === "preferences" ? (
          <PreferencesContent />
        ) : active === "ideas" ? (
          <IdeaTracker />
        ) : active === "saved" ? (
          <SavedTab key={user?.id} />
        ) : active === "purchases" ? (
          <PurchasesSection key={user?.id} />
        ) : (
          <HomeTab key={user?.id} />
        )}
      </div>
    </div>
  );
}

export default function DashboardClient() {
  return (
    <Suspense fallback={<DashboardPageShimmer />}>
      <DashboardBody />
    </Suspense>
  );
}
