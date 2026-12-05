/**
 * 底部五栏导航：主页 / 搜索 / 音乐库 / Premium / 创建
 *
 * 与 Spotify 移动端一致：纯深色底、选中项白色实心图标 + 白字，未选中灰图标灰字。
 * 不用玻璃——正版底栏就是不透明深色，加了模糊反而不像。
 */
import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sp } from '@/components/spotify/tokens';
import { SpotifyIcon, type SpotifyIconName } from '@/components/spotifyIcons';

export type SpotifyTab = 'home' | 'search' | 'library' | 'premium' | 'create';

interface TabDef {
    key: SpotifyTab;
    label: string;
    icon: SpotifyIconName;
    activeIcon: SpotifyIconName;
    /** 图标光学尺寸：Spotify 圆标与加号比线性图标略大才不显小 */
    size: number;
    route: 'Home' | 'SearchPage' | 'LocalMusic' | 'Premium' | 'PlaylistEditor';
}

const TABS: readonly TabDef[] = [
    {
        key: 'home',
        label: '主页',
        icon: 'home',
        activeIcon: 'home-filled',
        size: 23,
        route: 'Home',
    },
    {
        key: 'search',
        label: '搜索',
        icon: 'search',
        activeIcon: 'search',
        size: 23,
        route: 'SearchPage',
    },
    {
        key: 'library',
        label: '音乐库',
        icon: 'library',
        activeIcon: 'library',
        size: 23,
        route: 'LocalMusic',
    },
    {
        key: 'premium',
        label: 'Premium',
        icon: 'spotify',
        activeIcon: 'spotify',
        size: 25,
        route: 'Premium',
    },
    {
        key: 'create',
        label: '创建',
        icon: 'plus',
        activeIcon: 'plus',
        size: 25,
        route: 'PlaylistEditor',
    },
];

export function SpotifyBottomNav({
    active,
    onClose,
}: {
    active: SpotifyTab;
    /** Premium 是模态页：正版此时把第 5 栏换成白色圆形关闭键，而不是再加一个浮层按钮 */
    onClose?: () => void;
}) {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const closeMode = active === 'premium' && !!onClose;

    return (
        <View
            style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}
        >
            {TABS.map(tab => {
                if (closeMode && tab.key === 'create') {
                    return (
                        <Pressable
                            key="close"
                            style={styles.item}
                            onPress={onClose}
                            accessibilityRole="button"
                            accessibilityLabel="关闭"
                            hitSlop={{ top: 6, bottom: 6 }}
                        >
                            <View style={styles.closeCircle}>
                                <SpotifyIcon
                                    name="close"
                                    size={24}
                                    color="#000000"
                                    strokeWidth={1.9}
                                />
                            </View>
                        </Pressable>
                    );
                }
                const selected = tab.key === active;
                const tint = selected ? sp.text : '#B3B3B3';
                return (
                    <Pressable
                        key={tab.key}
                        style={styles.item}
                        onPress={() => {
                            if (!selected) {
                                navigation.navigate(tab.route as never);
                            }
                        }}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        accessibilityLabel={tab.label}
                        hitSlop={{ top: 6, bottom: 6 }}
                    >
                        <SpotifyIcon
                            name={selected ? tab.activeIcon : tab.icon}
                            size={tab.size}
                            color={tint}
                            strokeWidth={selected ? 2 : 1.8}
                        />
                        <Text
                            style={[
                                styles.label,
                                { color: tint },
                                selected && styles.labelOn,
                            ]}
                            numberOfLines={1}
                        >
                            {tab.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: sp.background,
        paddingTop: 6,
    },
    item: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 3,
        paddingTop: 2,
    },
    label: {
        fontSize: 10,
        fontWeight: '600',
        letterSpacing: 0.1,
    },
    labelOn: {
        fontWeight: '700',
    },
    /** Premium 页的关闭键：纯白圆 + 黑色叉，直径略高于图标行 */
    closeCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginTop: -6,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
