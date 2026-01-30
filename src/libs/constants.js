// SOCKET RELATED
export const SOCKET_NAMESPACES = {
  DEMO: '/demo',
  CRASH_GAME: '/crash-game',
  ATOMIC_ROULETTE: '/atomic-roulette',
  WALLET: '/wallet',
  HOST_WALLET: '/host-wallet'
}

export const SOCKET_EMITTERS = {
  DEMO_HELLO_WORLD: SOCKET_NAMESPACES.DEMO + '/helloWorld',
  WALLET_USER_WALLET_BALANCE: SOCKET_NAMESPACES.WALLET + '/userWalletBalance',
  CRASH_GAME_WAITING_TIMER: SOCKET_NAMESPACES.CRASH_GAME + '/waitingTimer',
  CRASH_GAME_GRAPH_TIMER: SOCKET_NAMESPACES.CRASH_GAME + '/graphTimer',
  CRASH_GAME_ROUND_STARTED: SOCKET_NAMESPACES.CRASH_GAME + '/roundStarted',
  CRASH_GAME_ROUND_STOPPED: SOCKET_NAMESPACES.CRASH_GAME + '/roundStopped',
  CRASH_GAME_ROUND_BETTING_ON_HOLD: SOCKET_NAMESPACES.CRASH_GAME + '/roundBettingOnHold',
  CRASH_GAME_PLACED_BETS: SOCKET_NAMESPACES.CRASH_GAME + '/placedBets',

  ATOMIC_ROULETTE_ROUND_STARTED: SOCKET_NAMESPACES.ATOMIC_ROULETTE + '/roundStarted',
  ATOMIC_ROULETTE_WAITING_TIMER: SOCKET_NAMESPACES.ATOMIC_ROULETTE + '/waitingTimer',
  ATOMIC_ROULETTE_RESULT: SOCKET_NAMESPACES.ATOMIC_ROULETTE + '/roundResult',
  ATOMIC_ROULETTE_ROUND_STOPPED: SOCKET_NAMESPACES.ATOMIC_ROULETTE + '/roundStopped',
  ATOMIC_ROULETTE_PLACED_BETS: SOCKET_NAMESPACES.ATOMIC_ROULETTE + '/placedBets',
  ATOMIC_ROULETTE_HOST_PLACED_BETS: SOCKET_NAMESPACES.ATOMIC_ROULETTE + '/hostPlacedBets',
  HOST_WALLET_USER_WALLET_BALANCE: SOCKET_NAMESPACES.HOST_WALLET + '/hostWalletBalance',
  ATOMIC_ROULETTE_STREAM_ENDED: SOCKET_NAMESPACES.ATOMIC_ROULETTE + '/streamEnded'
}

export const SOCKET_LISTENERS = {
  DEMO_HELLO_WORLD: SOCKET_NAMESPACES.DEMO + '/helloWorld'
}

export const SOCKET_ROOMS = {
  WALLET_USER: SOCKET_NAMESPACES.WALLET + '/user', // append id of the user like this /user:1 for one to one,
  HOST_WALLET_USER: SOCKET_NAMESPACES.HOST_WALLET + '/host',
  DEMO_USER: SOCKET_NAMESPACES.DEMO + '/demo' // append id of the demo like this /demo:1 for one to one
}
// SOCKET RELATED

export const USER_TYPES = {
  BOT: 'BOT',
  USER: 'USER',
  ADMIN: 'ADMIN',
  INFLUENCER: 'INFLUENCER',
  HOST: 'HOST'
}

export const GAMES = {
  DICE: 'dice',
  CRASH: 'crash'
}

export const BET_RESULT = {
  WON: 'won',
  LOST: 'lost',
  CANCELLED: 'cancelled',
  PENDING: 'pending',
  PUSH: 'push'
}

export const CRASH_GAME_STATE = {
  STARTED: '1',
  ON_HOLD: '2',
  GRAPH_FINISHED: '3',
  STOPPED: '0'
}

export const ROULETTE_GAME_STATE = {
  STOPPED: '0',
  STARTED: '1',
  ON_HOLD: '2'
}

export const DEFAULT_GAME_ID = {
  CRASH: 1,
  ATOMIC_ROULETTE: 5
}

export const AFFILIATE_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE'
}

export const TRANSACTION_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed'
}

export const TRANSACTION_TYPES = {
  DEPOSIT: 'deposit',
  WITHDRAW: 'withdraw',
  REFUND: 'refund',
  BET: 'bet',
  WIN: 'win',
  ROLLBACK: 'rollback',
  USER_BET_ON_HOST_BOARD: 'user_bet_on_host_board',
  USER_WIN_ON_HOST_BOARD: 'user_win_on_host_board',
  CREATOR_MODE_BET: 'creator_mode_bet',
  CREATOR_MODE_WIN: 'creator_mode_win',
  CREATOR_MODE_BET_ROLLBACK: 'creator_mode_bet_rollback',
  CREATOR_MODE_LOST: 'creator_mode_lost'
}

export const PAYMENT_METHODS = {
  GAME: 'game',
  COIN_PAYMENT: 'coinPayment',
  BONUS: 'bonus',
  MANUAL_DEPOSIT: 'manual_deposit'
}

export const VENDORS = {
  MAILGUN: 'MAILGUN',
  SENDGRID: 'SENDGRID'
}

export const JOINING_BONUS_STATUS = {
  TRUE: true,
  FALSE: false
}

export const REFERRAL_BONUS_STATUS = {
  TRUE: true,
  FALSE: false
}

export const BONUS_TYPES = {
  REFERRAL: 'referral',
  JOINING: 'joining',
  CASHBACK: 'cashback'
}

export const BONUS_STATUS = {
  ACTIVE: 'active',
  CLAIMED: 'claimed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
  FORFEIT: 'forfeit',
  READY_TO_CLAIM: 'readyToClaim'
}

export const WAGERING_STATUS = {
  APPROVED: 'APPROVED',
  PENDING: 'PENDING',
  REJECTED: 'REJECTED',
  REQUESTED: 'REQUESTED',
  RE_REQUESTED: 'RE-REQUESTED',
  ACTIVE: 'ACTIVE',
  COMPLETE: 'COMPLETE'
}

export const SETTLEMENT_STATUS = {
  COMPLETED: 'completed',
  PENDING: 'pending'
}

export const REMARK = {
  PLAYER_BET_ON_HOST_BOARD: 'player_bet_on_host_board'
}

export const ATOMIC_ROULETTE_BET_TYPES = {
  USER_BET: 'USER_BET', // A bet placed by a user
  HOST_BET: 'HOST_BET', // A bet placed by a host
  USER_BET_ON_HOST_BOARD: 'USER_BET_ON_HOST_BOARD', // A bet placed by a user on a host's board,
  HOST_BET_CREATOR_MODE: 'HOST_BET_CREATOR_MODE' // A bet placed by a host in creator mode
}


export const LEVELS = [
  { level: 1, xp: 0, rakeBack: 0 },
  { level: 2, xp: 1000, rakeBack: 0 },
  { level: 3, xp: 10000, rakeBack: 0 },
  { level: 4, xp: 100000, rakeBack: 3 },
  { level: 5, xp: 1000000, rakeBack: 4 },
  { level: 6, xp: 4500000, rakeBack: 5 },
  { level: 7, xp: 12000000, rakeBack: 5 },
  { level: 8, xp: 23000000, rakeBack: 5 },
  { level: 9, xp: 58000000, rakeBack: 5 },
  { level: 10, xp: 170000000, rakeBack: 5 },
];


export const ATOMIC_ROULETTE_RTP = 94.74;
