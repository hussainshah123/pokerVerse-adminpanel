import { Suspense } from "react";
import { getAdmin } from "@/lib/auth";
import { visibleNav } from "@/lib/nav";
import { API_BASE_URL } from "@/lib/config";
import { logoutAction } from "@/app/actions/auth";
import { ShellChrome } from "@/components/layout/shell-chrome";
import { Toaster } from "@/components/ui/toast";

async function Chrome() {
  const admin = await getAdmin();
  let host = API_BASE_URL;
  try {
    host = new URL(API_BASE_URL).host;
  } catch {}
  return (
    <ShellChrome
      admin={{ name: admin.name, email: admin.email, role: admin.role, mustChangePassword: admin.mustChangePassword }}
      nav={visibleNav(admin.permissions)}
      logoutAction={logoutAction}
      apiHost={host}
    />
  );
}

function ChromeSkeleton() {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-ink lg:block" aria-hidden />
      <div className="sticky top-0 z-20 h-14 border-b border-line bg-midnight/85" aria-hidden />
    </>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="felt-glow min-h-screen lg:pl-64">
      <Suspense fallback={<ChromeSkeleton />}>
        <Chrome />
      </Suspense>
      <main id="main" className="mx-auto w-full max-w-[1500px] px-4 py-6 lg:px-6">
        {children}
      </main>
      <Toaster />
    </div>
  );
}
