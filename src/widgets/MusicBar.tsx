/**
 * 迷你播放条（Spotify 皮肤）：悬浮玻璃外壳 + 底边 2px 纯白进度线
 *
 * 行为与改造前完全一致：主区点按进详情、横滑切歌、右侧播放 / 队列；
 * 只是外壳换成液态玻璃、图标换成 Spotify 线条图标、进度线从顶边移到底边。
 * 底栏存在时（首页）传 `bottomInset={false}`，避免和安全区叠出双份留白。
 */
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect } from 'react';
import {
    Pressable,
    StyleSheet,
    Text,
    View,
    type LayoutChangeEvent,
} from 'react-native';
import {
    GestureDetector,
    useExclusiveGestures,
    usePanGesture,
    useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { LiquidGlass } from '@/components/spotify/LiquidGlass';
import { sp, spLayout } from '@/components/spotify/tokens';
import { SpotifyIcon } from '@/components/spotifyIcons';
import { MediaCover } from '@/components/ui/MediaCover';
import {
    PlaybackState,
    player,
    useCanSkipInQueue,
    useCurrentMusic,
    usePlaybackState,
    useProgress,
} from '@/core/player';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';

import { showPlayQueuePanel } from './overlays/PlayQueuePanel';

const COVER = 44;
const PROGRESS_HEIGHT = 2;
const ACTIVATE_X = 12;
const FAIL_Y = 8;
const TRIGGER_VELOCITY = 650;
const TRIGGER_MAX_DIST = 80;

/** 底边细进度：独立订阅 useProgress，500ms tick 只重渲这一条 */
function MusicBarProgress() {
    const progress = useProgress();
    const fraction =
        progress.duration > 0
            ? Math.min(1, Math.max(0, progress.position / progress.duration))
            : 0;
    return (
        <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${fraction * 100}%` }]} />
        </View>
    );
}

function BarIconButton({
    name,
    onPress,
    label,
}: {
    name: 'play' | 'pause' | 'queue';
    onPress: () => void;
    label: string;
}) {
    return (
        <Pressable
            onPress={onPress}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={styles.iconBtn}
        >
            <SpotifyIcon
                name={name}
                size={name === 'queue' ? 22 : 26}
                color={sp.text}
            />
        </Pressable>
    );
}

export function MusicBar({
    bottomInset = true,
}: {
    /** 是否让出底部安全区；首页有底栏时传 false */
    bottomInset?: boolean;
} = {}) {
    const t = useT();
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const current = useCurrentMusic();
    const state = usePlaybackState();
    const canSkip = useCanSkipInQueue();

    const translateX = useSharedValue(0);
    const mainWidth = useSharedValue(0);
    const canSkipShared = useSharedValue(canSkip);
    useEffect(() => {
        canSkipShared.value = canSkip;
    }, [canSkip, canSkipShared]);

    const openDetail = useCallback(
        () => navigation.navigate('MusicDetail'),
        [navigation],
    );
    const skipNext = useCallback(() => {
        player.skipToNext().catch(() => {});
    }, []);
    const skipPrev = useCallback(() => {
        player.skipToPrevious().catch(() => {});
    }, []);
    const openQueue = useCallback(() => {
        showPlayQueuePanel();
    }, []);

    const pan = usePanGesture({
        activeOffsetX: [-ACTIVATE_X, ACTIVATE_X],
        failOffsetY: [-FAIL_Y, FAIL_Y],
        onUpdate: e => {
            'worklet';
            translateX.value = canSkipShared.value
                ? e.translationX
                : e.translationX * 0.15;
        },
        onDeactivate: e => {
            'worklet';
            if (e.canceled || !canSkipShared.value) {
                return;
            }
            const w = mainWidth.value || 1;
            const farEnough =
                Math.abs(e.translationX) >=
                Math.min(0.25 * w, TRIGGER_MAX_DIST);
            const fastEnough = Math.abs(e.velocityX) >= TRIGGER_VELOCITY;
            const horizontal =
                Math.abs(e.velocityX) >= 1.5 * Math.abs(e.velocityY);
            if ((farEnough || fastEnough) && horizontal) {
                if (e.translationX < 0) {
                    scheduleOnRN(skipNext);
                } else {
                    scheduleOnRN(skipPrev);
                }
            }
        },
        onFinalize: () => {
            'worklet';
            translateX.value = withSpring(0, {
                damping: 30,
                stiffness: 220,
                overshootClamping: true,
            });
        },
    });
    const tap = useTapGesture({
        maxDistance: 8,
        onActivate: () => {
            'worklet';
            scheduleOnRN(openDetail);
        },
    });
    const gesture = useExclusiveGestures(pan, tap);

    const mainAnimated = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.value }],
    }));

    if (!current) {
        return null;
    }

    const inPlayback =
        state === PlaybackState.Playing ||
        state === PlaybackState.Buffering ||
        state === PlaybackState.Loading;
    const isBuffering =
        state === PlaybackState.Buffering || state === PlaybackState.Loading;
    const title = firstNonBlank(current.title) ?? t('media.unknownTitle');
    const subtitle = [
        firstNonBlank(current.artist),
        firstNonBlank(current.album),
    ]
        .filter(Boolean)
        .join(' · ');
    const mainLabel = isBuffering
        ? t('musicBar.a11y.buffering', { title })
        : state === PlaybackState.Playing
        ? t('musicBar.a11y.playing', { title })
        : state === PlaybackState.Paused
        ? t('musicBar.a11y.paused', { title })
        : t('musicBar.a11y.current', { title });

    return (
        <View
            style={[
                styles.outer,
                { paddingBottom: bottomInset ? insets.bottom + 4 : 4 },
            ]}
        >
            <LiquidGlass radius={12} style={styles.glass}>
                <View style={styles.row}>
                    <GestureDetector gesture={gesture}>
                        <Animated.View
                            style={[styles.main, mainAnimated]}
                            onLayout={(e: LayoutChangeEvent) => {
                                mainWidth.value = e.nativeEvent.layout.width;
                            }}
                            accessible
                            accessibilityRole="button"
                            accessibilityLabel={mainLabel}
                            accessibilityActions={[
                                {
                                    name: 'activate',
                                    label: t('musicBar.a11y.openPlayer'),
                                },
                                ...(canSkip
                                    ? [
                                          {
                                              name: 'previous',
                                              label: t(
                                                  'musicBar.a11y.previous',
                                              ),
                                          },
                                          {
                                              name: 'next',
                                              label: t('musicBar.a11y.next'),
                                          },
                                      ]
                                    : []),
                            ]}
                            onAccessibilityAction={e => {
                                const action = e.nativeEvent.actionName;
                                if (action === 'next') {
                                    skipNext();
                                } else if (action === 'previous') {
                                    skipPrev();
                                } else {
                                    openDetail();
                                }
                            }}
                        >
                            <MediaCover
                                source={current.artwork}
                                fallbackIcon="disc-3"
                                size={COVER}
                                radius={4}
                            />
                            <View style={styles.textCol}>
                                <Text style={styles.title} numberOfLines={1}>
                                    {title}
                                </Text>
                                {subtitle ? (
                                    <Text
                                        style={styles.subtitle}
                                        numberOfLines={1}
                                    >
                                        {subtitle}
                                    </Text>
                                ) : null}
                            </View>
                        </Animated.View>
                    </GestureDetector>

                    <BarIconButton
                        name={inPlayback ? 'pause' : 'play'}
                        label={
                            inPlayback
                                ? t('musicBar.a11y.pause')
                                : t('common.play')
                        }
                        onPress={() => {
                            if (inPlayback) {
                                player.pause().catch(() => {});
                            } else {
                                player.play().catch(() => {});
                            }
                        }}
                    />
                    <BarIconButton
                        name="queue"
                        label={t('musicBar.a11y.queue')}
                        onPress={openQueue}
                    />
                </View>
                <MusicBarProgress />
            </LiquidGlass>
        </View>
    );
}

const styles = StyleSheet.create({
    outer: {
        paddingHorizontal: 8,
    },
    glass: {
        overflow: 'hidden',
    },
    row: {
        height: spLayout.miniPlayerHeight,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 8,
        paddingRight: 2,
        gap: 2,
    },
    main: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        gap: 10,
        minWidth: 0,
    },
    textCol: {
        flex: 1,
        minWidth: 0,
    },
    title: {
        color: sp.text,
        fontSize: 13,
        fontWeight: '700',
    },
    subtitle: {
        color: sp.textSecondary,
        fontSize: 11,
        marginTop: 2,
    },
    iconBtn: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    track: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: PROGRESS_HEIGHT,
        backgroundColor: 'rgba(255,255,255,0.28)',
    },
    trackFill: {
        height: '100%',
        backgroundColor: '#ffffff',
    },
});
