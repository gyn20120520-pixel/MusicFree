/**
 * 设置里的 Spotify 分区
 *
 * 三行：
 * - 会员中心：进 Premium 介绍页（那里有档位和价格）
 * - 会员状态：打开底部弹窗，直接改档位与到期日（皮肤演示用，纯本地）
 * - 听歌时长：复用首页胶囊卡同一个编辑面板，改展示值
 */
import { useNavigation } from '@react-navigation/native';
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
import { sp, spType } from '@/components/spotify/tokens';
import { Section } from '@/components/ui/Section';
import { listeningStatsAtom } from '@/core/listeningStats';
import {
    formatExpiry,
    isPremiumActive,
    membership,
    membershipAtom,
    PLAN_LABELS,
    type PlanId,
} from '@/core/membership';
import { useT } from '@/i18n';
import { ListeningTimeSheet } from '@/widgets/ListeningCapsule';

import { ActionRow } from './SettingRows';

const PLAN_CHOICES: PlanId[] = ['free', 'premium', 'duo', 'family', 'student'];

function pad2(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

function toDateInput(expiresAt: number | null): string {
    if (expiresAt === null) {
        return '';
    }
    const d = new Date(expiresAt);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function splitDuration(seconds: number): { hours: number; minutes: number } {
    const totalMinutes = Math.floor(seconds / 60);
    return {
        hours: Math.floor(totalMinutes / 60),
        minutes: totalMinutes % 60,
    };
}

/** 会员状态编辑弹窗：玻璃底，直接改档位和到期日 */
function MemberSheet({
    visible,
    onClose,
}: {
    visible: boolean;
    onClose: () => void;
}) {
    const state = useAtomValue(membershipAtom);
    const [plan, setPlan] = useState<PlanId>(state.plan);
    const [dateInput, setDateInput] = useState(toDateInput(state.expiresAt));

    useEffect(() => {
        if (!visible) {
            return;
        }
        setPlan(state.plan);
        setDateInput(toDateInput(state.expiresAt));
        // 只响应"打开"这一拍
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const apply = () => {
        const text = dateInput.trim();
        if (text === '') {
            membership.activate(plan, null);
        } else {
            const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
            if (m) {
                const ts = new Date(
                    Number(m[1]),
                    Number(m[2]) - 1,
                    Number(m[3]),
                    23,
                    59,
                    59,
                ).getTime();
                if (plan !== 'free') {
                    membership.activate(plan, null);
                }
                membership.setExpiry(Number.isFinite(ts) ? ts : null);
            }
        }
        if (plan === 'free') {
            membership.reset();
        }
        onClose();
    };

    const bump = (months: number) => {
        const base = Date.now();
        const d = new Date(base);
        d.setMonth(d.getMonth() + months);
        setDateInput(toDateInput(d.getTime()));
        if (plan === 'free') {
            setPlan('premium');
        }
    };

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
                <LiquidGlass radius={20} style={styles.sheet}>
                    <View style={styles.handle} />
                    <Text style={styles.sheetTitle}>会员状态</Text>
                    <Text style={styles.sheetDesc}>
                        纯本地标记，不产生任何真实订阅。
                    </Text>

                    <View style={styles.chips}>
                        {PLAN_CHOICES.map(id => {
                            const on = plan === id;
                            return (
                                <Pressable
                                    key={id}
                                    onPress={() => setPlan(id)}
                                    style={[styles.chip, on && styles.chipOn]}
                                >
                                    <Text
                                        style={[
                                            styles.chipText,
                                            on && styles.chipTextOn,
                                        ]}
                                    >
                                        {PLAN_LABELS[id]}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    <Text style={styles.fieldLabel}>到期日</Text>
                    <View style={styles.inputBox}>
                        <TextInput
                            value={dateInput}
                            onChangeText={setDateInput}
                            placeholder="YYYY-MM-DD（留空 = 永久）"
                            placeholderTextColor={sp.textTertiary}
                            autoCapitalize="none"
                            autoCorrect={false}
                            style={styles.input}
                        />
                    </View>
                    <View style={styles.quick}>
                        <Pressable
                            style={styles.quickBtn}
                            onPress={() => bump(1)}
                        >
                            <Text style={styles.quickText}>+1 月</Text>
                        </Pressable>
                        <Pressable
                            style={styles.quickBtn}
                            onPress={() => bump(12)}
                        >
                            <Text style={styles.quickText}>+1 年</Text>
                        </Pressable>
                        <Pressable
                            style={styles.quickBtn}
                            onPress={() => {
                                setDateInput('');
                                if (plan === 'free') {
                                    setPlan('premium');
                                }
                            }}
                        >
                            <Text style={styles.quickText}>永久</Text>
                        </Pressable>
                    </View>

                    <View style={styles.actions}>
                        <Pressable
                            style={[styles.action, styles.actionGhost]}
                            onPress={() => {
                                membership.reset();
                                onClose();
                            }}
                        >
                            <Text style={styles.actionGhostText}>
                                重置为免费
                            </Text>
                        </Pressable>
                        <Pressable
                            style={[styles.action, styles.actionPrimary]}
                            onPress={apply}
                        >
                            <Text style={styles.actionPrimaryText}>应用</Text>
                        </Pressable>
                    </View>
                </LiquidGlass>
            </View>
        </Modal>
    );
}

export function SpotifySection() {
    const t = useT();
    const navigation = useNavigation();
    const state = useAtomValue(membershipAtom);
    const stats = useAtomValue(listeningStatsAtom);
    const [memberSheet, setMemberSheet] = useState(false);
    const [timeSheet, setTimeSheet] = useState(false);

    const active = isPremiumActive(state);
    const { hours, minutes } = splitDuration(stats.displaySeconds);

    const memberSummary = active
        ? `${PLAN_LABELS[state.plan]} · ${formatExpiry(state.expiresAt)}`
        : '免费版';

    return (
        <Section title={t('settings.spotify.section')}>
            <ActionRow
                label={t('settings.spotify.memberCenter')}
                description="查看档位与权益"
                value={memberSummary}
                onPress={() => navigation.navigate('Premium')}
            />
            <ActionRow
                label={t('settings.spotify.memberState')}
                description="长按式隐藏入口：直接改到期日"
                value={memberSummary}
                onPress={() => setMemberSheet(true)}
            />
            <ActionRow
                label={t('settings.spotify.listeningTime')}
                description="累计听歌时长，可改展示值"
                value={`${hours} 小时 ${minutes} 分`}
                onPress={() => setTimeSheet(true)}
            />
            <MemberSheet
                visible={memberSheet}
                onClose={() => setMemberSheet(false)}
            />
            <ListeningTimeSheet
                visible={timeSheet}
                onClose={() => setTimeSheet(false)}
            />
        </Section>
    );
}

const styles = StyleSheet.create({
    modalRoot: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    scrim: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.55)',
    },
    sheet: {
        marginHorizontal: 12,
        marginBottom: 24,
        paddingHorizontal: 18,
        paddingTop: 10,
        paddingBottom: 18,
        gap: 10,
    },
    handle: {
        alignSelf: 'center',
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.22)',
        marginBottom: 4,
    },
    sheetTitle: {
        color: sp.text,
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    sheetDesc: {
        color: sp.textSecondary,
        fontSize: spType.caption,
        marginTop: -4,
    },
    chips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 4,
    },
    chip: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.10)',
    },
    chipOn: {
        backgroundColor: sp.green,
    },
    chipText: {
        color: sp.text,
        fontSize: spType.caption,
        fontWeight: '600',
    },
    chipTextOn: {
        color: sp.onGreen,
        fontWeight: '800',
    },
    fieldLabel: {
        color: sp.textSecondary,
        fontSize: spType.micro,
        marginTop: 6,
    },
    inputBox: {
        borderRadius: 10,
        backgroundColor: sp.surfaceElevated,
        paddingHorizontal: 12,
        height: 46,
        justifyContent: 'center',
    },
    input: {
        color: sp.text,
        fontSize: spType.cardTitle,
        padding: 0,
    },
    quick: {
        flexDirection: 'row',
        gap: 8,
    },
    quickBtn: {
        flex: 1,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.10)',
    },
    quickText: {
        color: sp.text,
        fontSize: spType.caption,
        fontWeight: '600',
    },
    actions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 6,
    },
    action: {
        flex: 1,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionGhost: {
        backgroundColor: 'rgba(255,255,255,0.10)',
    },
    actionGhostText: {
        color: sp.text,
        fontSize: spType.body,
        fontWeight: '600',
    },
    actionPrimary: {
        backgroundColor: sp.green,
    },
    actionPrimaryText: {
        color: sp.onGreen,
        fontSize: spType.body,
        fontWeight: '800',
    },
});
