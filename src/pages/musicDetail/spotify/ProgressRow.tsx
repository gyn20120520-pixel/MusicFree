/**
 * 播放页进度：3px 细白轨 + 两端时间
 *
 * seek 逻辑与改造前同一套：松手先落乐观值，真实 position 追上后回正；
 * seek 失败回滚，条不会卡在目标位置。
 */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { sp } from '@/components/spotify/tokens';
import { SeekBar } from '@/components/ui/SeekBar';
import { player, useProgress } from '@/core/player';
import { useT } from '@/i18n';
import { formatDuration } from '@/utils/time';

export function ProgressRow() {
    const { position, duration, buffered } = useProgress();
    const t = useT();
    const [optimistic, setOptimistic] = useState<number | null>(null);
    const [preview, setPreview] = useState<number | null>(null);

    useEffect(() => {
        if (optimistic != null && Math.abs(position - optimistic) < 1) {
            setOptimistic(null);
        }
    }, [position, optimistic]);

    const value = optimistic ?? position;

    return (
        <View style={styles.wrap}>
            <SeekBar
                value={value}
                max={duration}
                buffered={buffered}
                trackHeight={3}
                trackColor="rgba(255,255,255,0.24)"
                fillColor="#ffffff"
                bufferedColor="rgba(255,255,255,0.34)"
                thumbColor="#ffffff"
                thumb="active"
                accessibilityLabel={t('musicDetail.a11y.progress')}
                onSeekChange={setPreview}
                onSeekEnd={v => {
                    setOptimistic(v);
                    setPreview(null);
                    player.seekTo(v).catch(() => setOptimistic(null));
                }}
                onSeekCancel={() => setPreview(null)}
            />
            <View style={styles.times} pointerEvents="none">
                <Text style={styles.time}>
                    {formatDuration(preview ?? value)}
                </Text>
                <Text style={styles.time}>{formatDuration(duration)}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        marginTop: 14,
    },
    times: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 6,
    },
    time: {
        color: sp.textSecondary,
        fontSize: 10,
        fontVariant: ['tabular-nums'],
    },
});
