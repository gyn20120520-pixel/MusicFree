/**
 * Premium 页（按 Spotify 真机截图复刻）
 *
 * 结构自上而下：铺底拼贴图 → Spotify 圆标 + "Premium" → 超大粗标题 →
 * 纯白胶囊按钮 → 灰色条款 → 深灰权益卡 → 右下角白色圆形关闭键。
 *
 * 所有"订阅"动作都只写本地标记，不联网、不扣费。
 */
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAtomValue } from 'jotai';
import {
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/components/layout/Screen';
import { showToast } from '@/components/overlay';
import { SpotifyBottomNav } from '@/components/spotify/BottomNav';
import { sp, spType } from '@/components/spotify/tokens';
import { SpotifyIcon, type SpotifyIconName } from '@/components/spotifyIcons';
import {
    formatExpiry,
    isPremiumActive,
    membership,
    membershipAtom,
    PLAN_LABELS,
} from '@/core/membership';

const PERKS: { icon: SpotifyIconName; title: string; desc: string }[] = [
    { icon: 'list', title: '无广告畅听音乐', desc: '歌曲之间不再插入广告' },
    {
        icon: 'device',
        title: '下载以离线收听',
        desc: '没有网络也能播放已缓存的歌',
    },
    { icon: 'queue', title: '任意跳播', desc: '想听哪首就点哪首，不限次数' },
    { icon: 'mic', title: '极高音质', desc: '最高 320kbps 的流媒体音质' },
];

export default function PremiumScreen() {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const state = useAtomValue(membershipAtom);
    const active = isPremiumActive(state);

    const onSubscribe = () => {
        if (active) {
            navigation.goBack();
            return;
        }
        membership.activate('premium', 1);
        showToast('已开通 1 个月试用（本地演示，不扣费）');
    };

    return (
        <Screen edges={[]}>
            <StatusBar barStyle="light-content" />
            <ScrollView
                style={styles.root}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* 铺底拼贴：用几块旋转的唱片色块模拟正版那张礼盒拼图 */}
                <View style={styles.hero}>
                    <LinearGradient
                        colors={['#3B1F4D', '#1B1024', sp.background]}
                        start={{ x: 0.1, y: 0 }}
                        end={{ x: 0.8, y: 1 }}
                        style={styles.heroFill}
                    />
                    <View style={[styles.plate, styles.plateA]} />
                    <View style={[styles.plate, styles.plateB]} />
                    <View style={[styles.plate, styles.plateC]} />
                    <View style={styles.brandRow}>
                        <SpotifyIcon name="spotify" size={22} color="#FFFFFF" />
                        <Text style={styles.brand}>Premium</Text>
                    </View>
                </View>

                <View style={styles.body}>
                    <Text style={styles.title}>
                        {active
                            ? `你正在使用 ${PLAN_LABELS[state.plan]}。`
                            : '无限畅听。通过 Spotify 订阅，¥0 体验 Premium Individual 3 月。'}
                    </Text>

                    {active ? (
                        <Text style={styles.activeLine}>
                            {state.expiresAt === null
                                ? '无到期日'
                                : `有效期至 ${formatExpiry(state.expiresAt)}`}
                            {state.autoRenew ? ' · 到期自动续订' : ''}
                        </Text>
                    ) : null}

                    <Pressable
                        onPress={onSubscribe}
                        style={({ pressed }) => [
                            styles.cta,
                            pressed && styles.ctaPressed,
                        ]}
                        accessibilityRole="button"
                    >
                        <Text style={styles.ctaText}>
                            {active
                                ? '会员状态已生效'
                                : '只需 ¥0 即可试用 3 个月'}
                        </Text>
                    </Pressable>

                    <Text style={styles.terms}>
                        {active
                            ? '这是本地演示开关，不会产生任何真实扣费。到期日可在「设置 → Spotify → 会员状态」里直接修改。'
                            : '仅需 ¥0 即可体验 3 个月，之后每月 ¥12.99。优惠只适用于之前尚未试用过 Premium 的用户。本地演示不会发起任何支付。'}
                    </Text>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>
                            为什么要订阅 Premium？
                        </Text>
                        <View style={styles.divider} />
                        {PERKS.map((perk, index) => (
                            <View key={perk.title}>
                                <View style={styles.perkRow}>
                                    <View style={styles.perkIcon}>
                                        <SpotifyIcon
                                            name={perk.icon}
                                            size={18}
                                            color="#FFFFFF"
                                        />
                                    </View>
                                    <View style={styles.perkText}>
                                        <Text style={styles.perkTitle}>
                                            {perk.title}
                                        </Text>
                                        <Text style={styles.perkDesc}>
                                            {perk.desc}
                                        </Text>
                                    </View>
                                </View>
                                {index < PERKS.length - 1 ? (
                                    <View style={styles.perkDivider} />
                                ) : null}
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>

            {/* 正版 Premium 是 tab 页，底部同样有五栏导航 */}
            <SpotifyBottomNav active="premium" />

            {/* 正版用右下角白色圆形 X 关闭，没有顶部返回箭头；位置抬到底栏之上 */}
            <Pressable
                onPress={() => navigation.goBack()}
                style={[styles.close, { bottom: insets.bottom + 74 }]}
                accessibilityRole="button"
                accessibilityLabel="关闭"
            >
                <SpotifyIcon name="close" size={22} color="#000000" />
            </Pressable>
        </Screen>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: sp.background,
    },
    scrollContent: {
        paddingBottom: 96,
    },
    hero: {
        height: 232,
        overflow: 'hidden',
    },
    heroFill: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    plate: {
        position: 'absolute',
        borderRadius: 6,
        opacity: 0.55,
    },
    plateA: {
        width: 150,
        height: 150,
        backgroundColor: '#6E3A86',
        right: -18,
        top: 18,
        transform: [{ rotate: '14deg' }],
    },
    plateB: {
        width: 128,
        height: 128,
        backgroundColor: '#2F7A4A',
        right: 96,
        top: 74,
        transform: [{ rotate: '-11deg' }],
    },
    plateC: {
        width: 104,
        height: 104,
        backgroundColor: '#9C7F22',
        right: 24,
        top: 132,
        transform: [{ rotate: '8deg' }],
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 24,
        paddingTop: 54,
    },
    brand: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    body: {
        paddingHorizontal: 24,
        paddingTop: 14,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 27,
        lineHeight: 33,
        fontWeight: '800',
        letterSpacing: -0.7,
    },
    activeLine: {
        marginTop: 10,
        color: sp.green,
        fontSize: spType.body,
        fontWeight: '600',
    },
    cta: {
        marginTop: 22,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaPressed: {
        backgroundColor: '#E6E6E6',
    },
    ctaText: {
        color: '#000000',
        fontSize: 16,
        fontWeight: '700',
    },
    terms: {
        marginTop: 14,
        color: '#A7A7A7',
        fontSize: 12,
        lineHeight: 18,
    },
    card: {
        marginTop: 22,
        marginBottom: 8,
        borderRadius: 12,
        backgroundColor: '#1F1F1F',
        paddingHorizontal: 16,
        paddingVertical: 18,
    },
    cardTitle: {
        color: '#FFFFFF',
        fontSize: 19,
        fontWeight: '700',
        letterSpacing: -0.3,
        paddingBottom: 14,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.12)',
        marginBottom: 6,
    },
    perkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 12,
    },
    perkIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#2E2E2E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    perkText: {
        flex: 1,
        gap: 3,
    },
    perkTitle: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    perkDesc: {
        color: '#B3B3B3',
        fontSize: 13,
        lineHeight: 18,
    },
    perkDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.07)',
        marginLeft: 54,
    },
    close: {
        position: 'absolute',
        right: 22,
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
