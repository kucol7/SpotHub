import { User } from "lucide-react";
import type { ReactNode } from "react";

export type ProfileStat = {
  label: string;
  value: string;
};

type ProfileHeaderProps = {
  username: string;
  bio: string | null;
  avatarUrl: string | null;
  stats: ProfileStat[];
  emptyBioText?: string;
  action?: ReactNode;
};

export default function ProfileHeader({
  username,
  bio,
  avatarUrl,
  stats,
  emptyBioText = "Brak biografii. Edytuj profil, aby dodać coś o sobie.",
  action,
}: ProfileHeaderProps) {
  return (
    <>
      <section className="flex flex-wrap items-center gap-4">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={`Zdjęcie profilowe użytkownika ${username}`}
            className="size-20 shrink-0 rounded-full object-cover sm:size-32"
          />
        ) : (
          <div className="grid size-20 shrink-0 place-items-center rounded-full bg-sh-hover sm:size-32">
            <User size={18} strokeWidth={1.5} className="text-sh-muted" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0 grow basis-48 wrap-anywhere sm:basis-72">
          <h1 className="text-2xl font-medium text-sh-text sm:text-3xl">{username}</h1>

          {bio ? (
            <p className="mt-2 max-w-xl text-base leading-relaxed text-sh-secondary">{bio}</p>
          ) : (
            <p className="mt-2 max-w-xl text-base leading-relaxed text-sh-muted">{emptyBioText}</p>
          )}
        </div>
        {action}
      </section>

      <section>
        <div className="grid grid-cols-2 gap-4 text-center tabular-nums md:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="min-w-0 rounded-xl border border-sh-line bg-sh-card p-3 wrap-anywhere sm:p-4"
            >
              <p className="text-2xl font-medium text-sh-text md:text-3xl">{stat.value}</p>
              <p className="mt-1 text-sm text-sh-secondary">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
