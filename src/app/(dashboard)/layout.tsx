import Menu, { MenuFooter } from "@/components/Dashboard/Menu";
import Navbar from "@/components/Dashboard/Navbar";
import Link from "next/link";
import { StoreProvider } from "@/lib/storeContext";
import SampleDataNotice from "@/components/Dashboard/SampleDataNotice";
import { getCurrentAdminAction } from "@/actions/auth";
import { getStoreBranchesAction } from "@/actions/settings";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Load both on the server, in parallel: the admin is often far from the
  // server, so every request the browser doesn't have to make saves a round-trip.
  const [admin, branches] = await Promise.all([
    getCurrentAdminAction(),
    getStoreBranchesAction(),
  ]);
  const initialAdmin = admin
    ? { name: admin.name, email: admin.email, avatarUrl: admin.avatarUrl }
    : null;
  const initialStores = branches.success && branches.data ? branches.data : undefined;
  const storeCount = initialStores?.length ?? 3;

  return (
    <StoreProvider initialStores={initialStores}>
      <div className="min-h-screen w-full flex bg-[#f9fafb] text-[#111111] antialiased">
        {/* Sidebar: 220px on lg+, 52px icon rail below */}
        <aside data-builder-hide className="sfd-admin-sidebar sticky top-0 h-screen w-[52px] lg:w-[220px] shrink-0 bg-[#f9fafb] border-r border-[#e8e8e8] flex flex-col select-none">
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-2 lg:px-3 lg:py-4">
            {/* Brand Mark & Workspace Scope */}
            <Link
              href="/admin"
              className="flex items-center justify-center lg:justify-start gap-2.5 px-1.5 py-1 rounded-[6px] hover:bg-[#eeeeee]/60 transition-colors"
            >
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-[5px] bg-[#111111] text-white flex items-center justify-center text-[11px] font-semibold tracking-tight shrink-0"
              >
                SF
              </span>
              <div className="hidden lg:flex flex-col min-w-0">
                <span className="text-[13px] font-semibold text-[#111111] leading-tight truncate">
                  SmartFoneDoctor
                </span>
                <span className="text-[11px] text-[#6b6b6b] leading-tight truncate">
                  Admin · {storeCount} {storeCount === 1 ? "store" : "stores"}
                </span>
              </div>
            </Link>

            <Menu />
          </div>
          <div className="shrink-0 p-2 lg:px-3 border-t border-[#e8e8e8]">
            <MenuFooter />
          </div>
        </aside>

        <div className="flex-1 min-w-0 min-h-screen bg-[#f9fafb] flex flex-col">
          <div data-builder-hide>
            <Navbar initialAdmin={initialAdmin} />
          </div>
          <main data-builder-host className="flex-1 min-w-0 w-full flex flex-col pb-12">
            <SampleDataNotice />
            {children}
          </main>
        </div>
      </div>
    </StoreProvider>
  );
}
