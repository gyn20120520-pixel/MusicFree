/**
 * Spotify 风图标集：react-native-svg 手绘，1.8 描边、24 网格
 *
 * 与项目原有的 `ui/Icon`（lucide 生成的图标）并存：Spotify 皮肤下的页面统一走这里，
 * 保证线条粗细 / 端帽 / 光学尺寸与 Spotify 原版一致；其余页面继续用原有图标，互不影响。
 *
 * 约定：
 * - 线性图标用 stroke，实心图标（播放三角、收藏勾）用 fill
 * - 尺寸只由 `size` 控制，颜色只由 `color` 控制，禁止在调用处再叠 style 改色
 */
import Svg, {
    Circle,
    G,
    Path,
    Rect,
    type CommonPathProps,
} from 'react-native-svg';

export type SpotifyIconName =
    | 'play'
    | 'pause'
    | 'skip-back'
    | 'skip-forward'
    | 'shuffle'
    | 'repeat'
    | 'repeat-one'
    | 'plus'
    | 'plus-circle'
    | 'check'
    | 'check-circle'
    | 'heart'
    | 'heart-filled'
    | 'chevron-down'
    | 'chevron-left'
    | 'ellipsis'
    | 'device'
    | 'share'
    | 'queue'
    | 'home'
    | 'home-filled'
    | 'search'
    | 'library'
    | 'clock'
    | 'close'
    | 'list'
    | 'mic'
    | 'camera'
    | 'spotify'
    | 'volume-off'
    | 'download'
    | 'waveform'
    | 'note'
    | 'people'
    | 'link';

interface SpotifyIconProps {
    name: SpotifyIconName;
    size?: number;
    color?: string;
    /** 描边宽度倍数：小尺寸时可调粗以保持可辨识 */
    strokeWidth?: number;
}

/** 线性图标的公共描边属性 */
const line = (color: string, width: number): CommonPathProps => ({
    stroke: color,
    strokeWidth: width,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
});

export function SpotifyIcon({
    name,
    size = 24,
    color = '#ffffff',
    strokeWidth = 1.8,
}: SpotifyIconProps) {
    const s = line(color, strokeWidth);
    const content = renderIcon(name, color, s);
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
            {content}
        </Svg>
    );
}

