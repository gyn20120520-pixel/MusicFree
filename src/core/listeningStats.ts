/**
 * 本地听歌时长（仿 Spotify「声音胶囊」）
 *
 * 统计口径：
 * - **真实时长**：只在引擎处于播放中时，按进度事件推进的秒数累加（seek 造成的大跳变不计）；
 * - **单曲次数**：真正出声（subscribePlaybackStarted）时 +1，5 秒内同一首重复触发只记一次；
 * - **展示值 = 真实时长 + 偏移量**。偏移量只影响展示，`reset` 只清偏移，不动真实数据——
 *   这样"改数字"是可逆的，用户随时能回到真实统计。
 *
 * 持久化在 MMKV（App.listeningStats）。统计失败一律吞掉：这是装饰性数据，不能影响播放。
 */
import { atom, getDefaultStore } from 'jotai';

import { getObject, getOrCreateMMKV, setObject } from '@/infra/storage';
import { PlaybackState } from '@/native/audioEngine';
import { coerceMusicItem, mediaKey } from '@/utils/media';

import type { IPlayer } from '@/core/player';
import type { MusicItem } from '@/types';

const STORE_ID = 'App.listeningStats';
const TOTAL_KEY = 'totalSeconds';
const OFFSET_KEY = 'offsetSeconds';
const TRACKS_KEY = 'tracks';
/** Top 榜保留的曲目数（再多也没人看，还拖慢每次写盘） */
const TRACK_CAP = 200;
/** 写盘节流：听歌是每 500ms 一次的事件，不能每次都落盘 */
const PERSIST_INTERVAL_MS = 10_000;
/** 单次进度推进的上限（秒）：超过视为 seek / 引擎跳变，不计入时长 */
const MAX_TICK_DELTA = 5;
/** 同一首的重复起播去重窗口 */
const REPEAT_GUARD_MS = 5_000;

export interface TrackStat {
    key: string;
    title: string;
    artist?: string;
    artwork?: string;
    /** 累计播放次数 */
    count: number;
    /** 该曲累计收听秒数 */
    seconds: number;
}

export interface ListeningSnapshot {
    /** 真实累计秒数（不含偏移） */
    realSeconds: number;
    /** 展示用偏移（可正可负） */
    offsetSeconds: number;
    /** 展示秒数，已夹到 >= 0 */
    displaySeconds: number;
    /** 按播放次数排序的 Top 榜 */
    topTracks: readonly TrackStat[];
}

const store = getOrCreateMMKV(STORE_ID);

