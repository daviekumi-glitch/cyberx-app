import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getServerSupabase } from "@/lib/supabase/server";

export default async function AcademyLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getServerSupabase();
  const { data } = await supabase.auth.getUser();

  return (
    <>
      <SiteHeader signedIn={Boolean(data.user)} />
      <main id="main" className="cx-container min-h-[70dvh] py-10">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
