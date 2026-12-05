/**
 * 底部三栏导航：主页 / 搜索 / 音乐库（Spotify 移动端底栏）
 *
 * 只做导航，不持有业务状态；当前路由由父级传 `active` 指定——
 * 三个页面各自知道自己是哪一栏，比在组件里嗅探路由名更直白。
 */
import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LiquidGlass } from '@/components/spotify/LiquidGlass';
import { sp, spLayout, spType } from '@/components/spotify/tokens';
import { SpotifyIcon, type SpotifyIconName } from '@/components/spotifyIcons';

export type SpotifyTab = 'home' | 'search' | 'library';

const TABS: readonly {
    key: SpotifyTab;
    label: string;
    icon: SpotifyIconName;
    activeIcon: SpotifyIconName;
    route: 'Home' | 'SearchPage' | 'LocalMusic';
}[] = [
    {
        key: 'home',
        label: '主页',
        icon: 'home',
        activeIcon: 'home-filled',
        route: 'Home',
    },
    {
        key: 'search',
        label: '搜索',
        icon: 'search',
        activeIcon: 'search',
        route: 'SearchPage',
    },
    {
        key: 'library',
        label: '音乐库',
        icon: 'library',
        activeIcon: 'library',
        route: 'LocalMusic',
    },
];

export function SpotifyBottomNav({ active }: { active: SpotifyTab }) {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();

    return (
        <View
            style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}
        >
            <LiquidGlass radius={0} style={styles.glass}>
                <View style={styles.row}>
                    {TABS.map(tab => {
                        const selected = tab.key === active;
                        return (
                            <Pressable
                                key={tab.key}
                                style={styles.item}
                                onPress={() => {
                                    if (!selected) {
                                        navigation.navigate(tab.route);
                                    }
                                }}
                                accessibilityRole="tab"
                                accessibilityState={{ selected }}
                                accessibilityLabel={tab.label}
                            >
                                <SpotifyIcon
                                    name={selected ? tab.activeIcon : tab.icon}
                                    size={23}
                                    color={
                                        selected ? sp.text : sp.textSecondary
                                    }
                                    strokeWidth={selected ? 2 : 1.8}
                                />
                                <Text
                                    style={[
                                        styles.label,
                                        selected && styles.labelActive,
                                    ]}
                                >
                                    {tab.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            </LiquidGlass>
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        // 底栏本身不吃页面底色：玻璃透出下面的内容
        backgroundColor: 'transparent',
    },
    glass: {
        backgroundColor: 'rgba(18,18,18,0.92)',
    },
    row: {
        flexDirection: 'row',
        height: spLayout.tabBarHeight,
    },
    item: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
    },
    label: {
        color: sp.textSecondary,
        fontSize: spType.micro - 1,
        fontWeight: '600',
    },
    labelActive: {
        color: sp.text,
        fontWeight: '700',
    },
});
