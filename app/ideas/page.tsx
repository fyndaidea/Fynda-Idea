import { IdeasHubBrowser } from "@/components/directory/IdeasHubBrowser";
import { FavoritesProvider } from "@/components/favorites/FavoritesProvider";
import { getApiUser } from "@/lib/auth/get-api-user";
import { listCategories } from "@/lib/db/categories-db";
import { getProfileById } from "@/lib/db/profile";
import { ideasDirectory } from "@/lib/ideas/directory";
import { directoryView, IDEA_VIEW_COOKIE, parseDirectoryOptions } from "@/lib/ideas/directory-options";
import { pageDescClass, pageTitleClass } from "@/lib/ui-classes";
import { cookies, headers } from "next/headers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Ideas",
  description: "Browse curated startup and product ideas on Fynda Idea.",
};

export default async function IdeasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const params = new URLSearchParams(Object.entries(sp).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []));
  const preferredView = directoryView((await cookies()).get(IDEA_VIEW_COOKIE)?.value);
  const options = parseDirectoryOptions(params, preferredView);
  const auth = await getApiUser(new Request("http://localhost/ideas", { headers: await headers() }));
  const profile = auth ? await getProfileById(auth.userId) : null;
  const canEdit = profile?.role === "admin";
  const [result, categories] = await Promise.all([
    ideasDirectory(options, auth?.userId).catch(() => ({ ideas: [], total: 0, page: 1, favorites: [], buckets: undefined, error: "Could not load ideas. Please try again." })),
    canEdit ? listCategories({ includeUnpublished: true }) : Promise.resolve([]),
  ]);
  const error = "error" in result ? result.error : undefined;

  return (
    <main className="ideas-page bg-[color:var(--background)]">
      <div className="ideas-page-content mx-auto w-full max-w-7xl px-4 pb-4 pt-4 sm:px-5 lg:px-6 lg:pt-5">
        <div className="ideas-page-intro mb-6 shrink-0">
          <h1 className={pageTitleClass}>Ideas</h1>
          <p className={`${pageDescClass} max-w-2xl text-[15px] leading-6`}>
            Search and browse curated startup and product ideas — discover, save, and build.
          </p>
        </div>

        <FavoritesProvider itemType="idea" initial={{ userId: auth?.userId ?? null, slugs: result.favorites }}>
          <IdeasHubBrowser
            initialIdeas={result.ideas}
            initialTotal={result.total}
            initialPage={result.page}
            initialQuery={options.q}
            initialUserId={auth?.userId ?? null}
            initialBuckets={result.buckets}
            preferredView={preferredView}
            initialError={error}
            canEdit={canEdit}
            categories={categories.map((category) => ({ id: String(category.id), name: category.name }))}
          />
        </FavoritesProvider>
      </div>
    </main>
  );
}
