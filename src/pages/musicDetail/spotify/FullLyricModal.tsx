/**
 * 全屏歌词：可滚动、逐行高亮、点行 seek
 *
 * 点行跳转用 `line.time + offset.effective`，与歌词页的定位口径一致
 * （offset 是用户手动调的歌词偏移，不带上就会整体差几秒）。
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sp } from '@/components/spotify/tokens';
import { SpotifyIcon } from '@/components/spotifyIcons';
import { useCurrentLyricLine, useLyric, useLyricOffset } from '@/core/lyric';
import { player } from '@/core/player';

/** 行高：用于把当前行滚到视口中间（固定行高比测量更稳，歌词行不会被折成两行以上） */
const LINE_HEIGHT = 46;

export function FullLyricModal({
    visible,
    onClose,
    title,
    artist,
}: {
    visible: boolean;
    onClose: () => void;
    title: string;
    artist?: string;
}) {
    const lyric = useLyric();
    const active = useCurrentLyricLine();
    const offset = useLyricOffset();
    const insets = useSafeAreaInsets();
    const scrollRef = useRef<ScrollViewInstance>(null);
    const [viewport, setViewport] = useState(0);

    useEffect(() => {
        if (!visible || !lyric.timed) {
            return;
        }
        const y = Math.max(0, active.index * LINE_HEIGHT - viewport / 2);
        scrollRef.current?.scrollTo({ y, animated: true });
    }, [active.index, lyric.timed, viewport, visible]);

    return (
        <Modal
            visible={visible}
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.root}>
                <LinearGradient
                    colors={['#1f1f1f', sp.background]}
                    style={StyleSheet.absoluteFill}
                />
                <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
                    <Pressable
                        onPress={onClose}
                        style={styles.iconBtn}
                        accessibilityRole="button"
                        accessibilityLabel="收起歌词"
                    >
                        <SpotifyIcon
                            name="chevron-down"
                            size={26}
                            color={sp.text}
                        />
                    </Pressable>
                    <View style={styles.topText}>
                        <Text style={styles.kicker}>歌词</Text>
                        <Text style={styles.title} numberOfLines={1}>
                            {title}
                            {artist ? ` · ${artist}` : ''}
                        </Text>
                    </View>
                    <View style={styles.iconBtn} />
                </View>

                {lyric.lines.length === 0 ? (
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>这首歌还没有歌词</Text>
                    </View>
                ) : (
                    <ScrollView
                        ref={scrollRef}
                        onLayout={e => setViewport(e.nativeEvent.layout.height)}
                        contentContainerStyle={[
                            styles.list,
                            { paddingVertical: viewport / 2 },
                        ]}
                        showsVerticalScrollIndicator={false}
                    >
                        {lyric.lines.map((line, i) => {
                            const isActive = lyric.timed && i === active.index;
                            return (
                                <Pressable
                                    key={`${i}-${line.time}`}
                                    onPress={() => {
                                        if (lyric.timed) {
                                            player
                                                .seekTo(
                                                    line.time +
                                                        offset.effective,
                                                )
                                                .catch(() => {});
                                        }
                                    }}
                                    style={styles.lineHit}
                                >
                                    <Text
                                        style={[
                                            styles.line,
                                            isActive && styles.lineActive,
                                        ]}
                                        numberOfLines={2}
                                    >
                                        {line.text || ' '}
                                    </Text>
                                    {line.translation ? (
                                        <Text
                                            style={[
                                                styles.trans,
                                                isActive && styles.transActive,
                                            ]}
                                            numberOfLines={1}
                                        >
                                            {line.translation}
                                        </Text>
                                    ) : null}
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: sp.background,
    },
    top: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingBottom: 6,
    },
    iconBtn: {
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
    },
    topText: {
        flex: 1,
        alignItems: 'center',
    },
    kicker: {
        color: sp.textSecondary,
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1.4,
    },
    title: {
        color: sp.text,
        fontSize: 12,
        fontWeight: '600',
        marginTop: 1,
    },
    empty: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        color: sp.textSecondary,
        fontSize: 14,
    },
    list: {
        paddingHorizontal: 24,
    },
    lineHit: {
        height: LINE_HEIGHT,
        justifyContent: 'center',
    },
    line: {
        color: 'rgba(255,255,255,0.42)',
        fontSize: 20,
        fontWeight: '700',
        lineHeight: 26,
    },
    lineActive: {
        color: '#ffffff',
    },
    trans: {
        color: 'rgba(255,255,255,0.28)',
        fontSize: 12,
        marginTop: 2,
    },
    transActive: {
        color: 'rgba(255,255,255,0.62)',
    },
});
