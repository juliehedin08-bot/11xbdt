import { ManagedGame } from '../types';
import sportsLobbyImg from '../assets/images/sports_lobby_banner_1790771174859.jpg';
import virtualSportsLobbyImg from '../assets/images/virtual_sports_betradar_banner_1790771189323.jpg';
import royalGamingBannerImg from '../assets/images/royal_gaming_banner_1790771428914.jpg';

import universeCasinoImg from '../assets/images/universe_casino_card_1790771442739.jpg';
import spribeCasinoImg from '../assets/images/spribe_casino_card_1790771454489.jpg';
import aeSexyImg from '../assets/images/ae_sexy_card_1790771465584.jpg';
import jiliLobbyImg from '../assets/images/jili_games_lobby_banner_1790086293323.jpg';
import aviatrixImg from '../assets/images/aviatrix_card_1790771477753.jpg';
import crazyTimeImg from '../assets/images/crazy_time_card_1790771489838.jpg';
import funkyTimeImg from '../assets/images/funky_time_card_1790771502063.jpg';
import andarBaharImg from '../assets/images/andar_bahar_card_1790771514083.jpg';

export interface GameItem {
  id: string;
  nameEn: string;
  provider: string;
  image: string;
}

export interface FeaturedLobbyBanner {
  id: string;
  title: string;
  actionText: string;
  image: string;
  showLiveScoreboard?: boolean;
}

export const TOP_LOBBIES: FeaturedLobbyBanner[] = [
  {
    id: 'sports-lobby',
    title: 'Sports',
    actionText: 'Play Now',
    image: sportsLobbyImg,
    showLiveScoreboard: true,
  },
  {
    id: 'virtual-sports-lobby',
    title: 'Virtual Sports',
    actionText: 'Play Now',
    image: virtualSportsLobbyImg,
  },
];

export const TOP_FEATURED_PAIR: GameItem[] = [
  {
    id: 'aviator',
    nameEn: 'Aviator',
    provider: 'Spribe',
    image: '/assets/games/aviator.jpg',
  },
  {
    id: 'evolution',
    nameEn: 'Evolution',
    provider: 'Evolution',
    image: '/assets/games/evolution.jpg',
  },
];

export const ROYAL_GAMING_LOBBY: FeaturedLobbyBanner = {
  id: 'royal-gaming-lobby',
  title: 'Royal Gaming',
  actionText: 'Play Now',
  image: royalGamingBannerImg,
};