function renderIcon(name: SpotifyIconName, color: string, s: CommonPathProps) {
    switch (name) {
        case 'play':
            // 实心三角，右移 0.6 做光学居中（三角形重心偏左）
            return <Path d="M7.8 4.8 19.4 12 7.8 19.2Z" fill={color} />;
        case 'pause':
            return (
                <G fill={color}>
                    <Rect x="6.6" y="4.8" width="3.6" height="14.4" rx="1.1" />
                    <Rect x="13.8" y="4.8" width="3.6" height="14.4" rx="1.1" />
                </G>
            );
        case 'skip-back':
            return (
                <G fill={color}>
                    <Rect x="4.6" y="5.4" width="2.2" height="13.2" rx="1.1" />
                    <Path d="M19.2 5.9v12.2L8.2 12Z" />
                </G>
            );
        case 'skip-forward':
            return (
                <G fill={color}>
                    <Rect x="17.2" y="5.4" width="2.2" height="13.2" rx="1.1" />
                    <Path d="M4.8 5.9v12.2L15.8 12Z" />
                </G>
            );
        case 'shuffle':
            return (
                <G {...s}>
                    <Path d="M3.5 6.5h3.2c1.4 0 2.3.7 3 1.8l4.6 7.4c.7 1.1 1.6 1.8 3 1.8h2.9" />
                    <Path d="M3.5 17.5h3.2c1.4 0 2.3-.7 3-1.8l1.2-1.9" />
                    <Path d="M14.6 8.9l1.3-2.4h3.3" />
                    <Path d="M17.4 4.4 20 6.5l-2.6 2.1" />
                    <Path d="M17.4 15.4 20 17.5l-2.6 2.1" />
                </G>
            );
        case 'repeat':
            return (
                <G {...s}>
                    <Path d="M6.6 8.4a4.2 4.2 0 0 1 4.1-3.4h6.7" />
                    <Path d="M14.9 2.7 17.6 5 14.9 7.3" />
                    <Path d="M17.4 15.6a4.2 4.2 0 0 1-4.1 3.4H6.6" />
                    <Path d="M9.1 21.3 6.4 19 9.1 16.7" />
                </G>
            );
        case 'repeat-one':
            return (
                <G>
                    <G {...s}>
                        <Path d="M6.6 8.4a4.2 4.2 0 0 1 4.1-3.4h6.7" />
                        <Path d="M14.9 2.7 17.6 5 14.9 7.3" />
                        <Path d="M17.4 15.6a4.2 4.2 0 0 1-4.1 3.4H6.6" />
                        <Path d="M9.1 21.3 6.4 19 9.1 16.7" />
                    </G>
                    <Path d="M11.2 14.4v-3.8l-1.5.9" {...s} strokeWidth={1.5} />
                </G>
            );
        case 'plus-circle':
            return (
                <G {...s}>
                    <Circle cx="12" cy="12" r="8.4" />
                    <Path d="M12 8.4v7.2M8.4 12h7.2" />
                </G>
            );
        case 'plus':
            return <Path d="M12 5v14M5 12h14" {...s} />;
        case 'check':
            return (
                <Path d="M5 12.8 9.6 17.4 19 7.6" {...s} strokeWidth={2.1} />
            );
        case 'check-circle':
            return (
                <G>
                    <Circle cx="12" cy="12" r="9" fill={color} />
                    <Path
                        d="M7.6 12.3l3 3 5.9-6"
                        stroke="#000000"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                    />
                </G>
            );
        case 'heart':
            return (
                <Path
                    d="M12 19.6s-7.6-4.5-7.6-9.4A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.6 3c0 4.9-7.6 9.4-7.6 9.4Z"
                    {...s}
                />
            );
        case 'heart-filled':
            return (
                <Path
                    d="M12 19.6s-7.6-4.5-7.6-9.4A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.6 3c0 4.9-7.6 9.4-7.6 9.4Z"
                    fill={color}
                />
            );
        case 'chevron-down':
            return (
                <Path d="M5.5 9.2 12 15.4l6.5-6.2" {...s} strokeWidth={1.9} />
            );
        case 'chevron-left':
            return <Path d="M14.6 5 7.8 12l6.8 7" {...s} strokeWidth={1.9} />;
        case 'ellipsis':
            return (
                <G fill={color}>
                    <Circle cx="5.4" cy="12" r="1.5" />
                    <Circle cx="12" cy="12" r="1.5" />
                    <Circle cx="18.6" cy="12" r="1.5" />
                </G>
            );
        case 'device':
            // 投屏 / 设备：屏幕 + 立座
            return (
                <G {...s}>
                    <Rect x="3.4" y="5" width="17.2" height="11.2" rx="2" />
                    <Path d="M9 20h6M12 16.4V20" />
                    <Path d="M7.4 12.6a4 4 0 0 1 4-3.6" strokeWidth={1.5} />
                    <Circle
                        cx="12"
                        cy="12.4"
                        r="1.5"
                        fill={color}
                        stroke="none"
                    />
                </G>
            );
        case 'share':
            return (
                <G {...s}>
                    <Path d="M12 3.6v10.8" />
                    <Path d="M8.4 7 12 3.4 15.6 7" />
                    <Path d="M7.4 11.2H5.6a1.6 1.6 0 0 0-1.6 1.6v6a1.6 1.6 0 0 0 1.6 1.6h12.8a1.6 1.6 0 0 0 1.6-1.6v-6a1.6 1.6 0 0 0-1.6-1.6h-1.8" />
                </G>
            );
        case 'queue':
            return (
                <G {...s}>
                    <Path d="M4 6.6h12M4 12h12M4 17.4h7.4" />
                    <Path
                        d="M17.6 13.4 21.4 16l-3.8 2.6Z"
                        fill={color}
                        stroke="none"
                    />
                </G>
            );
        case 'list':
            return (
                <G {...s}>
                    <Path d="M4 6.5h16M4 12h16M4 17.5h10" />
                </G>
            );
        case 'home':
            return (
                <G {...s}>
                    <Path d="M3.6 10.4 12 3.6l8.4 6.8V19a1.4 1.4 0 0 1-1.4 1.4H5a1.4 1.4 0 0 1-1.4-1.4Z" />
                </G>
            );
        case 'home-filled':
            return (
                <G>
                    <Path
                        d="M3.6 10.4 12 3.6l8.4 6.8V19a1.4 1.4 0 0 1-1.4 1.4H5a1.4 1.4 0 0 1-1.4-1.4Z"
                        fill={color}
                    />
                </G>
            );
        case 'search':
            return (
                <G {...s}>
                    <Circle cx="10.8" cy="10.8" r="6.6" />
                    <Path d="M15.6 15.6 20.4 20.4" strokeWidth={2} />
                </G>
            );
        case 'library':
            // 三本竖立的书：Spotify 音乐库图标
            return (
                <G {...s}>
                    <Path d="M4.6 4.6v14.8M9.2 4.6v14.8" />
                    <Path d="M13.4 5.4l4.6-1 3.2 13.4-4.6 1Z" />
                </G>
            );
        case 'clock':
            return (
                <G {...s}>
                    <Circle cx="12" cy="12" r="8.4" />
                    <Path d="M12 7.4V12l3.2 2" />
                </G>
            );
        case 'close':
            return (
                <Path
                    d="M5.6 5.6 18.4 18.4M18.4 5.6 5.6 18.4"
                    {...s}
                    strokeWidth={1.9}
                />
            );
        case 'mic':
            return (
                <G {...s}>
                    <Rect x="9" y="3.2" width="6" height="11" rx="3" />
                    <Path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0M12 17.8V20.8" />
                </G>
            );
        case 'camera':
            return (
                <G {...s}>
                    <Path d="M3.4 8.7a1.9 1.9 0 0 1 1.9-1.9h2l1.2-1.7h6.9l1.2 1.7h2a1.9 1.9 0 0 1 1.9 1.9v8.2a1.9 1.9 0 0 1-1.9 1.9H5.3a1.9 1.9 0 0 1-1.9-1.9Z" />
                    <Circle cx="12" cy="12.7" r="3.4" />
                </G>
            );
        case 'volume-off':
            // 喇叭 + 斜杠：Premium 页「无广告畅听音乐」
            return (
                <G {...s}>
                    <Path d="M11.6 5.2 7.4 8.7H4.6v6.6h2.8l4.2 3.5Z" />
                    <Path d="M14.9 9.9a3.1 3.1 0 0 1 0 4.2" />
                    <Path d="M4 4 20 20" strokeWidth={1.9} />
                </G>
            );
        case 'download':
            // 圆圈 + 下箭头：Premium 页「下载以离线收听」
            return (
                <G {...s}>
                    <Circle cx="12" cy="12" r="8.4" />
                    <Path d="M12 7.2v7.4M8.9 11.6 12 14.8l3.1-3.2" />
                </G>
            );
        case 'waveform':
            // 五根竖线：Premium 页「极高音质」
            return (
                <Path
                    d="M3.8 10.2v3.6M7.9 7.4v9.2M12 4.8v14.4M16.1 7.8v8.4M20.2 10.4v3.2"
                    {...s}
                    strokeWidth={1.9}
                />
            );
        case 'note':
            // 八分音符：Premium 页「歌单」行
            return (
                <G {...s}>
                    <Path d="M9.4 17.2V6.6l8.2-1.8v10.4" />
                    <Circle cx="7.2" cy="17.6" r="2.3" />
                    <Circle cx="15.4" cy="15.6" r="2.3" />
                </G>
            );
        case 'people':
            // 两个人：Premium 页「共建歌单」行
            return (
                <G {...s}>
                    <Circle cx="9.4" cy="8.6" r="3.3" />
                    <Path d="M3.6 19.4c0-3.2 2.6-5.4 5.8-5.4s5.8 2.2 5.8 5.4" />
                    <Path d="M15.8 6.1a3.1 3.1 0 0 1 0 5.9" />
                    <Path d="M17.2 14.3c2 .6 3.4 2.4 3.4 5.1" />
                </G>
            );
        case 'link':
            // 交叠双环：Premium 页「共享合辑」行
            return (
                <G {...s}>
                    <Circle cx="9.2" cy="12" r="4.6" />
                    <Circle cx="15.6" cy="12" r="4.6" />
                </G>
            );
        case 'spotify':
            // Spotify 圆形标：实心圆 + 三条黑色弧（弧色固定为底色黑，换色只换圆）
            return (
                <G>
                    <Circle cx="12" cy="12" r="9.4" fill={color} />
                    <G
                        stroke="#121212"
                        strokeWidth={1.55}
                        strokeLinecap="round"
                        fill="none"
                    >
                        <Path d="M7.0 9.0c3.2-0.75 6.8-0.45 9.9 1.15" />
                        <Path d="M7.7 12.1c2.7-0.6 5.7-0.35 8.4 1.0" />
                        <Path d="M8.35 15.0c2.1-0.45 4.5-0.25 6.6 0.85" />
                    </G>
                </G>
            );
    }
}
