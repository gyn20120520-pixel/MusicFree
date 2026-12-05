/**
 * 声音胶囊：首页 / 音乐库顶部的本地听歌时长卡（widget 层：可直接接 core 的统计模块）
 *
 * 交互：
 * - 长按时长数字 → 玻璃底部弹窗，可输入任意小时/分钟（换算成偏移量覆盖展示），
 *   或 +10 小时 / +100 小时 / 重置真实时长
 * - 长按常听榜里的单曲 → 直接改写该曲累计播放次数
 *
 * 数据全部来自 `core/listeningStats`（MMKV），组件只负责展示与编辑。
 */
import { useAtomValue } from 'jotai';
import { useEffect, useState } from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { LiquidGlass } from '@/components/spotify/LiquidGlass';
import { sp, spLayout, spType } from '@/components/spotify/tokens';
import { SpotifyIcon } from '@/components/spotifyIcons';
import {
    listeningStats,
    listeningStatsAtom,
    type TrackStat,
} from '@/core/listeningStats';

function splitDuration(seconds: number): { hours: number; minutes: number } {
    const totalMinutes = Math.floor(seconds / 60);
    return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

/** 底部玻璃弹窗：自带遮罩与返回键处理，不依赖全局 overlay 体系（皮肤层自包含） */
function GlassSheet({
    visible,
    onClose,
    children,
}: {
    visible: boolean;
    onClose: () => void;
    children: React.ReactNode;
}) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.modalRoot}>
                <Pressable style={styles.scrim} onPress={onClose} />
                {/* 不启用真实模糊：Android 的 BlurView 在 Modal 里拿不到背后的窗口内容，
                    开了反而是一块死黑；半透明 + 高光已经够读成玻璃 */}
                <LiquidGlass radius={20} style={styles.sheet}>
                    <View style={styles.sheetHandle} />
                    {children}
                </LiquidGlass>
            </View>
        </Modal>
    );
}