export const FEATURED_GAMES: GameItem[] = [
  {
    id: 'universe-casino',
    nameEn: 'Universe Casino',
    provider: 'Universe',
    image: universeCasinoImg,
  },
  {
    id: 'spribe',
    nameEn: 'Spribe',
    provider: 'Spribe',
    image: spribeCasinoImg,
  },
  {
    id: 'ae-sexy',
    nameEn: 'Ae Sexy',
    provider: 'AE Sexy',
    image: aeSexyImg,
  },
  {
    id: 'jili',
    nameEn: 'JILI',
    provider: 'JILI',
    image: jiliLobbyImg,
  },
  {
    id: 'ezugi',
    nameEn: 'Ezugi',
    provider: 'Ezugi',
    image: '/assets/games/ezugi.jpg',
  },
  {
    id: 'aviatrix',
    nameEn: 'Aviatrix',
    provider: 'Aviatrix',
    image: aviatrixImg,
  },
  {
    id: 'pg-soft',
    nameEn: 'PG Soft',
    provider: 'PG Soft',
    image: '/assets/games/pg_soft.jpg',
  },
  {
    id: 'playtech-casino',
    nameEn: 'Playtech Casino',
    provider: 'Playtech',
    image: '/assets/games/playtech_casino.jpg',
  },
  {
    id: 'betgames',
    nameEn: 'BetGames',
    provider: 'BetGames',
    image: '/assets/games/betgames.jpg',
  },
  {
    id: 'kingmaker',
    nameEn: 'Kingmaker',
    provider: 'Kingmaker',
    image: '/assets/games/kingmaker.jpg',
  },
  {
    id: 'roulette',
    nameEn: 'Roulette',
    provider: 'Evolution',
    image: '/assets/games/roulette.jpg',
  },
  {
    id: 'crazy-time',
    nameEn: 'Crazy Time',
    provider: 'Evolution',
    image: crazyTimeImg,
  },
  {
    id: 'funky-time',
    nameEn: 'Funky Time',
    provider: 'Evolution',
    image: funkyTimeImg,
  },
  {
    id: 'european-roulette',
    nameEn: 'European Roulette',
    provider: 'Kingmaker',
    image: '/assets/games/european_roulette.jpg',
  },
  {
    id: 'andar-bahar',
    nameEn: 'Andar Bahar',
    provider: 'Kingmaker',
    image: andarBaharImg,
  },
  {
    id: 'dragon-tiger',
    nameEn: 'Dragon Tiger',
    provider: 'Kingmaker',
    image: '/assets/games/dragon_tiger.jpg',
  },
  {
    id: 'super-ace',
    nameEn: 'Super Ace',
    provider: 'JILI',
    image: '/assets/games/super_ace.jpg',
  },
  {
    id: 'mega-fire-blaze-roulette',
    nameEn: 'Mega Fire Blaze Roulette',
    provider: 'Playtech',
    image: '/assets/games/mega_fire_blaze_roulette.jpg',
  },
  {
    id: 'rummy',
    nameEn: 'Rummy',
    provider: 'JILI',
    image: '/assets/games/rummy.jpg',
  },
  {
    id: 'teen-patti',
    nameEn: 'Teen Patti',
    provider: 'Kingmaker',
    image: '/assets/games/teen_patti.jpg',
  },
  {
    id: 'seven-up-seven-down',
    nameEn: '7 Up 7 Down',
    provider: 'Kingmaker',
    image: '/assets/games/seven_up_seven_down.jpg',
  },
  {
    id: 'money-coming',
    nameEn: 'Money Coming',
    provider: 'JILI',
    image: '/assets/games/money_coming.jpg',
  },
  {
    id: 'crazy777',
    nameEn: 'Crazy777',
    provider: 'JILI',
    image: '/assets/games/crazy777.jpg',
  },
  {
    id: 'ludo-quick',
    nameEn: 'Ludo Quick',
    provider: 'JILI',
    image: '/assets/games/ludo_quick.jpg',
  },
  {
    id: 'elite-aviator-club',
    nameEn: 'Elite Aviator Club',
    provider: 'Kingmaker',
    image: '/assets/games/elite_aviator_club.jpg',
  },
  {
    id: 'color-game',
    nameEn: 'Color Game',
    provider: 'Kingmaker',
    image: '/assets/games/color_game.jpg',
  },
  {
    id: 'sicbo',
    nameEn: 'Sicbo',
    provider: 'Kingmaker',
    image: '/assets/games/sicbo.jpg',
  },
  {
    id: 'super-bingo',
    nameEn: 'Super Bingo',
    provider: 'JILI',
    image: '/assets/games/super_bingo.jpg',
  },
  {
    id: 'ak47',
    nameEn: 'AK47',
    provider: 'JILI',
    image: '/assets/games/ak47.jpg',
  },
  {
    id: 'sa-gaming-lobby',
    nameEn: 'SA Gaming Lobby',
    provider: 'SA Gaming',
    image: '/assets/games/sa_gaming_lobby.jpg',
  },
  {
    id: '1x2-gaming',
    nameEn: '1x2 Gaming',
    provider: '1x2 Gaming',
    image: '/assets/games/one_x_two_gaming.jpg',
  },
  {
    id: 'smartsoft',
    nameEn: 'Smartsoft',
    provider: 'Smartsoft',
    image: '/assets/games/smartsoft.jpg',
  },
  {
    id: 'turbo-games',
    nameEn: 'Turbo Games',
    provider: 'Turbo Games',
    image: '/assets/games/turbo_games.jpg',
  },
  {
    id: 'galaxsys',
    nameEn: 'Galaxsys',
    provider: 'Galaxsys',
    image: '/assets/games/galaxsys.jpg',
  },
  {
    id: 'red-tiger',
    nameEn: 'Red Tiger',
    provider: 'Red Tiger',
    image: '/assets/games/red_tiger.jpg',
  },
  {
    id: 'rtg-slots',
    nameEn: 'RTG Slots',
    provider: 'RTG Slots',
    image: '/assets/games/rtg_slots.jpg',
  },
  {
    id: 'triple-pg',
    nameEn: 'Triple PG',
    provider: 'Triple PG',
    image: '/assets/games/triple_pg.jpg',
  },
  {
    id: 'rival-powered',
    nameEn: 'Rival Powered',
    provider: 'Rival Powered',
    image: '/assets/games/rival_powered.jpg',
  },
  {
    id: 'ho-gaming-lobby',
    nameEn: 'Ho Gaming Lobby',
    provider: 'Ho Gaming',
    image: '/assets/games/ho_gaming_lobby.jpg',
  },
  {
    id: 'dragoon-soft',
    nameEn: 'Dragoon Soft',
    provider: 'Dragoon Soft',
    image: '/assets/games/dragoon_soft.jpg',
  },
  {
    id: '7mojos-live',
    nameEn: '7Mojos Live',
    provider: '7Mojos',
    image: '/assets/games/seven_mojos_live.jpg',
  },
  {
    id: 'beter-live',
    nameEn: 'Beter Live',
    provider: 'Beter Live',
    image: '/assets/games/beter_live.jpg',
  },
  {
    id: 'endorphina',
    nameEn: 'Endorphina',
    provider: 'Endorphina',
    image: '/assets/games/endorphina.jpg',
  },
  {
    id: 'wazdan',
    nameEn: 'Wazdan',
    provider: 'Wazdan',
    image: '/assets/games/wazdan.jpg',
  },
  {
    id: 'qora',
    nameEn: 'Qora',
    provider: 'Qora',
    image: '/assets/games/qora.jpg',
  },
  {
    id: 'chicken-road',
    nameEn: 'Chicken Road',
    provider: 'InOut',
    image: '/assets/games/chicken_road.jpg',
  },
  {
    id: 'cricket-road',
    nameEn: 'Cricket Road',
    provider: 'InOut',
    image: '/assets/games/cricket_road.jpg',
  },
];

