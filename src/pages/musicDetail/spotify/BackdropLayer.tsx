/**
 * 播放页背景：模糊封面铺满 + 向下过渡到 #121212
 *
 * 单独成文件是为了让 `SpotifyNowPlaying` 只留版式；
 * 模糊用 RN Image 的 blurRadius（Android/iOS 都支持），不额外引原生模块。
 */
import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

import { sp } from '@/components/spotify/tokens';

export function BackdropLayer({ artwork }: { artwork?: string }) {
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {artwork ? (
                <Image
                    source={{ uri: artwork }}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                    blurRadius={40}
                />
            ) : (
                <View style={styles.fallback} />
            )}
            <LinearGradient
                colors={[
                    'rgba(18,18,18,0.35)',
                    'rgba(18,18,18,0.72)',
                    sp.background,
                ]}
                locations={[0, 0.52, 1]}
                style={StyleSheet.absoluteFill}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    fallback: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#1c1c1c',
    },
});
