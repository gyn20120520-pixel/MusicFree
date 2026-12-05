/**
 * Spotify 皮肤的设计常量：只给 `components/spotify/*` 与两个改造过的页面用
 *
 * 为什么不并进 `@/design`：那套 token 是可换主题的语义色（用户能改主色、换壁纸），
 * Spotify 皮肤需要的是**固定**的品牌色与版式刻度，混进去会让主题编辑器把皮肤改花。
 * 两边边界清晰：改造过的页面用这里，其余页面继续用 `@/design`。
 */

export const sp = {
    /** 页面底：Spotify 的纯深灰黑 */
    background: '#121212',
    /** 抬升面：列表卡片 / 弹窗底 */
    surface: '#181818',
    /** 再抬一层：胶囊 / 输入框 / 选中行 */
    surfaceElevated: '#282828',
    /** 悬停 / 按下 */
    surfacePressed: '#333333',

    text: '#FFFFFF',
    /** 次级文字：歌手名、副标题 */
    textSecondary: '#B3B3B3',
    textTertiary: '#7A7A7A',

    /** 标志绿 */
    green: '#1ED760',
    onGreen: '#000000',
    /** 深一档的绿：按下态 */
    greenPressed: '#1ABC54',

    /** 分隔线 */
    border: 'rgba(255,255,255,0.08)',
    /** 玻璃顶部高光 */
    glassHighlight: 'rgba(255,255,255,0.22)',
    /** 玻璃底 */
    glassFill: 'rgba(24,24,24,0.62)',
    /** 玻璃描边 */
    glassBorder: 'rgba(255,255,255,0.12)',
} as const;

/** 字号刻度（Spotify 移动端大致比例） */
export const spType = {
    /** 页面大标题 */
    display: 26,
    /** 区块标题 */
    title: 22,
    /** 卡片标题 */
    cardTitle: 15,
    /** 正文 */
    body: 14,
    /** 副标题 */
    caption: 12,
    /** 极小标注 */
    micro: 11,
} as const;

/** 版式：左右内容线 16，卡片圆角 4（Spotify 的紧凑网格就是 4） */
export const spLayout = {
    gutter: 16,
    cardRadius: 4,
    coverRadius: 8,
    /** 紧凑网格行高 */
    rowHeight: 56,
    /** 迷你条高度 */
    miniPlayerHeight: 64,
    /** 底栏高度（不含安全区） */
    tabBarHeight: 56,
} as const;