export const DEFAULT_MANAGED_GAMES: ManagedGame[] = [
  ...TOP_LOBBIES.map((lobby, idx) => ({
    id: lobby.id,
    nameEn: lobby.title,
    provider: 'Sportsbook',
    image: lobby.image,
    actionText: lobby.actionText,
    placement: 'top_lobby' as const,
    showLiveScoreboard: Boolean(lobby.showLiveScoreboard),
    order: idx + 1,
  })),
  ...TOP_FEATURED_PAIR.map((game, idx) => ({
    id: game.id,
    nameEn: game.nameEn,
    provider: game.provider,
    image: game.image,
    actionText: 'Play Now',
    placement: 'top_pair' as const,
    order: idx + 1,
  })),
  {
    id: ROYAL_GAMING_LOBBY.id,
    nameEn: ROYAL_GAMING_LOBBY.title,
    provider: 'Royal Gaming',
    image: ROYAL_GAMING_LOBBY.image,
    actionText: ROYAL_GAMING_LOBBY.actionText,
    placement: 'middle_lobby' as const,
    order: 1,
  },
  ...FEATURED_GAMES.map((game, idx) => ({
    id: game.id,
    nameEn: game.nameEn,
    provider: game.provider,
    image: game.image,
    actionText: 'Play Now',
    placement: 'grid' as const,
    order: idx + 1,
  })),
];

const DEFAULT_IMAGE_MAP: Record<string, string> = Object.fromEntries(
  DEFAULT_MANAGED_GAMES.map((g) => [g.id, g.image])
);

export function resolveGameImage(id: string, image?: string): string {
  if (!image) return DEFAULT_IMAGE_MAP[id] || '';
  if (image.startsWith('/src/assets/') && DEFAULT_IMAGE_MAP[id]) {
    return DEFAULT_IMAGE_MAP[id];
  }
  return image;
}

