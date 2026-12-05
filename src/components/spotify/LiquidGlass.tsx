/**
 * 液态玻璃容器：半透明深色基底 + 顶部 1px 极细高光 + 斜向微弱折光
 *
 * 克制的用法约定（皮肤层只在这几处出现玻璃）：
 * 悬浮迷你播放条、底部导航、播放页歌词卡、底部弹窗、听歌时长胶囊。
 * 别把它套到普通列表卡片上——一层玻璃是焦点，五层就是噪音。
 *
 * 模糊是"锦上添花"：安卓默认不开（dimezis 方案在某些机型上代价高），
 * 靠半透明 + 高光 + 折光已经能读出玻璃质感；开启后底部内容会真实透出。
 */
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { sp } from './tokens';

interface LiquidGlassProps {
    children: ReactNode;
    /** 圆角，默认 16 */
    radius?: number;
    /** 是否启用真实背景模糊（默认关，见文件头说明） */
    blur?: boolean;
    /** 模糊强度 0–100 */
    intensity?: number;
    style?: ViewStyle | ViewStyle[];
    /** 玻璃底色浓度 0–1，默认 1（即 tokens 里的 glassFill） */
    fillOpacity?: number;
}

export function LiquidGlass({
    children,
    radius = 16,
    blur = false,
    intensity = 40,
    style,
    fillOpacity = 1,
}: LiquidGlassProps) {
    return (
        <View style={[styles.shell, { borderRadius: radius }, style]}>
            {blur ? (
                <BlurView
                    intensity={intensity}
                    tint="dark"
                    experimentalBlurMethod={
                        Platform.OS === 'android'
                            ? 'dimezisBlurView'
                            : undefined
                    }
                    style={StyleSheet.absoluteFill}
                />
            ) : null}
            {/* 基底：比页面底亮一档的深灰，半透明让底下的封面/内容透一点 */}
            <View
                style={[
                    StyleSheet.absoluteFill,
                    {
                        borderRadius: radius,
                        backgroundColor: sp.glassFill,
                        opacity: fillOpacity,
                    },
                ]}
            />
            {/* 折光：左上到右下的极弱白，模拟玻璃厚度 */}
            <LinearGradient
                colors={[
                    'rgba(255,255,255,0.10)',
                    'rgba(255,255,255,0.03)',
                    'rgba(255,255,255,0)',
                ]}
                locations={[0, 0.42, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
                pointerEvents="none"
            />
            {/* 顶部高光：1px，两端淡出，只在圆角内可见 */}
            <LinearGradient
                colors={[
                    'rgba(255,255,255,0.02)',
                    sp.glassHighlight,
                    'rgba(255,255,255,0.02)',
                ]}
                locations={[0, 0.5, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.highlight}
                pointerEvents="none"
            />
            <View
                style={[
                    StyleSheet.absoluteFill,
                    styles.ring,
                    { borderRadius: radius },
                ]}
                pointerEvents="none"
            />
            <View style={styles.content}>{children}</View>
        </View>
    );
}

const styles = StyleSheet.create({
    shell: {
        overflow: 'hidden',
        backgroundColor: 'transparent',
    },
    highlight: {
        position: 'absolute',
        top: 0,
        left: 10,
        right: 10,
        height: 1,
    },
    ring: {
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: sp.glassBorder,
    },
    content: {
        // 玻璃层都是绝对定位，内容自然撑开容器
        position: 'relative',
    },
});
