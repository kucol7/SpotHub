import FavoriteCard from "./FavoriteCard";
import type { FavoriteItem } from "./FavoritesSection";

type PublicFavoritesSectionProps = {
  favorites: FavoriteItem[];
};

export default function PublicFavoritesSection({
  favorites,
}: PublicFavoritesSectionProps) {
  return (
    <section>
      <h2 className="mb-4 border-l-4 border-purple-500 pl-4 text-xl font-medium text-sh-text">
        Ulubione
      </h2>

      {favorites.length === 0 ? (
        <p className="text-sm text-sh-muted">
          Użytkownik nie wybrał jeszcze ulubionych filmów
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {favorites.map(({ position, video }) => (
            <FavoriteCard key={position} video={video} />
          ))}
        </div>
      )}
    </section>
  );
}
