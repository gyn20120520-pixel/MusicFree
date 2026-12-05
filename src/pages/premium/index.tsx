/**
 * Premium 页（按真机截图 1:1 复刻）
 *
 * 视觉母版：Spotify 2025「US$0 体验 3 个月」活动页。
 * 顶部是官方活动 KV（贴纸拼贴照片），直接铺到屏幕最上方、压在状态栏后面；
 * 其下依次是品牌行 → 超大粗标题 → 纯白胶囊按钮 → 灰色条款 → 深灰权益卡。
 * 底栏第 5 栏在正版里会变成白色圆形关闭键，这里同样把关闭动作交给底栏，
 * 不再额外浮一个 X（否则一屏会出现两个关闭入口，一眼穿帮）。
 *
 * 所有「订阅」动作只写本地标记，不联网、不扣费。
 */
import { useNavigation } from '@react-navigation/native';
import { useAtomValue } from 'jotai';
import {
    Image,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { showToast } from '@/components/overlay';
import { SpotifyBottomNav } from '@/components/spotify/BottomNav';
import { sp } from '@/components/spotify/tokens';
import { SpotifyIcon, type SpotifyIconName } from '@/components/spotifyIcons';
import {
    formatExpiry,
    isPremiumActive,
    membership,
    membershipAtom,
    PLAN_LABELS,
} from '@/core/membership';

// 静态资源必须用相对路径：module-resolver 的 @/ 别名对 asset require 不生效
const HERO = require('../../assets/spotify/premium_hero.jpg');

/** 首屏这张无标题卡：Free 方案下仍然能做的事（与真机第一屏一致） */
const FREE_CAPS: { icon: SpotifyIconName; title: string; desc: string }[] = [
    { icon: 'note', title: '歌单', desc: '创建包含歌曲或单集的歌单' },
    { icon: 'people', title: '共建歌单', desc: '与好友一起创建歌单' },
    { icon: 'link', title: '共享合辑', desc: '将好友的音乐喜好合并为一个歌单' },
];

/** 卡片里的一行：圆形图标 + 粗标题 + 灰色副标题 */
function PerkRow({
    item,
}: {
    item: { icon: SpotifyIconName; title: string; desc: string };
}) {
    return (
        <View style={styles.perkRow}>
            <View style={styles.perkIcon}>
                <SpotifyIcon name={item.icon} size={20} color="#FFFFFF" />
            </View>
            <View style={styles.perkText}>
                <Text style={styles.perkTitle}>{item.title}</Text>
                <Text style={styles.perkDesc}>{item.desc}</Text>
            </View>
        </View>
    );
}

export default function PremiumScreen() {
    const navigation = useNavigation();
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
                {/* 官方活动 KV：铺满屏宽、顶到状态栏后面 */}
                <Image source={HERO} style={styles.hero} resizeMode="cover" />

                <View style={styles.brandRow}>
                    <SpotifyIcon name="spotify" size={26} color="#FFFFFF" />
                    <Text style={styles.brand}>Premium</Text>
                </View>

                <View style={styles.body}>
                    <Text style={styles.title}>
                        {active
                            ? `你正在使用 ${PLAN_LABELS[state.plan]}。`
                            : '无限畅听。通过 Spotify 订阅，US$0 体验 Premium Individual 3 月。'}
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
                                : '只需 US$0 即可试用 3 个月'}
                        </Text>
                    </Pressable>

                    <Text style={styles.terms}>
                        {active
                            ? '这是本地演示开关，不会产生任何真实扣费。到期日可在「设置 → Spotify → 会员状态」里直接修改。'
                            : '仅需 US$0 即可体验 3 个月，之后每月 US$12.99。优惠只适用于之前尚未试用过 Premium，并且通过 Spotify 订阅的用户。通过 Google Play 付款可获享的优惠可能不同。须遵守相关条款，优惠截止日期为 2026年12月31日。'}
                    </Text>

                    {/* 首屏这张卡没有标题，直接三行能力说明 */}
                    <View style={styles.card}>
                        {FREE_CAPS.map((cap, index) => (
                            <View key={cap.title}>
                                <PerkRow item={cap} />
                                {index < FREE_CAPS.length - 1 ? (
                                    <View style={styles.perkDivider} />
                                ) : null}
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>

            {/* 正版 Premium 是 tab 页，底栏第 5 栏变成白色圆形关闭键 */}
            <SpotifyBottomNav
                active="premium"
                onClose={() => navigation.goBack()}
            />
        </Screen>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: sp.background,
    },
    scrollContent: {
        paddingBottom: 24,
    },
    hero: {
        width: '100%',
        // 470px 高的 KV ÷ 3 = 156.7dp：与真机同高，图片 1:1 像素铺满、不放大
        height: 157,
        backgroundColor: sp.background,
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 24,
        marginTop: 26,
    },
    brand: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    body: {
        paddingHorizontal: 24,
    },
    title: {
        marginTop: 44,
        color: '#FFFFFF',
        fontSize: 22,
        lineHeight: 31,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    activeLine: {
        marginTop: 10,
        color: sp.green,
        fontSize: 14,
        fontWeight: '600',
    },
    cta: {
        marginTop: 12,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaPressed: {
        backgroundColor: '#D8D8D8',
    },
    ctaText: {
        color: '#000000',
        fontSize: 15,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    terms: {
        marginTop: 16,
        color: '#A7A7A7',
        fontSize: 11,
        lineHeight: 14.5,
    },
    card: {
        marginTop: 12,
        marginBottom: 10,
        borderRadius: 12,
        backgroundColor: '#1F1F1F',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    cardTitle: {
        color: '#FFFFFF',
        fontSize: 19,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    headDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.12)',
        marginTop: 16,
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
        backgroundColor: '#2C2C2C',
        alignItems: 'center',
        justifyContent: 'center',
    },
    perkText: {
        flex: 1,
        gap: 3,
    },
    perkTitle: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    perkDesc: {
        color: '#B3B3B3',
        fontSize: 12.5,
        lineHeight: 17,
    },
    perkDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.07)',
        marginLeft: 54,
    },
});
