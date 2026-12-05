/**
 * 底部玻璃歌词卡：上一行 / 当前行 / 下一行，点开全屏
 *
 * 数据来自 core/lyric（与歌词页同一份），只读不改；无时间轴时退化成静态首两行。
 */
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LiquidGlass } from '@/components/spotify/LiquidGlass';
import { sp } from '@/components/spotify/tokens';
import { SpotifyIcon } from '@/components/spotifyIcons';
import { useCurrentLyricLine, useLyric } from '@/core/lyric';

export function LyricCard({ onPress }: { onPress: () => void }) {
    const lyric = useLyric();
    const active = useCurrentLyricLine();
    const lines = lyric.lines;
    const index = Math.max(0, active.index);

    const preview = useMemo(() => {
        if (lines.length === 0) {
            return { above: '', current: '', below: '' };
        }
        if (!lyric.timed) {
            return {
                above: '',
                current: lines[0]?.text ?? '',
                below: lines[1]?.text ?? '',
            };
        }
        return {
            above: lines[index - 1]?.text ?? '',
            current: lines[index]?.text ?? '',
            below: lines[index + 1]?.text ?? '',
        };
    }, [index, lines, lyric.timed]);

    return (
        <Pressable onPress={onPress} style={styles.press}>
            <LiquidGlass radius={14} style={styles.card}>
                <View style={styles.head}>
                    <SpotifyIcon
                        name="mic"
                        size={13}
                        color={sp.textSecondary}
                    />
                    <Text style={styles.label}>歌词</Text>
                    <SpotifyIcon
                        name="chevron-down"
                        size={13}
                        color={sp.textTertiary}
                    />
                </View>
                {preview.above ? (
                    <Text style={styles.above} numberOfLines={1}>
                        {preview.above}
                    </Text>
                ) : null}
                <Text style={styles.now} numberOfLines={1}>
                    {preview.current || '暂无歌词'}
                </Text>
                {preview.below ? (
                    <Text style={styles.below} numberOfLines={1}>
                        {preview.below}
                    </Text>
                ) : null}
            </LiquidGlass>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    press: {
        marginBottom: 4,
    },
    card: {
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    head: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 6,
    },
    label: {
        flex: 1,
        color: sp.textSecondary,
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1.2,
    },
    above: {
        color: sp.textTertiary,
        fontSize: 13,
        height: 19,
    },
    now: {
        color: sp.text,
        fontSize: 16,
        fontWeight: '700',
        height: 23,
    },
    below: {
        color: sp.textTertiary,
        fontSize: 13,
        height: 19,
        marginTop: 1,
    },
});