function readNumber(key: string): number {
    const value = store.getNumber(key);
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function readTracks(): TrackStat[] {
    const raw = getObject<Record<string, TrackStat>>(store, TRACKS_KEY);
    if (!raw || typeof raw !== 'object') {
        return [];
    }
    return Object.values(raw).filter(
        (item): item is TrackStat =>
            !!item &&
            typeof item.key === 'string' &&
            typeof item.count === 'number' &&
            typeof item.seconds === 'number',
    );
}

function snapshot(): ListeningSnapshot {
    const realSeconds = Math.max(0, readNumber(TOTAL_KEY));
    const offsetSeconds = readNumber(OFFSET_KEY);
    const topTracks = readTracks()
        .sort((a, b) => b.count - a.count || b.seconds - a.seconds)
        .slice(0, TRACK_CAP);
    return {
        realSeconds,
        offsetSeconds,
        displaySeconds: Math.max(0, realSeconds + offsetSeconds),
        topTracks,
    };
}

/** UI 订阅的真相源；所有写操作后整体替换（引用变化才会触发重渲） */
export const listeningStatsAtom = atom<ListeningSnapshot>(snapshot());

function publish(): void {
    listeningStatsStore.set(listeningStatsAtom, snapshot());
}

/** 让 atom 可写：core 里不引入 React，用 jotai 的 store 句柄直接 set */
const listeningStatsStore = getDefaultStore();

let totalSeconds = readNumber(TOTAL_KEY);
let offsetSeconds = readNumber(OFFSET_KEY);
let tracks: Record<string, TrackStat> = {};
for (const item of readTracks()) {
    tracks[item.key] = item;
}

let dirty = false;
let persistTimer: ReturnType<typeof setInterval> | null = null;
let lastPosition = 0;
let playing = false;
let lastStartedKey: string | null = null;
let lastStartedAt = 0;
/** 当前曲：进度回调里用来把秒数记到正确的歌上 */
let currentItem: MusicItem | null = null;
/** 当前曲在 tracks 里的键：进度回调每 500ms 一次，避免每次都重算 mediaKey */
let currentStatKey: string | null = null;

function persist(force = false): void {
    if (!dirty && !force) {
        return;
    }
    try {
        store.set(TOTAL_KEY, totalSeconds);
        store.set(OFFSET_KEY, offsetSeconds);
        setObject(store, TRACKS_KEY, tracks);
        dirty = false;
    } catch {
        // 统计是装饰性数据：写盘失败不影响播放
    }
}

function touchTrack(item: MusicItem): TrackStat | null {
    const clean = coerceMusicItem(item);
    if (!clean) {
        return null;
    }
    const key = mediaKey(clean);
    const existing = tracks[key];
    const next: TrackStat = existing ?? {
        key,
        title: clean.title ?? '',
        artist: clean.artist,
        artwork: clean.artwork,
        count: 0,
        seconds: 0,
    };
    // 元信息可能后来才补齐（插件返回慢），有值就刷新
    if (clean.title) {
        next.title = clean.title;
    }
    if (clean.artist) {
        next.artist = clean.artist;
    }
    if (clean.artwork) {
        next.artwork = clean.artwork;
    }
    tracks[key] = next;
    return next;
}

/** 单曲累计秒数：与总时长同源推进，按当前曲归属（曲目对象在切歌时已登记，这里只加数） */
function creditSeconds(delta: number): void {
    totalSeconds += delta;
    if (currentStatKey) {
        const stat = tracks[currentStatKey];
        if (stat) {
            stat.seconds += delta;
        }
    }
    dirty = true;
}

export const listeningStats = {
    getSnapshot(): ListeningSnapshot {
        return snapshot();
    },

    /** 显示分钟数（向下取整），供胶囊大字用 */
    displayMinutes(): number {
        return Math.floor(Math.max(0, totalSeconds + offsetSeconds) / 60);
    },

    /** +N 小时（覆盖显示） */
    addHours(hours: number): void {
        offsetSeconds += Math.round(hours * 3600);
        dirty = true;
        persist(true);
        publish();
    },

    /** 直接把显示值设成「h 小时 m 分」，内部换算成偏移量 */
    setDisplayed(hours: number, minutes: number): void {
        const target = Math.max(
            0,
            Math.round(hours) * 3600 + Math.round(minutes) * 60,
        );
        offsetSeconds = target - totalSeconds;
        dirty = true;
        persist(true);
        publish();
    },

    /** 清掉偏移，回到真实统计 */
    resetOffset(): void {
        offsetSeconds = 0;
        dirty = true;
        persist(true);
        publish();
    },

    /** 直接改写某首歌的累计播放次数（长按常听榜） */
    setTrackCount(key: string, count: number): void {
        const stat = tracks[key];
        if (!stat) {
            return;
        }
        stat.count = Math.max(0, Math.round(count));
        dirty = true;
        persist(true);
        publish();
    },

    /** 挂到播放器上：接三个事件，返回解绑函数 */
    setup(player: IPlayer): () => void {
        lastPosition = 0;
        playing = false;
        dirty = true;
        // 会话恢复可能已经有一首在播：先登记，别把秒数记到空处
        currentItem = coerceMusicItem(player.getCurrentMusic());
        currentStatKey = currentItem ? mediaKey(currentItem) : null;
        if (currentItem) {
            touchTrack(currentItem);
        }

        const stopState = player.subscribePlaybackState(state => {
            const isPlaying = state === PlaybackState.Playing;
            if (isPlaying && !playing) {
                lastPosition = 0;
            }
            playing = isPlaying;
        });

        const stopStarted = player.subscribePlaybackStarted(item => {
            const clean = coerceMusicItem(item);
            if (!clean) {
                return;
            }
            const key = mediaKey(clean);
            const now = Date.now();
            if (
                key === lastStartedKey &&
                now - lastStartedAt < REPEAT_GUARD_MS
            ) {
                return;
            }
            lastStartedKey = key;
            lastStartedAt = now;
            const stat = touchTrack(clean);
            if (stat) {
                stat.count += 1;
                dirty = true;
                publish();
            }
        });

        const stopProgress = player.subscribeProgress(progress => {
            const position = progress.position;
            if (!playing) {
                lastPosition = position;
                return;
            }
            const delta = position - lastPosition;
            // 只在「正常推进」时累计：倒退 / 大跳（seek、切歌）都只重置基准
            if (delta > 0 && delta <= MAX_TICK_DELTA) {
                creditSeconds(delta);
            }
            lastPosition = position;
        });

        const stopCurrent = player.subscribeCurrentMusic(item => {
            currentItem = coerceMusicItem(item);
            currentStatKey = currentItem ? mediaKey(currentItem) : null;
            if (currentItem) {
                touchTrack(currentItem);
            }
            lastPosition = 0;
        });

        if (!persistTimer) {
            persistTimer = setInterval(() => persist(), PERSIST_INTERVAL_MS);
        }
        publish();

        return () => {
            stopState();
            stopStarted();
            stopProgress();
            stopCurrent();
            if (persistTimer) {
                clearInterval(persistTimer);
                persistTimer = null;
            }
            persist(true);
        };
    },
};
