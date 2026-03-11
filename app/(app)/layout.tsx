import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Brain } from "lucide-react";
import { SidebarNav } from "@/components/SidebarNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  return (
    <div className="min-h-screen flex app-shell-bg">
      {/* Sidebar */}
      <aside className="w-[272px] bg-slate-950 text-white flex flex-col shrink-0 sticky top-0 h-screen border-r border-white/10">
        {/* Logo */}
        <div className="px-5 h-[72px] flex items-center border-b border-white/[0.08]">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-brand-md">
              <Brain size={16} className="text-white" />
            </div>
            <div>
              <span className="font-display font-semibold text-white text-base tracking-tight block leading-none">
                SocialSim
              </span>
              <span className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                Conversation Lab
              </span>
            </div>
          </Link>
        </div>

        <div className="px-5 pt-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400 mb-1.5">
              Focus
            </p>
            <p className="text-xs text-slate-200 leading-relaxed">
              Train calm, confident responses in realistic social moments.
            </p>
          </div>
        </div>

        {/* Navigation */}
        <SidebarNav />

        {/* User section */}
        <div className="p-5 mt-auto border-t border-white/[0.08]">
          <div className="flex items-center gap-3 px-2 py-1">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-9 h-9 rounded-xl ring-2 ring-white/10",
                },
              }}
            />
            <div className="min-w-0">
              <span className="text-xs text-slate-400 block leading-none mb-1">
                Signed in
              </span>
              <span className="text-sm text-slate-200 font-medium truncate block">
                Account
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto min-w-0">
        <div className="max-w-[1400px] mx-auto px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
