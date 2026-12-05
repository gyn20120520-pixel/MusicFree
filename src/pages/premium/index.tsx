/**
 * Premium 介绍页（仿 Spotify 的升级页）
 *
 * 全部是本地展示：点"开始试用"只往 MMKV 写一个档位和到期日，不发起任何支付。
 * 真正的到期日可以在「设置 → Spotify → 会员状态」里直接改。
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useAtomValue } from 'jotai';
import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { showToast } from '@/components/overlay';
import { LiquidGlass } from '@/components/spotify/LiquidGlass';
import { sp, spLayout, spType } from '@/components/spotify/tokens';
import { SpotifyIcon } from '@/components/spotifyIcons';
import {
    formatExpiry,
    membership,
    membershipAtom,
    PLAN_LABELS,
    isPremiumActive,
    type PlanId,
} from '@/core/membership';
import { useBackAction } from '@/hooks/useBackAction';

interface PlanOption {
    id: PlanId;
    monthly: string;
    name: string;
    note: string;
}

const PLANS: PlanOption[] = [
    { id: 'premium', monthly: '¥15', name: 'Premium', note: '1 个账号' },
    { id: 'duo', monthly: '¥20', name: 'Duo', note: '2 个账号' },
    { id: 'family', monthly: '¥25', name: 'Family', note: '最多 6 个账号' },
];

const PERKS = [
    '没有广告打断',
    '离线下载到本地',
    '极高音质 320kbps',
    '任意跳播、不限制次数',
];

export default function PremiumScreen() {
    const back = useBackAction();
    const insets = useSafeAreaInsets();
    const state = useAtomValue(membershipAtom);
    const active = isPremiumActive(state);
    const [selected, setSelected] = useState<PlanId>(
        state.plan === 'free' ? 'premium' : state.plan,
    );

    const startTrial = () => {
        membership.activate(selected, 1);
        showToast('已开通 1 个月试用（本地演示，不扣费）');
    };

    return (
        <Screen edges={['bottom']}>
            <StatusBar barStyle="light-content" />
            <AppBar title="Premium" leading={back} />

            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingBottom: insets.bottom + 32 },
                ]}
                showsVerticalScrollIndicator={false}
            >
                <LinearGradient
                    colors={['#1ED760', '#0F4B2C', sp.background]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.9, y: 1 }}
                    style={styles.hero}
                >
                    <Text style={styles.heroKicker}>SPOTIFY PREMIUM</Text>
                    <Text style={styles.heroTitle}>
                        听你想听的{'\n'}不被广告打断
                    </Text>
                    <Text style={styles.heroSub}>
                        随时跳播、离线下载、极高音质。
                    </Text>
                </LinearGradient>

                {active ? (
                    <LiquidGlass radius={16} style={styles.statusCard}>
                        <View style={styles.statusRow}>
                            <View style={styles.badge}>
                                <SpotifyIcon
                                    name="check"
                                    size={14}
                                    color={sp.onGreen}
                                />
                            </View>
                            <View style={styles.statusText}>
                                <Text style={styles.statusTitle}>
                                    你正在使用 {PLAN_LABELS[state.plan]}
                                </Text>
                                <Text style={styles.statusSub}>
                                    {state.expiresAt === null
                                        ? '无到期日'
                                        : `有效期至 ${formatExpiry(
                                              state.expiresAt,
                                          )}`}
                                    {state.autoRenew ? ' · 到期自动续订' : ''}
                                </Text>
                            </View>
                        </View>
                    </LiquidGlass>
                ) : null}

                <Text style={styles.sectionTitle}>Premium 包含</Text>
                <View style={styles.perks}>
                    {PERKS.map(perk => (
                        <View key={perk} style={styles.perkRow}>
                            <View style={styles.perkDot} />
                            <Text style={styles.perkText}>{perk}</Text>
                        </View>
                    ))}
                </View>

                <Text style={styles.sectionTitle}>选择方案</Text>
                <View style={styles.plans}>
                    {PLANS.map(plan => {
                        const on = selected === plan.id;
                        return (
                            <Pressable
                                key={plan.id}
                                onPress={() => setSelected(plan.id)}
                                style={[styles.plan, on && styles.planOn]}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: on }}
                            >
                                <View style={styles.planHead}>
                                    <Text style={styles.planName}>
                                        {plan.name}
                                    </Text>
                                    {on ? (
                                        <SpotifyIcon
                                            name="check"
                                            size={16}
                                            color={sp.green}
                                        />
                                    ) : null}
                                </View>
                                <Text style={styles.planPrice}>
                                    {plan.monthly}
                                </Text>
                                <Text style={styles.planNote}>
                                    每月 · {plan.note}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                <Pressable
                    onPress={startTrial}
                    style={({ pressed }) => [
                        styles.cta,
                        pressed && { backgroundColor: sp.greenPressed },
                    ]}
                    accessibilityRole="button"
                >
                    <Text style={styles.ctaText}>
                        {active ? '切换到此方案' : '免费试用 1 个月'}
                    </Text>
                </Pressable>
                <Text style={styles.finePrint}>
                    本地演示开关，不会产生任何真实扣费。到期日可在设置里直接改。
                </Text>
            </ScrollView>
        </Screen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: 32,
        gap: 18,
    },
    hero: {
        marginHorizontal: spLayout.gutter,
        borderRadius: 16,
        padding: 20,
        gap: 8,
        minHeight: 168,
        justifyContent: 'flex-end',
    },
    heroKicker: {
        color: 'rgba(0,0,0,0.62)',
        fontSize: spType.micro,
        fontWeight: '700',
        letterSpacing: 1.4,
    },
    heroTitle: {
        color: '#000000',
        fontSize: 27,
        fontWeight: '800',
        lineHeight: 34,
        letterSpacing: -0.6,
    },
    heroSub: {
        color: 'rgba(0,0,0,0.62)',
        fontSize: spType.body,
        fontWeight: '600',
    },
    statusCard: {
        marginHorizontal: spLayout.gutter,
        padding: 14,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    badge: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: sp.green,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusText: {
        flex: 1,
        gap: 2,
    },
    statusTitle: {
        color: sp.text,
        fontSize: spType.cardTitle,
        fontWeight: '700',
    },
    statusSub: {
        color: sp.textSecondary,
        fontSize: spType.caption,
    },
    sectionTitle: {
        marginTop: 6,
        marginHorizontal: spLayout.gutter,
        color: sp.text,
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    perks: {
        marginHorizontal: spLayout.gutter,
        gap: 12,
    },
    perkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    perkDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: sp.green,
    },
    perkText: {
        color: sp.textSecondary,
        fontSize: spType.body,
    },
    plans: {
        marginHorizontal: spLayout.gutter,
        flexDirection: 'row',
        gap: 10,
    },
    plan: {
        flex: 1,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: sp.border,
        backgroundColor: sp.surface,
        paddingVertical: 14,
        paddingHorizontal: 12,
        gap: 4,
    },
    planOn: {
        borderColor: sp.green,
        backgroundColor: 'rgba(30,215,96,0.10)',
    },
    planHead: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    planName: {
        color: sp.text,
        fontSize: spType.body,
        fontWeight: '700',
    },
    planPrice: {
        color: sp.text,
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    planNote: {
        color: sp.textTertiary,
        fontSize: spType.micro,
    },
    cta: {
        marginHorizontal: spLayout.gutter,
        marginTop: 8,
        height: 50,
        borderRadius: 25,
        backgroundColor: sp.green,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaText: {
        color: sp.onGreen,
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: 0.2,
    },
    finePrint: {
        marginHorizontal: spLayout.gutter + 8,
        color: sp.textTertiary,
        fontSize: spType.micro,
        lineHeight: 16,
        textAlign: 'center',
    },
});
