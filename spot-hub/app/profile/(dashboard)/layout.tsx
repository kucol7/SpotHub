import ProfileSidebar from "../../../components/ProfileSidebar";

export default function ProfileDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="shrink-0 border-b border-sh-line lg:w-64 lg:border-r lg:border-b-0">
        <ProfileSidebar />
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
