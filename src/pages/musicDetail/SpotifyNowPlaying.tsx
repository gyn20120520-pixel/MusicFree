/**
 * 正在播放（Spotify 皮肤 · 手机）
 *
 * 只替换「怎么摆」，声音链路一行没动：播放 / 暂停 / 上一首 / 下一首 / 进度 / 随机 / 循环
 * 全部还是 `core/player` 那套命令；收藏走 `useNowPlayingSongTools`，队列、分享、更多
 * 仍是原来的浮层入口。所以插件源、本地文件、歌词、封面缓存的行为与改造前一致。
 *
 * 结构：模糊封面铺底 → 顶栏三段式 → 8px 圆角主封面 → 左对齐歌名/歌手 + 圆形加号
 *      → 细白进度条 → 五键传输 → 投屏/分享/队列 → 玻璃歌词卡（点开全屏歌词）
 */
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import {
    Image,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { showToast } from '@/components/overlay';
import { sp, spLayout, spType } from '@/components/spotify/tokens';
import { SpotifyIcon } from '@/components/spotifyIcons';
import {
    PlaybackState,
    RepeatMode,
    player,
    useCurrentMusic,
    usePlaybackState,
    useRepeatMode,
} from '@/core/player';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';
import { showPlayQueuePanel } from '@/widgets/overlays/PlayQueuePanel';
import { showSharePosterPanel } from '@/widgets/overlays/SharePosterPanel';

import { KeepScreenAwake } from './components/KeepScreenAwake';
import { useNowPlayingSongTools } from './hooks/useNowPlayingSongTools';
import { BackdropLayer } from './spotify/BackdropLayer';
import { FullLyricModal } from './spotify/FullLyricModal';
import { LyricCard } from './spotify/LyricCard';
import { ProgressRow } from './spotify/ProgressRow';

/** 主播放键直径：Spotify 的 64 */
const PLAY_SIZE = 64;
/** 圆形加号按钮直径 */
const FAB_SIZE = 32;

export function SpotifyNowPlaying() {
    const t = useT();
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const { width } = useWindowDimensions();
    const current = useCurrentMusic();
    const state = usePlaybackState();
    const repeatMode = useRepeatMode();
    const { isFavorited, toggleFavorite } = useNowPlayingSongTools();

    const [coverBox, setCoverBox] = useState({ w: 0, h: 0 });
    const [lyricOpen, setLyricOpen] = useState(false);

    const artwork = current?.artwork;
    const title = firstNonBlank(current?.title) ?? t('media.unknownTitle');
    const artist = firstNonBlank(current?.artist);
    const subtitle = firstNonBlank(current?.album) ?? '正在播放';

    // 封面取可用区短边，且不超过内容宽；尺寸只由布局决定，切歌不会跳变
    const coverSize = Math.max(
        120,
        Math.min(coverBox.w, coverBox.h, width - spLayout.gutter * 2),
    );

    const inPlayback =
        state === PlaybackState.Playing ||
        state === PlaybackState.Buffering ||
        state === PlaybackState.Loading;

    const isShuffle = repeatMode === RepeatMode.Shuffle;
    const repeatOn =
        repeatMode === RepeatMode.Queue || repeatMode === RepeatMode.Single;

    return (
        <View style={styles.root}>
            {/* 深色沉浸页：状态栏恒浅色图标；看歌词时别让屏幕睡过去 */}
            <StatusBar barStyle="light-content" />
            <KeepScreenAwake />
            <BackdropLayer artwork={artwork} />

            <View
                style={[
                    styles.content,
                    {
                        paddingTop: insets.top + 6,
                        paddingBottom: Math.max(insets.bottom, 10),
                    },
                ]}
            >
                {/* 顶栏：折叠箭头 / 正在播放 + 来源 / 更多 */}
                <View style={styles.topBar}>
                    <Pressable
                        onPress={() => navigation.goBack()}
                        style={styles.topIcon}
                        accessibilityRole="button"
                        accessibilityLabel="收起"
                    >
                        <SpotifyIcon
                            name="chevron-down"
                            size={26}
                            color={sp.text}
                        />
                    </Pressable>
                    <View style={styles.topCenter}>
                        <Text style={styles.topKicker}>正在播放</Text>
                        <Text style={styles.topTitle} numberOfLines={1}>
                            {subtitle}
                        </Text>
                    </View>
                    <Pressable
                        style={styles.topIcon}
                        onPress={() => {
                            if (current) {
                                showMusicItemOptionsPanel({
                                    item: current,
                                    source: { kind: 'generic' },
                                });
                            }
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={t('common.more')}
                    >
                        <SpotifyIcon
                            name="ellipsis"
                            size={24}
                            color={sp.text}
                        />
                    </Pressable>
                </View>

                {/* 主封面 */}
                <View
                    style={styles.coverArea}
                    onLayout={e => {
                        const { width: w, height: h } = e.nativeEvent.layout;
                        setCoverBox(prev =>
                            prev.w === w && prev.h === h ? prev : { w, h },
                        );
                    }}
                >
                    <View
                        style={[
                            styles.coverFrame,
                            { width: coverSize, height: coverSize },
                        ]}
                    >
                        {artwork ? (
                            <Image
                                source={{ uri: artwork }}
                                style={styles.coverImage}
                                resizeMode="cover"
                            />
                        ) : (
                            <View style={styles.coverFallback}>
                                <SpotifyIcon
                                    name="list"
                                    size={40}
                                    color={sp.textTertiary}
                                />
                            </View>
                        )}
                    </View>
                </View>

                {/* 歌名 + 歌手 + 收藏 */}
                <View style={styles.titleRow}>
                    <View style={styles.titleCol}>
                        <Text style={styles.title} numberOfLines={1}>
                            {title}
                        </Text>
                        <Text style={styles.artist} numberOfLines={1}>
                            {artist ?? '未知歌手'}
                        </Text>
                    </View>
                    <Pressable
                        onPress={toggleFavorite}
                        style={styles.fab}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isFavorited }}
                        accessibilityLabel={
                            isFavorited ? '取消收藏' : '收藏这首歌'
                        }
                    >
                        <SpotifyIcon
                            name={isFavorited ? 'check-circle' : 'plus-circle'}
                            size={FAB_SIZE}
                            color={isFavorited ? sp.green : sp.text}
                            strokeWidth={1.6}
                        />
                    </Pressable>
                </View>

                <ProgressRow />

                {/* 五键传输：随机 / 上一首 / 播放 / 下一首 / 循环 */}
                <View style={styles.controls}>
                    <Pressable
                        onPress={() => {
                            player
                                .setRepeatMode(
                                    isShuffle
                                        ? RepeatMode.Queue
                                        : RepeatMode.Shuffle,
                                )
                                .catch(() => {});
                        }}
                        style={styles.sideBtn}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isShuffle }}
                        accessibilityLabel="随机播放"
                    >
                        <SpotifyIcon
                            name="shuffle"
                            size={22}
                            color={isShuffle ? sp.green : sp.textSecondary}
                        />
                        {isShuffle ? <View style={styles.activeDot} /> : null}
                    </Pressable>

                    <Pressable
                        onPress={() => player.skipToPrevious().catch(() => {})}
                        style={styles.sideBtn}
                        accessibilityRole="button"
                        accessibilityLabel={t('musicDetail.a11y.previous')}
                    >
                        <SpotifyIcon
                            name="skip-back"
                            size={30}
                            color={sp.text}
                        />
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            if (inPlayback) {
                                player.pause().catch(() => {});
                            } else {
                                player.play().catch(() => {});
                            }
                        }}
                        style={styles.playBtn}
                        accessibilityRole="button"
                        accessibilityLabel={
                            inPlayback
                                ? t('musicDetail.a11y.pause')
                                : t('musicDetail.a11y.play')
                        }
                    >
                        <SpotifyIcon
                            name={inPlayback ? 'pause' : 'play'}
                            size={28}
                            color="#000000"
                        />
                    </Pressable>

                    <Pressable
                        onPress={() => player.skipToNext().catch(() => {})}
                        style={styles.sideBtn}
                        accessibilityRole="button"
                        accessibilityLabel={t('musicDetail.a11y.next')}
                    >
                        <SpotifyIcon
                            name="skip-forward"
                            size={30}
                            color={sp.text}
                        />
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            player
                                .setRepeatMode(
                                    repeatOn
                                        ? RepeatMode.Queue
                                        : RepeatMode.Single,
                                )
                                .catch(() => {});
                        }}
                        style={styles.sideBtn}
                        accessibilityRole="button"
                        accessibilityState={{ selected: repeatOn }}
                        accessibilityLabel="循环播放"
                    >
                        <SpotifyIcon
                            name={
                                repeatMode === RepeatMode.Single
                                    ? 'repeat-one'
                                    : 'repeat'
                            }
                            size={22}
                            color={repeatOn ? sp.green : sp.textSecondary}
                        />
                        {repeatOn ? <View style={styles.activeDot} /> : null}
                    </Pressable>
                </View>

                {/* 投屏 / 分享 / 队列 */}
                <View style={styles.tools}>
                    <Pressable
                        onPress={() =>
                            showToast('请在系统通知栏切换音频输出设备', {
                                type: 'info',
                            })
                        }
                        style={styles.toolBtn}
                        accessibilityRole="button"
                        accessibilityLabel="播放设备"
                    >
                        <SpotifyIcon
                            name="device"
                            size={21}
                            color={sp.textSecondary}
                        />
                    </Pressable>
                    <Pressable
                        onPress={() => {
                            if (current) {
                                showSharePosterPanel({
                                    title,
                                    artist,
                                    artwork,
                                });
                            }
                        }}
                        style={styles.toolBtn}
                        accessibilityRole="button"
                        accessibilityLabel={t('common.share')}
                    >
                        <SpotifyIcon
                            name="share"
                            size={21}
                            color={sp.textSecondary}
                        />
                    </Pressable>
                    <Pressable
                        onPress={() => showPlayQueuePanel()}
                        style={styles.toolBtn}
                        accessibilityRole="button"
                        accessibilityLabel={t('musicDetail.a11y.queue')}
                    >
                        <SpotifyIcon
                            name="queue"
                            size={21}
                            color={sp.textSecondary}
                        />
                    </Pressable>
                </View>

                <LyricCard onPress={() => setLyricOpen(true)} />
            </View>

            <FullLyricModal
                visible={lyricOpen}
                onClose={() => setLyricOpen(false)}
                title={title}
                artist={artist}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: sp.background,
    },
    content: {
        flex: 1,
        paddingHorizontal: spLayout.gutter,
    },
    topBar: {
        height: 46,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    topIcon: {
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
    },
    topCenter: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 8,
    },
    topKicker: {
        color: sp.textSecondary,
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1.4,
    },
    topTitle: {
        color: sp.text,
        fontSize: 12,
        fontWeight: '600',
        marginTop: 1,
    },
    coverArea: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
    },
    coverFrame: {
        borderRadius: spLayout.coverRadius,
        overflow: 'hidden',
        backgroundColor: '#1f1f1f',
        shadowColor: '#000000',
        shadowOpacity: 0.5,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 14 },
        elevation: 12,
    },
    coverImage: {
        width: '100%',
        height: '100%',
    },
    coverFallback: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 12,
    },
    titleCol: {
        flex: 1,
        minWidth: 0,
    },
    title: {
        color: sp.text,
        fontSize: spType.title,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    artist: {
        color: sp.textSecondary,
        fontSize: spType.body,
        marginTop: 3,
    },
    fab: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
    },
    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 6,
    },
    sideBtn: {
        width: 52,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    activeDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: sp.green,
        marginTop: 3,
    },
    playBtn: {
        width: PLAY_SIZE,
        height: PLAY_SIZE,
        borderRadius: PLAY_SIZE / 2,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    tools: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 44,
        marginTop: 2,
        marginBottom: 10,
    },
    toolBtn: {
        width: 40,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