function StatButton({
    label,
    onPress,
    primary,
}: {
    label: string;
    onPress: () => void;
    primary?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.statButton,
                primary && styles.statButtonPrimary,
                pressed && { opacity: 0.75 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <Text
                style={[
                    styles.statButtonText,
                    primary && { color: sp.onGreen },
                ]}
            >
                {label}
            </Text>
        </Pressable>
    );
}

export function ListeningCapsule() {
    const stats = useAtomValue(listeningStatsAtom);
    const [timeSheet, setTimeSheet] = useState(false);
    const [countSheet, setCountSheet] = useState<TrackStat | null>(null);
    const [countInput, setCountInput] = useState('0');

    const { hours, minutes } = splitDuration(stats.displaySeconds);

    const openCountSheet = (track: TrackStat) => {
        setCountInput(String(track.count));
        setCountSheet(track);
    };

    const applyCount = () => {
        if (!countSheet) {
            return;
        }
        const n = Number.parseInt(countInput, 10);
        listeningStats.setTrackCount(
            countSheet.key,
            Number.isFinite(n) ? n : countSheet.count,
        );
        setCountSheet(null);
    };

    return (
        <View style={styles.wrap}>
            <LiquidGlass radius={16} style={styles.card}>
                <View style={styles.head}>
                    <View style={styles.dot} />
                    <Text style={styles.label}>声音胶囊</Text>
                    <Text style={styles.hint}>长按数字可调整</Text>
                </View>

                <Pressable
                    onLongPress={() => setTimeSheet(true)}
                    delayLongPress={350}
                    accessibilityRole="button"
                    accessibilityLabel={`累计听歌 ${hours} 小时 ${minutes} 分，长按调整`}
                >
                    <View style={styles.bigRow}>
                        {hours > 0 ? (
                            <>
                                <Text style={styles.big}>{hours}</Text>
                                <Text style={styles.unit}>小时</Text>
                                <Text style={styles.big}>{minutes}</Text>
                                <Text style={styles.unit}>分</Text>
                            </>
                        ) : (
                            <>
                                <Text style={styles.big}>{minutes}</Text>
                                <Text style={styles.unit}>分钟</Text>
                            </>
                        )}
                    </View>
                </Pressable>
                <Text style={styles.sub}>
                    本地累计 · 真实 {Math.floor(stats.realSeconds / 60)} 分钟
                </Text>

                {stats.topTracks.length > 0 ? (
                    <View style={styles.topList}>
                        <Text style={styles.topTitle}>常听 Top 3</Text>
                        {stats.topTracks.slice(0, 3).map((track, index) => (
                            <Pressable
                                key={track.key}
                                onLongPress={() => openCountSheet(track)}
                                delayLongPress={350}
                                style={styles.topRow}
                                accessibilityRole="button"
                                accessibilityLabel={`第 ${index + 1} 名 ${
                                    track.title
                                }，播放 ${track.count} 次，长按修改次数`}
                            >
                                <Text style={styles.rank}>{index + 1}</Text>
                                <View style={styles.topText}>
                                    <Text
                                        style={styles.topName}
                                        numberOfLines={1}
                                    >
                                        {track.title || '未知曲目'}
                                    </Text>
                                    {track.artist ? (
                                        <Text
                                            style={styles.topArtist}
                                            numberOfLines={1}
                                        >
                                            {track.artist}
                                        </Text>
                                    ) : null}
                                </View>
                                <Text style={styles.count}>
                                    {track.count} 次
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                ) : (
                    <Text style={styles.empty}>
                        还没有记录。播放几首歌，这里会长出你的 Top 3。
                    </Text>
                )}
            </LiquidGlass>

            <ListeningTimeSheet
                visible={timeSheet}
                onClose={() => setTimeSheet(false)}
            />

            <GlassSheet
                visible={countSheet !== null}
                onClose={() => setCountSheet(null)}
            >
                <Text style={styles.sheetTitle}>修改播放次数</Text>
                <Text style={styles.sheetDesc} numberOfLines={2}>
                    {countSheet?.title}
                </Text>
                <View style={styles.inputRow}>
                    <View style={[styles.inputBox, styles.inputBoxFull]}>
                        <TextInput
                            value={countInput}
                            onChangeText={setCountInput}
                            keyboardType="number-pad"
                            maxLength={6}
                            selectTextOnFocus
                            style={styles.input}
                            accessibilityLabel="播放次数"
                        />
                        <Text style={styles.inputUnit}>次</Text>
                    </View>
                </View>
                <View style={styles.actions}>
                    <StatButton
                        label="取消"
                        onPress={() => setCountSheet(null)}
                    />
                    <StatButton label="保存" onPress={applyCount} primary />
                </View>
            </GlassSheet>
        </View>
    );
}

/**
 * 听歌时长编辑面板：首页胶囊卡长按、以及「设置 → Spotify → 听歌时长」共用同一个弹窗。
 * 输入只写"展示覆盖"，真实累计秒数不动，随时能一键还原。
 */
export function ListeningTimeSheet({
    visible,
    onClose,
}: {
    visible: boolean;
    onClose: () => void;
}) {
    const stats = useAtomValue(listeningStatsAtom);
    const { hours, minutes } = splitDuration(stats.displaySeconds);
    const [hoursInput, setHoursInput] = useState(String(hours));
    const [minutesInput, setMinutesInput] = useState(String(minutes));

    // 打开时把当前展示值灌进输入框；输入过程中不被外部统计刷新打断
    useEffect(() => {
        if (!visible) {
            return;
        }
        setHoursInput(String(hours));
        setMinutesInput(String(minutes));
        // 只响应"打开"这一拍
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const apply = () => {
        const h = Number.parseInt(hoursInput, 10);
        const m = Number.parseInt(minutesInput, 10);
        listeningStats.setDisplayed(
            Number.isFinite(h) ? h : 0,
            Number.isFinite(m) ? m : 0,
        );
        onClose();
    };

    return (
        <GlassSheet visible={visible} onClose={onClose}>
            <Text style={styles.sheetTitle}>调整显示时长</Text>
            <Text style={styles.sheetDesc}>
                只覆盖展示，不改真实统计。随时可以重置回来。
            </Text>
            <View style={styles.inputRow}>
                <View style={styles.inputBox}>
                    <TextInput
                        value={hoursInput}
                        onChangeText={setHoursInput}
                        keyboardType="number-pad"
                        maxLength={4}
                        selectTextOnFocus
                        style={styles.input}
                        placeholderTextColor={sp.textTertiary}
                        accessibilityLabel="小时"
                    />
                    <Text style={styles.inputUnit}>小时</Text>
                </View>
                <View style={styles.inputBox}>
                    <TextInput
                        value={minutesInput}
                        onChangeText={setMinutesInput}
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        style={styles.input}
                        placeholderTextColor={sp.textTertiary}
                        accessibilityLabel="分钟"
                    />
                    <Text style={styles.inputUnit}>分钟</Text>
                </View>
            </View>
            <View style={styles.quickRow}>
                <StatButton
                    label="+10 小时"
                    onPress={() => listeningStats.addHours(10)}
                />
                <StatButton
                    label="+100 小时"
                    onPress={() => listeningStats.addHours(100)}
                />
            </View>
            <View style={styles.quickRow}>
                <StatButton
                    label="重置真实时长"
                    onPress={() => {
                        listeningStats.resetOffset();
                        onClose();
                    }}
                />
            </View>
            <View style={styles.actions}>
                <StatButton label="取消" onPress={onClose} />
                <StatButton label="应用" onPress={apply} primary />
            </View>
        </GlassSheet>
    );
}

/** 供页面复用的空状态图标（保持皮肤一致） */
export function CapsuleClockIcon({ size = 16 }: { size?: number }) {
    return <SpotifyIcon name="clock" size={size} color={sp.textSecondary} />;
}

const styles = StyleSheet.create({
    wrap: {
        marginHorizontal: spLayout.gutter,
    },
    card: {
        padding: 16,
    },
    head: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: sp.green,
    },
    label: {
        color: sp.textSecondary,
        fontSize: spType.caption,
        fontWeight: '700',
        letterSpacing: 1.2,
    },
    hint: {
        marginLeft: 'auto',
        color: sp.textTertiary,
        fontSize: spType.micro,
    },
    bigRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        marginTop: 10,
        gap: 4,
    },
    big: {
        color: sp.green,
        fontSize: 44,
        lineHeight: 50,
        fontWeight: '800',
        letterSpacing: -1.5,
    },
    unit: {
        color: sp.green,
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 9,
        marginRight: 4,
    },
    sub: {
        color: sp.textTertiary,
        fontSize: spType.micro,
        marginTop: 2,
    },
    topList: {
        marginTop: 14,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.10)',
        paddingTop: 10,
        gap: 2,
    },
    topTitle: {
        color: sp.textSecondary,
        fontSize: spType.micro,
        fontWeight: '700',
        marginBottom: 6,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 7,
    },
    rank: {
        width: 14,
        color: sp.textTertiary,
        fontSize: spType.caption,
        fontWeight: '700',
    },
    topText: {
        flex: 1,
        minWidth: 0,
    },
    topName: {
        color: sp.text,
        fontSize: spType.body,
        fontWeight: '600',
    },
    topArtist: {
        color: sp.textSecondary,
        fontSize: spType.micro,
        marginTop: 1,
    },
    count: {
        color: sp.textSecondary,
        fontSize: spType.micro,
    },
    empty: {
        color: sp.textTertiary,
        fontSize: spType.caption,
        marginTop: 12,
    },
    modalRoot: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.45)',
    },
    scrim: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    sheet: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 24,
        marginHorizontal: 8,
        marginBottom: 8,
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.25)',
        marginBottom: 14,
    },
    sheetTitle: {
        color: sp.text,
        fontSize: 18,
        fontWeight: '700',
    },
    sheetDesc: {
        color: sp.textSecondary,
        fontSize: spType.caption,
        marginTop: 4,
        marginBottom: 14,
    },
    inputRow: {
        flexDirection: 'row',
        gap: 10,
    },
    inputBoxFull: {
        flex: 1,
    },
    inputBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 8,
        paddingHorizontal: 14,
        height: 52,
        gap: 6,
    },
    input: {
        flex: 1,
        color: sp.text,
        fontSize: 22,
        fontWeight: '700',
        padding: 0,
    },
    inputUnit: {
        color: sp.textSecondary,
        fontSize: spType.caption,
    },
    quickRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 10,
    },
    actions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 18,
    },
    statButton: {
        flex: 1,
        height: 46,
        borderRadius: 23,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.24)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
    },
    statButtonPrimary: {
        backgroundColor: sp.green,
        borderColor: sp.green,
    },
    statButtonText: {
        color: sp.text,
        fontSize: 13,
        fontWeight: '700',
    },
});
