import React from 'react';
import { resolveGameImage } from '../../data/featuredGames';
import { ManagedGame } from '../../types';
import { CONFIG } from '../../config';
import { useAppContext } from '../../context/AppContext';

const LobbyBannerCard: React.FC<{
  lobby: ManagedGame;
  defaultPlayUrl: string;
}> = ({ lobby, defaultPlayUrl }) => {
  const imageSrc = resolveGameImage(lobby.id, lobby.image);
  const href = lobby.playUrl?.trim() || defaultPlayUrl;

  return (
    <a
      href={href}
      className="group relative block rounded-[2px] overflow-hidden border border-slate-200 shadow-sm bg-[#0a0a0a] transition-transform active:scale-[0.99]"
    >
      {/* Aspect Ratio Banner Image */}
      <div className="relative aspect-[16/7.2] sm:aspect-[21/8.5] w-full overflow-hidden">
        <img
          src={imageSrc}
          alt={lobby.nameEn}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />

        {/* Live Sports Scoreboard Overlay on Right Side for Sports Banner */}
        {lobby.showLiveScoreboard && (
          <div className="absolute top-0 right-0 bottom-7 sm:bottom-10 w-[34%] min-w-[118px] max-w-[195px] bg-black/75 backdrop-blur-[1px] px-2.5 sm:px-4 py-2 sm:py-3 flex flex-col justify-between">
            {/* LIVE Pill */}
            <div className="inline-flex items-center self-start rounded-md overflow-hidden shadow-md border border-white/10">
              <span className="bg-white text-[#E50914] px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-black leading-none flex items-center">
                ((•))
              </span>
              <span className="bg-[#E50914] text-white px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-xs font-bold tracking-wider uppercase leading-none">
                LIVE
              </span>
            </div>

            {/* Match Counts */}
            <div className="space-y-1 sm:space-y-1.5 my-auto pt-1">
              <div className="flex items-center justify-between text-white text-[11px] sm:text-sm font-medium">
                <span className="tracking-wide">Cricket</span>
                <span className="bg-white text-black font-bold text-[10px] sm:text-xs w-5 h-5 sm:w-6 sm:h-6 rounded flex items-center justify-center shadow">
                  5
                </span>
              </div>
              <div className="flex items-center justify-between text-white text-[11px] sm:text-sm font-medium">
                <span className="tracking-wide">Football</span>
                <span className="bg-white text-black font-bold text-[10px] sm:text-xs w-5 h-5 sm:w-6 sm:h-6 rounded flex items-center justify-center shadow">
                  11
                </span>
              </div>
              <div className="flex items-center justify-between text-white text-[11px] sm:text-sm font-medium">
                <span className="tracking-wide">Tennis</span>
                <span className="bg-white text-black font-bold text-[10px] sm:text-xs w-5 h-5 sm:w-6 sm:h-6 rounded flex items-center justify-center shadow">
                  16
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bar: Title & Angled Yellow Play Now Badge */}
      <div className="h-7 sm:h-9 bg-[#0a0a0a] flex items-center justify-between pl-2.5 sm:pl-4 border-b-[2px] border-[#FFB800]">
        <span className="text-white font-semibold text-xs sm:text-sm md:text-base tracking-wide">
          {lobby.nameEn}
        </span>

        {/* Slanted Yellow "Play Now" Button */}
        <div className="h-full flex items-stretch shrink-0">
          <div
            className="bg-[#FFB800] group-hover:bg-[#ffc629] text-[#111827] text-[10px] sm:text-xs md:text-sm font-semibold pl-5 sm:pl-6 pr-2.5 sm:pr-4 flex items-center justify-center transition-colors"
            style={{
              clipPath: 'polygon(11px 0%, 100% 0%, 100% 100%, 0% 100%)',
            }}
          >
            <span className="tracking-wide whitespace-nowrap">
              {lobby.actionText?.trim() || 'Play Now'}
            </span>
          </div>
        </div>
      </div>
    </a>
  );
};

const GameCard: React.FC<{ game: ManagedGame; defaultPlayUrl: string }> = ({
  game,
  defaultPlayUrl,
}) => {
  const imageSrc = resolveGameImage(game.id, game.image);
  const href = game.playUrl?.trim() || defaultPlayUrl;

  return (
    <a
      href={href}
      className="group relative block rounded-[2px] overflow-hidden border border-slate-200 bg-[#0a0a0a] shadow-sm transition-transform active:scale-[0.98]"
    >
      {/* Artwork Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0a0a0a]">
        <img
          src={imageSrc}
          alt={game.nameEn}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>

      {/* Bottom Bar: Game Title on Left & Slanted Yellow Play Now on Right */}
      <div className="h-6 sm:h-8 bg-[#0a0a0a] flex items-center justify-between pl-2 sm:pl-3 border-b-[2px] border-[#FFB800]">
        <span className="text-white font-semibold text-[10px] sm:text-xs md:text-sm truncate pr-1">
          {game.nameEn}
        </span>

        <div className="h-full flex items-stretch shrink-0">
          <div
            className="bg-[#FFB800] group-hover:bg-[#ffc629] text-[#111827] text-[9px] sm:text-xs font-semibold pl-3.5 sm:pl-5 pr-2 sm:pr-3 flex items-center justify-center transition-colors"
            style={{
              clipPath: 'polygon(9px 0%, 100% 0%, 100% 100%, 0% 100%)',
            }}
          >
            <span className="tracking-tight whitespace-nowrap">
              {game.actionText?.trim() || 'Play Now'}
            </span>
          </div>
        </div>
      </div>
    </a>
  );
};

export const FeaturedGamesSection: React.FC = () => {
  const { games } = useAppContext();
  const defaultPlayUrl = CONFIG.OFFICIAL_LOGIN_URL || 'https://11xbdt.live/login';

  const topLobbies = games.filter((g) => g.placement === 'top_lobby');
  const topPair = games.filter((g) => g.placement === 'top_pair');
  const middleLobbies = games.filter((g) => g.placement === 'middle_lobby');
  const gridGames = games.filter((g) => g.placement === 'grid' || !g.placement);

  return (
    <div className="w-full space-y-1 sm:space-y-1.5">
      {/* 1. Sports & Virtual Sports Wide Banners */}
      {topLobbies.map((lobby) => (
        <LobbyBannerCard key={lobby.id} lobby={lobby} defaultPlayUrl={defaultPlayUrl} />
      ))}

      {/* 2. Aviator & Evolution 2-Column Row */}
      {topPair.length > 0 && (
        <div className="grid grid-cols-2 gap-x-2 gap-y-1 sm:gap-x-2.5 sm:gap-y-1.5">
          {topPair.map((game) => (
            <GameCard key={game.id} game={game} defaultPlayUrl={defaultPlayUrl} />
          ))}
        </div>
      )}

      {/* 3. Royal Gaming Wide Banner */}
      {middleLobbies.map((lobby) => (
        <LobbyBannerCard key={lobby.id} lobby={lobby} defaultPlayUrl={defaultPlayUrl} />
      ))}

      {/* 4. Full 2-Column Games Grid */}
      {gridGames.length > 0 && (
        <div className="grid grid-cols-2 gap-x-2 gap-y-1 sm:gap-x-2.5 sm:gap-y-1.5">
          {gridGames.map((game) => (
            <GameCard key={game.id} game={game} defaultPlayUrl={defaultPlayUrl} />
          ))}
        </div>
      )}
    </div>
  );
};

export default FeaturedGamesSection;
